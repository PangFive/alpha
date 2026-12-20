use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::sync::RwLock;

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EntityLabel {
    pub address: String,
    pub name: String,
    pub entity: String,
    pub category: String, // "exchange" | "mixer" | "bridge" | "dex" | "fund" | "whale" | "attacker" | "defi" | "treasury" | "custom"
    pub chain: String,
    pub source: String,   // "curated" | "open-dataset" | "blockscout" | "ens" | "custom"
    pub risk: String,     // "high" | "medium" | "low" | "neutral"
    #[serde(default)]
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LabelStats {
    pub curated_count: usize,
    pub remote_count: usize,
    pub custom_count: usize,
    pub total_count: usize,
    pub last_synced_at: i64,
    pub sources: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
struct PersistedRemoteCache {
    synced_at: i64,
    labels: Vec<EntityLabel>,
}

#[derive(Clone)]
pub struct EntityLabelEngine {
    http: reqwest::Client,
    cache_path: PathBuf,
    custom_path: PathBuf,
    /// Lowercased address -> EntityLabel (curated + open-source remote dataset)
    index: Arc<RwLock<HashMap<String, EntityLabel>>>,
    /// User-defined Arkham-style custom tags
    custom: Arc<RwLock<HashMap<String, EntityLabel>>>,
    curated_count: usize,
    remote_count: Arc<RwLock<usize>>,
    last_synced_at: Arc<RwLock<i64>>,
}

impl EntityLabelEngine {
    pub fn new(http: reqwest::Client, data_dir: PathBuf) -> Self {
        let cache_path = data_dir.join("entity_labels_cache.json");
        let custom_path = data_dir.join("custom_entity_labels.json");
        let _ = std::fs::create_dir_all(&data_dir);

        let mut map = HashMap::new();
        for item in curated_labels() {
            map.insert(item.address.to_ascii_lowercase(), item);
        }
        let curated_count = map.len();

        let mut remote_count = 0usize;
        let mut last_synced = 0i64;
        if let Ok(raw) = std::fs::read_to_string(&cache_path) {
            if let Ok(cached) = serde_json::from_str::<PersistedRemoteCache>(&raw) {
                last_synced = cached.synced_at;
                for item in cached.labels {
                    let key = item.address.to_ascii_lowercase();
                    if !map.contains_key(&key) {
                        map.insert(key, item);
                        remote_count += 1;
                    }
                }
            }
        }

        let mut custom_map = HashMap::new();
        if let Ok(raw) = std::fs::read_to_string(&custom_path) {
            if let Ok(list) = serde_json::from_str::<Vec<EntityLabel>>(&raw) {
                for item in list {
                    custom_map.insert(item.address.to_ascii_lowercase(), item);
                }
            }
        }

        let engine = Self {
            http,
            cache_path,
            custom_path,
            index: Arc::new(RwLock::new(map)),
            custom: Arc::new(RwLock::new(custom_map)),
            curated_count,
            remote_count: Arc::new(RwLock::new(remote_count)),
            last_synced_at: Arc::new(RwLock::new(last_synced)),
        };

        // Refresh open-source GitHub label datasets in the background if cache is missing or >24h old
        let needs_sync = last_synced == 0 || now_ms() - last_synced > 86_400_000;
        if needs_sync {
            let bg = engine.clone();
            tokio::spawn(async move {
                bg.sync_open_datasets().await;
            });
        }

        engine
    }

    /// Pulls free/open-source community wallet label datasets (Arkham Intelligence alternatives)
    pub async fn sync_open_datasets(&self) {
        // Free open-source community label repositories on GitHub
        let sources: &[(&str, &str)] = &[
            (
                "etherscan-labels:eth",
                "https://raw.githubusercontent.com/brianleect/etherscan-labels/main/data/etherscan/combined/combinedAccountLabels.json",
            ),
            (
                "etherscan-labels:arb",
                "https://raw.githubusercontent.com/brianleect/etherscan-labels/main/data/arbiscan/combined/combinedAccountLabels.json",
            ),
            (
                "etherscan-labels:base",
                "https://raw.githubusercontent.com/brianleect/etherscan-labels/main/data/basescan/combined/combinedAccountLabels.json",
            ),
            (
                "etherscan-labels:op",
                "https://raw.githubusercontent.com/brianleect/etherscan-labels/main/data/optimism/combined/combinedAccountLabels.json",
            ),
        ];

        let mut fetched: Vec<EntityLabel> = Vec::new();
        for &(src_name, url) in sources {
            let chain = if src_name.ends_with("arb") {
                "arbitrum"
            } else if src_name.ends_with("base") {
                "base"
            } else if src_name.ends_with("op") {
                "optimism"
            } else {
                "ethereum"
            };
            let Ok(resp) = self
                .http
                .get(url)
                .timeout(Duration::from_secs(12))
                .header("User-Agent", "DexFlow-Intel/1.0")
                .send()
                .await
            else {
                continue;
            };
            if !resp.status().is_success() {
                continue;
            }
            let Ok(val) = resp.json::<Value>().await else {
                continue;
            };
            let Some(obj) = val.as_object() else {
                continue;
            };
            // Cap per-chain ingest to keep memory compact and fast
            for (addr, meta) in obj.iter().take(6000) {
                let name = meta
                    .get("name")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .unwrap_or("");
                let labels: Vec<String> = meta
                    .get("labels")
                    .and_then(|v| v.as_array())
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|x| x.as_str().map(|s| s.to_string()))
                            .collect()
                    })
                    .unwrap_or_default();
                let display = if !name.is_empty() {
                    name.to_string()
                } else if let Some(first) = labels.first() {
                    first.clone()
                } else {
                    continue;
                };
                let (category, risk) = classify_label_text(&display, &labels);
                let entity = extract_entity_name(&display);
                fetched.push(EntityLabel {
                    address: addr.to_ascii_lowercase(),
                    name: display,
                    entity,
                    category,
                    chain: chain.to_string(),
                    source: src_name.to_string(),
                    risk,
                    tags: labels,
                });
            }
        }

        if fetched.is_empty() {
            return;
        }

        let synced_at = now_ms();
        let mut added = 0usize;
        {
            let mut idx = self.index.write().await;
            for item in &fetched {
                let key = item.address.to_ascii_lowercase();
                if !idx.contains_key(&key) {
                    idx.insert(key, item.clone());
                    added += 1;
                }
            }
        }
        *self.remote_count.write().await = added;
        *self.last_synced_at.write().await = synced_at;

        let cache = PersistedRemoteCache {
            synced_at,
            labels: fetched,
        };
        if let Ok(json_str) = serde_json::to_string(&cache) {
            let _ = tokio::fs::write(&self.cache_path, json_str).await;
        }
    }

    /// Synchronous fast lookup in custom + curated + cached open-source dataset
    pub async fn lookup_local(&self, address: &str) -> Option<EntityLabel> {
        let key = address.trim().to_ascii_lowercase();
        if let Some(c) = self.custom.read().await.get(&key) {
            return Some(c.clone());
        }
        self.index.read().await.get(&key).cloned()
    }

    /// Full lookup: local index -> Blockscout v2 tags -> ENS reverse resolution
    pub async fn resolve_address(&self, address: &str, chain: &str) -> Option<EntityLabel> {
        let trimmed = address.trim();
        if trimmed.is_empty() {
            return None;
        }
        if let Some(hit) = self.lookup_local(trimmed).await {
            return Some(hit);
        }

        // Live EVM enrichment via Blockscout v2 (free, no API key) + ENS
        if trimmed.starts_with("0x") && trimmed.len() == 42 {
            let base = match chain.to_ascii_lowercase().as_str() {
                "arbitrum" | "arb" => "https://arbitrum.blockscout.com",
                "optimism" | "op" => "https://optimism.blockscout.com",
                "base" => "https://base.blockscout.com",
                _ => "https://eth.blockscout.com",
            };
            let url = format!("{base}/api/v2/addresses/{trimmed}");
            if let Ok(resp) = self
                .http
                .get(&url)
                .timeout(Duration::from_secs(5))
                .header("User-Agent", "DexFlow-Intel/1.0")
                .send()
                .await
            {
                if let Ok(v) = resp.json::<Value>().await {
                    let mut tags = Vec::new();
                    if let Some(arr) = v.get("public_tags").and_then(|x| x.as_array()) {
                        for t in arr {
                            if let Some(lbl) = t.get("display_name").or_else(|| t.get("label")).and_then(|s| s.as_str()) {
                                tags.push(lbl.to_string());
                            }
                        }
                    }
                    if let Some(arr) = v.get("metadata").and_then(|m| m.get("tags")).and_then(|x| x.as_array()) {
                        for t in arr {
                            if let Some(lbl) = t.get("name").and_then(|s| s.as_str()) {
                                if !tags.iter().any(|e| e == lbl) {
                                    tags.push(lbl.to_string());
                                }
                            }
                        }
                    }
                    let name = v
                        .get("name")
                        .and_then(|x| x.as_str())
                        .filter(|s| !s.is_empty())
                        .map(|s| s.to_string())
                        .or_else(|| {
                            v.get("ens_domain_name")
                                .and_then(|x| x.as_str())
                                .filter(|s| !s.is_empty())
                                .map(|s| s.to_string())
                        })
                        .or_else(|| tags.first().cloned());

                    if let Some(display) = name {
                        let (category, risk) = classify_label_text(&display, &tags);
                        let label = EntityLabel {
                            address: trimmed.to_ascii_lowercase(),
                            name: display.clone(),
                            entity: extract_entity_name(&display),
                            category,
                            chain: chain.to_ascii_lowercase(),
                            source: "blockscout".to_string(),
                            risk,
                            tags,
                        };
                        // Memoize in memory
                        self.index
                            .write()
                            .await
                            .insert(trimmed.to_ascii_lowercase(), label.clone());
                        return Some(label);
                    }
                }
            }
        }

        None
    }

    /// Classify an address for the Tracer graph (returns (label, category))
    pub async fn classify_for_trace(&self, address: &str, blockscout_name: Option<&str>) -> (String, String) {
        if let Some(hit) = self.lookup_local(address).await {
            return (hit.name, hit.category);
        }
        if let Some(name) = blockscout_name {
            if !name.trim().is_empty() {
                let (cat, _) = classify_label_text(name, &[]);
                return (name.to_string(), cat);
            }
        }
        ("Still held".into(), "held".into())
    }

    pub async fn search(&self, query: &str, limit: usize) -> Vec<EntityLabel> {
        let q = query.trim().to_ascii_lowercase();
        let cap = limit.clamp(1, 100);
        let mut out = Vec::new();

        {
            let custom = self.custom.read().await;
            for item in custom.values() {
                if q.is_empty()
                    || item.address.contains(&q)
                    || item.name.to_ascii_lowercase().contains(&q)
                    || item.entity.to_ascii_lowercase().contains(&q)
                    || item.category.contains(&q)
                {
                    out.push(item.clone());
                }
            }
        }

        {
            let idx = self.index.read().await;
            for item in idx.values() {
                if out.len() >= cap {
                    break;
                }
                if q.is_empty()
                    || item.address.contains(&q)
                    || item.name.to_ascii_lowercase().contains(&q)
                    || item.entity.to_ascii_lowercase().contains(&q)
                    || item.category.contains(&q)
                    || item.tags.iter().any(|t| t.to_ascii_lowercase().contains(&q))
                {
                    if !out.iter().any(|e| e.address == item.address) {
                        out.push(item.clone());
                    }
                }
            }
        }

        out.truncate(cap);
        out
    }

    pub async fn upsert_custom(
        &self,
        address: String,
        name: String,
        entity: Option<String>,
        category: Option<String>,
        chain: Option<String>,
        tags: Vec<String>,
    ) -> EntityLabel {
        let addr_clean = address.trim().to_string();
        let key = addr_clean.to_ascii_lowercase();
        let name_clean = name.trim().to_string();
        let (inferred_cat, risk) = classify_label_text(&name_clean, &tags);
        let label = EntityLabel {
            address: addr_clean,
            name: name_clean.clone(),
            entity: entity
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| extract_entity_name(&name_clean)),
            category: category
                .filter(|s| !s.trim().is_empty())
                .map(|s| s.to_ascii_lowercase())
                .unwrap_or(inferred_cat),
            chain: chain
                .filter(|s| !s.trim().is_empty())
                .map(|s| s.to_ascii_lowercase())
                .unwrap_or_else(|| "ethereum".into()),
            source: "custom".into(),
            risk,
            tags,
        };
        let all: Vec<EntityLabel> = {
            let mut guard = self.custom.write().await;
            guard.insert(key, label.clone());
            guard.values().cloned().collect()
        };
        if let Ok(json_str) = serde_json::to_string_pretty(&all) {
            let _ = tokio::fs::write(&self.custom_path, json_str).await;
        }
        label
    }

    pub async fn stats(&self) -> LabelStats {
        let total = self.index.read().await.len() + self.custom.read().await.len();
        let remote = *self.remote_count.read().await;
        let custom = self.custom.read().await.len();
        let synced = *self.last_synced_at.read().await;
        LabelStats {
            curated_count: self.curated_count,
            remote_count: remote,
            custom_count: custom,
            total_count: total,
            last_synced_at: synced,
            sources: vec![
                "DexFlow Curated Institutional Registry (EVM + BTC + Hyperliquid)".into(),
                "Open-Source Etherscan/Arbiscan/Basescan/Optimism Labels (GitHub)".into(),
                "Blockscout v2 Live Contract & Public Tags".into(),
                "mempool.space Bitcoin UTXO Cluster Heuristics".into(),
                "Local Custom Entity Tags".into(),
            ],
        }
    }
}

fn extract_entity_name(display: &str) -> String {
    display
        .split([':', '·', '('])
        .next()
        .unwrap_or(display)
        .trim()
        .to_string()
}

pub fn classify_label_text(name: &str, tags: &[String]) -> (String, String) {
    let mut combined = name.to_ascii_lowercase();
    for t in tags {
        combined.push(' ');
        combined.push_str(&t.to_ascii_lowercase());
    }

    if ["tornado", "railgun", "mixer", "blender", "sinbad", "wasabi", "aztec"]
        .iter()
        .any(|k| combined.contains(k))
    {
        return ("mixer".into(), "high".into());
    }
    if ["hack", "exploit", "phish", "scam", "drainer", "lazarus", "stolen", "heist", "attacker", "fake_phishing"]
        .iter()
        .any(|k| combined.contains(k))
    {
        return ("attacker".into(), "high".into());
    }
    if [
        "binance", "coinbase", "kraken", "okx", "bybit", "kucoin", "gate", "htx", "huobi",
        "bitfinex", "mexc", "bitget", "upbit", "gemini", "crypto.com", "bitstamp", "deribit",
        "exchange",
    ]
    .iter()
    .any(|k| combined.contains(k))
    {
        return ("exchange".into(), "low".into());
    }
    if [
        "bridge", "stargate", "across", "wormhole", "thorchain", "hop", "relay", "orbiter",
        "layerzero", "synapse", "cbridge", "portal", "gateway", "spokepool",
    ]
    .iter()
    .any(|k| combined.contains(k))
    {
        return ("bridge".into(), "medium".into());
    }
    if [
        "uniswap", "1inch", "cow", "router", "swap", "sushiswap", "curve", "balancer",
        "pancake", "aerodrome", "jupiter", "raydium", "orca", "kyber", "paraswap", "odos",
    ]
    .iter()
    .any(|k| combined.contains(k))
    {
        return ("dex".into(), "low".into());
    }
    if [
        "wintermute", "jump", "cumberland", "dwf", "gsr", "alameda", "amber", "abraxas",
        "a16z", "paradigm", "polychain", "galaxy", "pantera", "dragonfly", "fund", "capital",
        "market maker",
    ]
    .iter()
    .any(|k| combined.contains(k))
    {
        return ("fund".into(), "neutral".into());
    }
    if ["tether", "circle", "treasury", "foundation", "dao", "multisig", "safe"]
        .iter()
        .any(|k| combined.contains(k))
    {
        return ("treasury".into(), "low".into());
    }
    ("held".into(), "neutral".into())
}

fn curated_labels() -> Vec<EntityLabel> {
    let rows: &[(&str, &str, &str, &str, &str, &str)] = &[
        // Mixers & Privacy
        ("0x12d66f87a04a9e220743712ce6d9bb1b5616b8fc", "Tornado Cash: 0.1 ETH", "Tornado Cash", "mixer", "ethereum", "high"),
        ("0x47ce0c6ed5b0ce3d3a51fdb1c52dc66a7c3c2936", "Tornado Cash: 1 ETH", "Tornado Cash", "mixer", "ethereum", "high"),
        ("0x910cbd523d972eb0a6f4cae4618ad62622b39dbf", "Tornado Cash: 10 ETH", "Tornado Cash", "mixer", "ethereum", "high"),
        ("0xa160cdab225685da1d56aa342ad8841c3b53f291", "Tornado Cash: 100 ETH", "Tornado Cash", "mixer", "ethereum", "high"),
        ("0xd90e2f925da726b50c4ed8d0fb90ad053324f31b", "Tornado Cash: Router", "Tornado Cash", "mixer", "ethereum", "high"),
        ("0x722122df12d4e14e13ac3b6895a86e84145b6967", "Tornado Cash: Proxy", "Tornado Cash", "mixer", "ethereum", "high"),
        ("0xfa7093cdd9ee6932b4eb2c9e1cde7ce00b1fa4b9", "Railgun: Smart Wallet", "Railgun", "mixer", "ethereum", "high"),
        // Exchanges (EVM)
        ("0x28c6c06298d514db089934071355e5743bf21d60", "Binance: Hot Wallet 14", "Binance", "exchange", "ethereum", "low"),
        ("0x21a31ee1afc51d94c2efccaa2092ad1028285549", "Binance: Hot Wallet 15", "Binance", "exchange", "ethereum", "low"),
        ("0xdfd5293d8e347dfe59e90efd55b2956a1343963d", "Binance: Hot Wallet 16", "Binance", "exchange", "ethereum", "low"),
        ("0x56eddb7aa87536c09ccc2793473599fd21a8b17f", "Binance: Hot Wallet 17", "Binance", "exchange", "ethereum", "low"),
        ("0x9696f59e4d72e237be84ffd425dcad154bf96976", "Binance: Hot Wallet 18", "Binance", "exchange", "ethereum", "low"),
        ("0xf977814e90da44bfa03b6295a0616a897441acec", "Binance: Cold Wallet 8", "Binance", "exchange", "ethereum", "low"),
        ("0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43", "Coinbase: Hot Wallet 10", "Coinbase", "exchange", "ethereum", "low"),
        ("0x71660c4005ba85c37ccec55d0c4493e66fe775d3", "Coinbase: Commerce", "Coinbase", "exchange", "ethereum", "low"),
        ("0x503828976d22510aad0201ac7ec88293211d23da", "Coinbase: Cold Vault", "Coinbase", "exchange", "ethereum", "low"),
        ("0x6cc5f688a315f3dc28a7781717a9a798a59fda7b", "OKX: Hot Wallet", "OKX", "exchange", "ethereum", "low"),
        ("0x98ec059dc3adfbdd63429454aeb0c990fba4a128", "OKX: Deposit Relay", "OKX", "exchange", "ethereum", "low"),
        ("0x2910543af39aba0cd09dbb2d50200b3e800a63d2", "Kraken: Hot Wallet", "Kraken", "exchange", "ethereum", "low"),
        ("0xae2d4617c862309a3d75a0ffb358c7a5009c673f", "Kraken: Cold Wallet", "Kraken", "exchange", "ethereum", "low"),
        ("0xf89d7b9c864f589bbf53a82105107622b35eaa40", "Bybit: Hot Wallet", "Bybit", "exchange", "ethereum", "low"),
        ("0x1db92e2eebc8e0c075a02bea49a2935bcd2dfcf4", "Bybit: Cold Storage", "Bybit", "exchange", "ethereum", "low"),
        ("0x0d0707963952f2fba59dd06f2b425ace40b492fe", "Gate.io: Hot Wallet", "Gate.io", "exchange", "ethereum", "low"),
        ("0xd6216fc19db775df9774a6e33526131da7d19a2c", "KuCoin: Hot Wallet", "KuCoin", "exchange", "ethereum", "low"),
        ("0x77134cbc06cb00b66f4c7e623d5fdbf6777635ec", "Bitfinex: Hot Wallet", "Bitfinex", "exchange", "ethereum", "low"),
        ("0xab5c66752a9e8167967685f1450532fb96d5d24f", "HTX: Hot Wallet", "HTX", "exchange", "ethereum", "low"),
        ("0x75e89d5979e4f6fba9f97c104c2f0afb3f1dcb88", "MEXC: Hot Wallet", "MEXC", "exchange", "ethereum", "low"),
        ("0x97b9d2102a9a65a26e1ee82d59e42d1b73b68689", "Bitget: Hot Wallet", "Bitget", "exchange", "ethereum", "low"),
        // Market Makers, Funds & Smart Money (Arkham-style)
        ("0xdbf5e9c5206d0db70a90108bf936da60221dc080", "Wintermute: Trading Desk", "Wintermute", "fund", "ethereum", "neutral"),
        ("0x4f3a120e72c76c22ae802d129f599bfdbc31cb81", "Wintermute: Vault", "Wintermute", "fund", "ethereum", "neutral"),
        ("0xf584f8728b874a6a5c7a8d4d387c9aae9172d621", "Jump Trading: Active Desk", "Jump Trading", "fund", "ethereum", "neutral"),
        ("0x9507c04b10486fc470a90c154a57d930262a1f41", "Jump Crypto: Treasury", "Jump Trading", "fund", "ethereum", "neutral"),
        ("0x57757e3d981446d585af0d9ae4d7df6d64647806", "Cumberland DRW: OTC", "Cumberland", "fund", "ethereum", "neutral"),
        ("0xd4b69e8d62c880e9dd55d419d5e07435c3538342", "DWF Labs: Market Making", "DWF Labs", "fund", "ethereum", "neutral"),
        ("0xdfc24b077bc1425ad1dea75bcb6f8158e10df303", "Hyperliquid: HLP Liquidity Vault", "Hyperliquid", "fund", "hyperliquid", "low"),
        ("0x2df1c51e09aecf9cacb7bc98cb1742757f163df7", "Hyperliquid: Arbitrum Bridge", "Hyperliquid", "bridge", "arbitrum", "low"),
        ("0xd8da6bf26964af9d7eed9e03e53415d37aa96045", "Vitalik Buterin (vitalik.eth)", "Vitalik Buterin", "whale", "ethereum", "low"),
        ("0x3ddfa8ec3052539b6c9549f12cea2c295cff5296", "Justin Sun: Public Wallet", "Justin Sun", "whale", "ethereum", "neutral"),
        // Treasuries & Stablecoin Issuers
        ("0x5754284f345afc66a98fbb0a0afe71e0f007b949", "Tether: Treasury", "Tether", "treasury", "ethereum", "low"),
        ("0x55fe002aeff02f77364de339a1292923a15844b8", "Circle: USDC Treasury", "Circle", "treasury", "ethereum", "low"),
        ("0xde0b295669a9fd93d5f28d9ec85e40f4cb697bae", "Ethereum Foundation: Multisig", "Ethereum Foundation", "treasury", "ethereum", "low"),
        // Bridges
        ("0x5c7bcd6e7de5423a257d81b442095a1a6ced35c5", "Across Protocol: SpokePool", "Across", "bridge", "ethereum", "medium"),
        ("0x8731d54e9d02c286767d56ac03e8037c07e01e98", "Stargate: Router", "Stargate", "bridge", "ethereum", "medium"),
        ("0x3ee18b2214aff97000d974cf647e7c347e8fa585", "Wormhole: Token Bridge", "Wormhole", "bridge", "ethereum", "medium"),
        ("0x3154cf16ccdb4c6d922629664174b904d80f2c35", "Base: Official Bridge", "Base", "bridge", "ethereum", "low"),
        ("0x8315177ab297ba92a06054ce80a67ed4dbd7ed3a", "Arbitrum: Bridge", "Arbitrum", "bridge", "ethereum", "low"),
        ("0x99c9fc46f92e8a1c0dec1b1747d010903e884be1", "Optimism: Gateway", "Optimism", "bridge", "ethereum", "low"),
        ("0x32400084c286cf3e17e7b677ea9583e60a000324", "zkSync Era: Bridge", "zkSync", "bridge", "ethereum", "low"),
        ("0xd37bbe5744d730a1d98d8dc97c42f0ca46ad7146", "THORChain: Router", "THORChain", "bridge", "ethereum", "medium"),
        ("0xb8901acb165ed027e32754e0ffe830802919727f", "Hop Protocol: ETH Bridge", "Hop", "bridge", "ethereum", "medium"),
        // DEXs & DeFi
        ("0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad", "Uniswap: Universal Router", "Uniswap", "dex", "ethereum", "low"),
        ("0x7a250d5630b4cf539739df2c5dacb4c659f2488d", "Uniswap V2: Router", "Uniswap", "dex", "ethereum", "low"),
        ("0x1111111254eeb25477b68fb85ed929f73a960582", "1inch v5: Aggregation Router", "1inch", "dex", "ethereum", "low"),
        ("0x9008d19f58aabd9ed0d60971565aa8510560ab41", "CoW Protocol: Settlement", "CoW Protocol", "dex", "ethereum", "low"),
        ("0xae7ab96520de3a18e5e111b5eaab095312d7fe84", "Lido: stETH Contract", "Lido", "defi", "ethereum", "low"),
        ("0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2", "Aave V3: Pool", "Aave", "defi", "ethereum", "low"),
        // Notable Exploiters / Sanctions (Forensic)
        ("0x098b716b8aaf21512996dc57eb0615e2383e2f96", "Lazarus Group: Ronin Exploiter", "Lazarus Group", "attacker", "ethereum", "high"),
        ("0x47666fab8bd0ac7003bce3f5c3585383f09486e2", "Bybit Exploiter: Drainer", "Lazarus Group", "attacker", "ethereum", "high"),
        ("0x59abf3837fa962d6853b4cc0a19513aa031fd32b", "FTX Accounts Drainer", "FTX Drainer", "attacker", "ethereum", "high"),
        // Bitcoin Entities
        ("34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo", "Binance: BTC Cold Wallet 1", "Binance", "exchange", "bitcoin", "low"),
        ("bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h", "Binance: BTC Hot Wallet", "Binance", "exchange", "bitcoin", "low"),
        ("3M219KR5vEneNb47ewrPfWyb5jQ2DjxRP6", "Binance: BTC Cold Wallet 2", "Binance", "exchange", "bitcoin", "low"),
        ("bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97", "Bitfinex: BTC Cold Wallet", "Bitfinex", "exchange", "bitcoin", "low"),
        ("bc1q4c8n5t00jmj8temxdgcc3t32nkg2wjwz24lywv", "Coinbase: Prime Custody", "Coinbase", "exchange", "bitcoin", "low"),
        ("3Kzh9qAqVWQhEsfQz7zEQL1EuSx5tyNLNS", "OKX: BTC Cold Wallet", "OKX", "exchange", "bitcoin", "low"),
        ("bc1qazcm763858nkj2dj986etajv6wquslv8uxwczt", "US Gov: Bitfinex Hack Seized", "US Government", "treasury", "bitcoin", "medium"),
        ("bc1qjasf9z3h7w3jspkhtgatgpyvvzgpa2wwd2lr0eh5tx44reyn2k7sfc27a4", "Tether: BTC Treasury", "Tether", "treasury", "bitcoin", "low"),
        ("1FeexV6bAHb8ybZjqQMjJrcCrHGW9sb6uF", "Mt. Gox: 80k BTC Hack Address", "Mt. Gox Hack", "attacker", "bitcoin", "high"),
        ("1P5ZEDWTKTFGxQjZphgWPQUpe554WKDfHQ", "Robinhood: BTC Cold Wallet", "Robinhood", "exchange", "bitcoin", "low"),
    ];

    rows.iter()
        .map(|&(addr, name, entity, cat, chain, risk)| EntityLabel {
            address: addr.to_string(),
            name: name.to_string(),
            entity: entity.to_string(),
            category: cat.to_string(),
            chain: chain.to_string(),
            source: "curated".to_string(),
            risk: risk.to_string(),
            tags: vec![cat.to_string(), chain.to_string()],
        })
        .collect()
}
