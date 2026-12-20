use std::collections::{HashMap, HashSet, VecDeque};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use dex_core::{TraceDestination, TraceEdge, TraceGraphResponse, TraceNode, TraceSummary};
use serde_json::Value;

use crate::entity_labels::EntityLabelEngine;

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn short_addr(addr: &str) -> String {
    if addr.len() > 12 {
        format!("{}…{}", &addr[..6], &addr[addr.len() - 4..])
    } else {
        addr.to_string()
    }
}

const ESPLORA_MIRRORS: &[&str] = &[
    "https://blockstream.info/api",
    "https://mempool.emzy.de/api",
    "https://btcscan.org/api",
    "https://mempool.space/api",
];

fn is_bitcoin_address(s: &str) -> bool {
    let t = s.trim();
    let lower = t.to_ascii_lowercase();
    (lower.starts_with("bc1") && t.len() >= 26 && t.len() <= 90)
        || ((t.starts_with('1') || t.starts_with('3'))
            && t.len() >= 26
            && t.len() <= 36
            && !t.starts_with("0x"))
}

fn is_bitcoin_txid(s: &str) -> bool {
    let t = s.trim();
    t.len() == 64 && t.bytes().all(|b| b.is_ascii_hexdigit())
}

fn normalize_input_address(raw: &str) -> String {
    let t = raw.trim();
    for marker in ["/address/", "/tx/"] {
        if let Some(idx) = t.find(marker) {
            let after = &t[idx + marker.len()..];
            return after
                .split(['?', '#', '/'])
                .next()
                .unwrap_or(t)
                .trim()
                .to_string();
        }
    }
    t.to_string()
}

fn known_btc_entity(addr: &str, tx_count: u64, bal_btc: f64) -> (String, String) {
    const KNOWN_BTC: &[(&str, &str, &str)] = &[
        ("34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo", "Binance: Cold Wallet 1", "exchange"),
        ("bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h", "Binance: Hot Wallet", "exchange"),
        ("3M219KR5vEneNb47ewrPfWyb5jQ2DjxRP6", "Binance: Cold Wallet 2", "exchange"),
        ("bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97", "Bitfinex: Cold Wallet", "exchange"),
        ("bc1q4c8n5t00jmj8temxdgcc3t32nkg2wjwz24lywv", "Coinbase: Prime Custody", "exchange"),
        ("3Kzh9qAqVWQhEsfQz7zEQL1EuSx5tyNLNS", "OKX: Cold Wallet", "exchange"),
        ("bc1qazcm763858nkj2dj986etajv6wquslv8uxwczt", "Bitfinex Hack Recovery", "attacker"),
        ("bc1qjasf9z3h7w3jspkhtgatgpyvvzgpa2wwd2lr0eh5tx44reyn2k7sfc27a4", "Tether: BTC Treasury", "exchange"),
    ];
    for &(a, label, cat) in KNOWN_BTC {
        if addr == a {
            return (label.into(), cat.into());
        }
    }
    if tx_count >= 5000 {
        return (format!("High-Volume Hub ({tx_count} txs)"), "exchange".into());
    }
    if bal_btc >= 500.0 {
        return (format!("Whale Vault ({:.1} BTC)", bal_btc), "held".into());
    }
    ("Bitcoin Address".into(), "held".into())
}

fn blockscout_base(chain: &str) -> (&'static str, &'static str, &'static str) {
    match chain.to_ascii_lowercase().as_str() {
        "optimism" | "op" => ("https://optimism.blockscout.com", "Optimism", "ETH"),
        "arbitrum" | "arb" => ("https://arbitrum.blockscout.com", "Arbitrum", "ETH"),
        "base" => ("https://base.blockscout.com", "Base", "ETH"),
        _ => ("https://eth.blockscout.com", "Ethereum", "ETH"),
    }
}

/// Legacy fallback entity attribution registry (superseded by EntityLabelEngine)
#[allow(dead_code)]
fn known_entity(addr_lower: &str, blockscout_name: Option<&str>) -> (String, String) {
    const MIXERS: &[(&str, &str)] = &[
        ("0x12d66f87a04a9e220743712ce6d9bb1b5616b8fc", "Tornado Cash: 0.1 ETH"),
        ("0x47ce0c6ed5b0ce3d3a51fdb1c52dc66a7c3c2936", "Tornado Cash: 1 ETH"),
        ("0x910cbd523d972eb0a6f4cae4618ad62622b39dbf", "Tornado Cash: 10 ETH"),
        ("0xa160cdab225685da1d56aa342ad8841c3b53f291", "Tornado Cash: 100 ETH"),
        ("0xd90e2f925da726b50c4ed8d0fb90ad053324f31b", "Tornado Cash: Router"),
        ("0x722122df12d4e14e13ac3b6895a86e84145b6967", "Tornado Cash: Proxy"),
        ("0xfa7093cdd9ee6932b4eb2c9e1cde7ce00b1fa4b9", "Railgun: Smart Wallet"),
    ];
    for &(a, label) in MIXERS {
        if addr_lower == a {
            return (label.into(), "mixer".into());
        }
    }

    const EXCHANGES: &[(&str, &str)] = &[
        ("0x28c6c06298d514db089934071355e5743bf21d60", "Binance: Hot Wallet 14"),
        ("0x21a31ee1afc51d94c2efccaa2092ad1028285549", "Binance: Hot Wallet 15"),
        ("0xdfd5293d8e347dfe59e90efd55b2956a1343963d", "Binance: Hot Wallet 16"),
        ("0x56eddb7aa87536c09ccc2793473599fd21a8b17f", "Binance: Hot Wallet 17"),
        ("0x9696f59e4d72e237be84ffd425dcad154bf96976", "Binance: Hot Wallet 18"),
        ("0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43", "Coinbase: Hot Wallet 10"),
        ("0x71660c4005ba85c37ccec55d0c4493e66fe775d3", "Coinbase: Commerce"),
        ("0x503828976d22510aad0201ac7ec88293211d23da", "Coinbase: Cold Vault"),
        ("0x6cc5f688a315f3dc28a7781717a9a798a59fda7b", "OKX: Hot Wallet"),
        ("0x98ec059dc3adfbdd63429454aeb0c990fba4a128", "OKX: Deposit Relay"),
        ("0x2910543af39aba0cd09dbb2d50200b3e800a63d2", "Kraken: Hot Wallet"),
        ("0xae2d4617c862309a3d75a0ffb358c7a5009c673f", "Kraken: Cold Wallet"),
        ("0xf89d7b9c864f589bbf53a82105107622b35eaa40", "Bybit: Hot Wallet"),
        ("0x1db92e2eebc8e0c075a02bea49a2935bcd2dfcf4", "Bybit: Cold Storage"),
        ("0x0d0707963952f2fba59dd06f2b425ace40b492fe", "Gate.io: Hot Wallet"),
        ("0xd6216fc19db775df9774a6e33526131da7d19a2c", "KuCoin: Hot Wallet"),
        ("0x77134cbc06cb00b66f4c7e623d5fdbf6777635ec", "Bitfinex: Hot Wallet"),
        ("0xab5c66752a9e8167967685f1450532fb96d5d24f", "HTX: Hot Wallet"),
    ];
    for &(a, label) in EXCHANGES {
        if addr_lower == a {
            return (label.into(), "exchange".into());
        }
    }

    const BRIDGES: &[(&str, &str)] = &[
        ("0x5c7bcd6e7de5423a257d81b442095a1a6ced35c5", "Across Protocol: SpokePool"),
        ("0x8731d54e9d02c286767d56ac03e8037c07e01e98", "Stargate: Router"),
        ("0x3ee18b2214aff97000d974cf647e7c347e8fa585", "Wormhole: Token Bridge"),
        ("0x3154cf16ccdb4c6d922629664174b904d80f2c35", "Base: Official Bridge"),
        ("0x8315177ab297ba92a06054ce80a67ed4dbd7ed3a", "Arbitrum: Bridge"),
        ("0x99c9fc46f92e8a1c0dec1b1747d010903e884be1", "Optimism: Gateway"),
        ("0x32400084c286cf3e17e7b677ea9583e60a000324", "zkSync Era: Bridge"),
        ("0xd37bbe5744d730a1d98d8dc97c42f0ca46ad7146", "THORChain: Router"),
        ("0xb8901acb165ed027e32754e0ffe830802919727f", "Hop Protocol: ETH Bridge"),
    ];
    for &(a, label) in BRIDGES {
        if addr_lower == a {
            return (label.into(), "bridge".into());
        }
    }

    const DEXS: &[(&str, &str)] = &[
        ("0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad", "Uniswap: Universal Router"),
        ("0x7a250d5630b4cf539739df2c5dacb4c659f2488d", "Uniswap V2: Router"),
        ("0x1111111254eeb25477b68fb85ed929f73a960582", "1inch v5: Aggregation Router"),
        ("0x9008d19f58aabd9ed0d60971565aa8510560ab41", "CoW Protocol: Settlement"),
    ];
    for &(a, label) in DEXS {
        if addr_lower == a {
            return (label.into(), "dex".into());
        }
    }

    if let Some(name) = blockscout_name {
        let lower = name.to_ascii_lowercase();
        if lower.contains("tornado") || lower.contains("railgun") || lower.contains("mixer") {
            return (name.to_string(), "mixer".into());
        }
        if [
            "binance", "coinbase", "kraken", "okx", "bybit", "kucoin", "gate", "htx", "bitfinex",
            "mexc", "bitget",
        ]
        .iter()
        .any(|k| lower.contains(k))
        {
            return (name.to_string(), "exchange".into());
        }
        if [
            "bridge",
            "stargate",
            "across",
            "wormhole",
            "thorchain",
            "hop",
            "relay",
            "orbiter",
        ]
        .iter()
        .any(|k| lower.contains(k))
        {
            return (name.to_string(), "bridge".into());
        }
        if ["uniswap", "1inch", "cow", "router", "swap", "sushiswap", "curve"]
            .iter()
            .any(|k| lower.contains(k))
        {
            return (name.to_string(), "dex".into());
        }
        if !name.is_empty() {
            return (name.to_string(), "held".into());
        }
    }

    ("Still held".into(), "held".into())
}

#[derive(Clone)]
pub struct TracerService {
    http: reqwest::Client,
    labels: Arc<EntityLabelEngine>,
}

impl TracerService {
    pub fn new(http: reqwest::Client, labels: Arc<EntityLabelEngine>) -> Self {
        Self { http, labels }
    }

    /// Live multi-hop tracer supporting BOTH EVM (Blockscout v2 Native + ERC-20) AND Bitcoin UTXO (mempool.space)
    pub async fn trace_address(
        &self,
        root_raw: &str,
        max_hops: u32,
        chain_raw: &str,
    ) -> TraceGraphResponse {
        let cleaned = normalize_input_address(root_raw);
        let trimmed = cleaned.as_str();
        if trimmed.eq_ignore_ascii_case("demo-exploit") || trimmed.is_empty() {
            return Self::demo_exploit_graph();
        }
        if is_bitcoin_txid(trimmed) {
            return self.trace_bitcoin_txid(trimmed, max_hops).await;
        }
        if chain_raw.eq_ignore_ascii_case("bitcoin")
            || chain_raw.eq_ignore_ascii_case("btc")
            || is_bitcoin_address(trimmed)
        {
            return self.trace_bitcoin(trimmed, max_hops).await;
        }

        let (base_url, chain_name, native_sym) = blockscout_base(chain_raw);
        let max_hops = max_hops.clamp(1, 3);
        let root_lower = trimmed.to_ascii_lowercase();

        let mut nodes: HashMap<String, TraceNode> = HashMap::new();
        let mut edges_map: HashMap<(String, String), TraceEdge> = HashMap::new();
        let mut visited: HashSet<String> = HashSet::new();
        let mut queue: VecDeque<(String, u32)> = VecDeque::new();

        let (eth_price, root_info) = tokio::join!(
            self.fetch_native_price(base_url),
            self.fetch_address_info(base_url, &root_lower)
        );
        let root_bal = root_info.0;
        let root_entity = self.labels.resolve_address(&root_lower, chain_raw).await;
        let root_label = root_entity
            .map(|e| e.name)
            .or(root_info.1)
            .unwrap_or_else(|| "Start Wallet".to_string());

        nodes.insert(
            root_lower.clone(),
            TraceNode {
                id: root_lower.clone(),
                address: trimmed.to_string(),
                short_address: short_addr(trimmed),
                label: format!("Start · {root_label}"),
                category: "start".into(),
                chain: chain_name.into(),
                hop: 0,
                balance_native: root_bal,
                balance_usd: root_bal * eth_price,
                total_received_usd: 0.0,
                total_sent_usd: 0.0,
                tx_count: 0,
            },
        );

        queue.push_back((root_lower.clone(), 0));
        visited.insert(root_lower.clone());

        let max_nodes = 32usize;

        while let Some((curr_addr, hop)) = queue.pop_front() {
            if hop >= max_hops || nodes.len() >= max_nodes {
                continue;
            }
            let outflows = self
                .fetch_combined_outflows(base_url, &curr_addr, eth_price, native_sym)
                .await;

            let branch_limit = if hop == 0 { 7 } else if hop == 1 { 4 } else { 2 };
            for flow in outflows.into_iter().take(branch_limit) {
                if nodes.len() >= max_nodes && !nodes.contains_key(&flow.to_addr) {
                    break;
                }
                let (label, category) = self
                    .labels
                    .classify_for_trace(&flow.to_addr, flow.to_name.as_deref())
                    .await;

                if !nodes.contains_key(&flow.to_addr) {
                    nodes.insert(
                        flow.to_addr.clone(),
                        TraceNode {
                            id: flow.to_addr.clone(),
                            address: flow.to_addr.clone(),
                            short_address: short_addr(&flow.to_addr),
                            label: label.clone(),
                            category: category.clone(),
                            chain: chain_name.into(),
                            hop: hop + 1,
                            balance_native: 0.0,
                            balance_usd: 0.0,
                            total_received_usd: 0.0,
                            total_sent_usd: 0.0,
                            tx_count: 0,
                        },
                    );
                }

                if let Some(src_n) = nodes.get_mut(&curr_addr) {
                    src_n.total_sent_usd += flow.usd_total;
                    src_n.tx_count += flow.tx_count;
                }
                if let Some(dst_n) = nodes.get_mut(&flow.to_addr) {
                    dst_n.total_received_usd += flow.usd_total;
                    dst_n.tx_count += flow.tx_count;
                }

                let edge_key = (curr_addr.clone(), flow.to_addr.clone());
                edges_map
                    .entry(edge_key)
                    .and_modify(|e| {
                        e.amount_usd += flow.usd_total;
                        e.amount_native += flow.native_total;
                        e.tx_count += flow.tx_count;
                    })
                    .or_insert(TraceEdge {
                        id: format!("e-{}-{}", short_addr(&curr_addr), short_addr(&flow.to_addr)),
                        source: curr_addr.clone(),
                        target: flow.to_addr.clone(),
                        amount_usd: flow.usd_total,
                        amount_native: flow.native_total,
                        asset_symbol: flow.primary_asset,
                        tx_count: flow.tx_count,
                        latest_tx_hash: flow.latest_hash,
                        latest_timestamp: flow.latest_ts,
                    });

                if category != "mixer" && category != "exchange" && visited.insert(flow.to_addr.clone())
                {
                    queue.push_back((flow.to_addr, hop + 1));
                }
            }
        }

        let node_list: Vec<TraceNode> = nodes.into_values().collect();
        let edge_list: Vec<TraceEdge> = edges_map.into_values().collect();
        let summary = Self::compute_summary(&node_list, &edge_list);
        let total_traced_usd = edge_list
            .iter()
            .filter(|e| e.source == root_lower)
            .map(|e| e.amount_usd)
            .sum::<f64>()
            .max(
                summary.to_mixers_usd
                    + summary.to_exchanges_usd
                    + summary.to_bridges_usd
                    + summary.still_held_usd,
            );

        TraceGraphResponse {
            id: format!("trace-{}", short_addr(trimmed)),
            title: format!("Live {chain_name} Trace (ETH + ERC-20) · {}", short_addr(trimmed)),
            root_address: trimmed.to_string(),
            chain: chain_name.into(),
            is_live: true,
            generated_at: now_ms(),
            total_traced_usd,
            nodes: node_list,
            edges: edge_list,
            summary,
        }
    }

    /// Incremental single-node +1 hop expansion (EVM or Bitcoin)
    pub async fn expand_node(
        &self,
        addr_raw: &str,
        current_hop: u32,
        chain_raw: &str,
    ) -> (Vec<TraceNode>, Vec<TraceEdge>) {
        let cleaned = normalize_input_address(addr_raw);
        if chain_raw.eq_ignore_ascii_case("bitcoin")
            || chain_raw.eq_ignore_ascii_case("btc")
            || is_bitcoin_address(&cleaned)
        {
            return self.expand_bitcoin_node(&cleaned, current_hop).await;
        }
        let (base_url, chain_name, native_sym) = blockscout_base(chain_raw);
        let src_lower = cleaned.to_ascii_lowercase();
        let eth_price = self.fetch_native_price(base_url).await;
        let outflows = self
            .fetch_combined_outflows(base_url, &src_lower, eth_price, native_sym)
            .await;

        let mut new_nodes = Vec::new();
        let mut new_edges = Vec::new();
        for flow in outflows.into_iter().take(6) {
            let (label, category) = self
                .labels
                .classify_for_trace(&flow.to_addr, flow.to_name.as_deref())
                .await;
            new_nodes.push(TraceNode {
                id: flow.to_addr.clone(),
                address: flow.to_addr.clone(),
                short_address: short_addr(&flow.to_addr),
                label,
                category,
                chain: chain_name.into(),
                hop: current_hop + 1,
                balance_native: 0.0,
                balance_usd: 0.0,
                total_received_usd: flow.usd_total,
                total_sent_usd: 0.0,
                tx_count: flow.tx_count,
            });
            new_edges.push(TraceEdge {
                id: format!("e-{}-{}", short_addr(&src_lower), short_addr(&flow.to_addr)),
                source: src_lower.clone(),
                target: flow.to_addr,
                amount_usd: flow.usd_total,
                amount_native: flow.native_total,
                asset_symbol: flow.primary_asset,
                tx_count: flow.tx_count,
                latest_tx_hash: flow.latest_hash,
                latest_timestamp: flow.latest_ts,
            });
        }
        (new_nodes, new_edges)
    }

    // ── Bitcoin UTXO Multi-Hop Tracer via Esplora Multi-Mirror API ──────────

    async fn fetch_esplora_json(&self, path: &str) -> Option<Value> {
        for base in ESPLORA_MIRRORS {
            let url = format!("{base}{path}");
            if let Ok(res) = self
                .http
                .get(&url)
                .timeout(Duration::from_secs(6))
                .header("User-Agent", "DexFlow/0.2")
                .send()
                .await
            {
                if res.status().is_success() {
                    if let Ok(v) = res.json::<Value>().await {
                        return Some(v);
                    }
                }
            }
        }
        None
    }

    async fn fetch_btc_price(&self) -> f64 {
        for url in [
            "https://mempool.emzy.de/api/v1/prices",
            "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd",
            "https://mempool.space/api/v1/prices",
        ] {
            if let Ok(res) = self
                .http
                .get(url)
                .timeout(Duration::from_secs(4))
                .header("User-Agent", "DexFlow/0.2")
                .send()
                .await
            {
                if let Ok(v) = res.json::<Value>().await {
                    if let Some(usd) = v
                        .get("USD")
                        .and_then(|x| x.as_f64())
                        .or_else(|| v.get("bitcoin").and_then(|b| b.get("usd")).and_then(|x| x.as_f64()))
                    {
                        if usd > 1000.0 {
                            return usd;
                        }
                    }
                }
            }
        }
        90_000.0
    }

    async fn fetch_btc_address_stats(&self, addr: &str) -> (f64, u64) {
        let Some(v) = self.fetch_esplora_json(&format!("/address/{addr}")).await else {
            return (0.0, 0);
        };
        let cs = v.get("chain_stats");
        let funded = cs.and_then(|c| c.get("funded_txo_sum")).and_then(|x| x.as_f64()).unwrap_or(0.0);
        let spent = cs.and_then(|c| c.get("spent_txo_sum")).and_then(|x| x.as_f64()).unwrap_or(0.0);
        let tx_count = cs.and_then(|c| c.get("tx_count")).and_then(|x| x.as_u64()).unwrap_or(0);
        ((funded - spent).max(0.0) / 1e8, tx_count)
    }

    async fn trace_bitcoin_txid(&self, txid: &str, max_hops: u32) -> TraceGraphResponse {
        let Some(tx) = self.fetch_esplora_json(&format!("/tx/{txid}")).await else {
            return self.trace_bitcoin(txid, max_hops).await;
        };
        // Pick the largest input address as the root wallet, falling back to largest output address
        let mut in_totals: HashMap<String, f64> = HashMap::new();
        if let Some(vins) = tx.get("vin").and_then(|v| v.as_array()) {
            for vi in vins {
                if let Some(prev) = vi.get("prevout") {
                    if let Some(addr) = prev.get("scriptpubkey_address").and_then(|a| a.as_str()) {
                        let val = prev.get("value").and_then(|x| x.as_f64()).unwrap_or(0.0);
                        *in_totals.entry(addr.to_string()).or_insert(0.0) += val;
                    }
                }
            }
        }
        let root_addr = in_totals
            .into_iter()
            .max_by(|a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal))
            .map(|(a, _)| a)
            .or_else(|| {
                tx.get("vout")
                    .and_then(|v| v.as_array())
                    .and_then(|arr| {
                        arr.iter()
                            .filter_map(|vo| {
                                Some((
                                    vo.get("scriptpubkey_address")?.as_str()?.to_string(),
                                    vo.get("value")?.as_f64().unwrap_or(0.0),
                                ))
                            })
                            .max_by(|a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal))
                            .map(|(a, _)| a)
                    })
            })
            .unwrap_or_else(|| txid.to_string());

        let mut resp = self.trace_bitcoin(&root_addr, max_hops).await;
        let block_h = tx.get("status").and_then(|s| s.get("block_height")).and_then(|b| b.as_u64());
        resp.title = match block_h {
            Some(h) => format!("Live Bitcoin TX #{h} ({}) · {}", short_addr(txid), short_addr(&root_addr)),
            None => format!("Live Bitcoin TX ({}) · {}", short_addr(txid), short_addr(&root_addr)),
        };
        resp
    }

    async fn fetch_btc_outflows(&self, addr: &str, btc_price: f64) -> Vec<AggFlow> {
        let Some(v) = self.fetch_esplora_json(&format!("/address/{addr}/txs")).await else {
            return vec![];
        };
        let Some(txs) = v.as_array() else {
            return vec![];
        };

        let mut agg: HashMap<String, AggFlow> = HashMap::new();
        for tx in txs {
            let is_sender = tx
                .get("vin")
                .and_then(|v| v.as_array())
                .map(|vins| {
                    vins.iter().any(|vi| {
                        vi.get("prevout")
                            .and_then(|p| p.get("scriptpubkey_address"))
                            .and_then(|a| a.as_str())
                            == Some(addr)
                    })
                })
                .unwrap_or(false);
            if !is_sender {
                continue;
            }
            let txid = tx.get("txid").and_then(|x| x.as_str()).map(|s| s.to_string());
            let block_ts = tx
                .get("status")
                .and_then(|s| s.get("block_time"))
                .and_then(|t| t.as_i64())
                .map(|s| s * 1000);

            if let Some(vouts) = tx.get("vout").and_then(|v| v.as_array()) {
                for vo in vouts {
                    let Some(to_addr) = vo.get("scriptpubkey_address").and_then(|a| a.as_str()) else {
                        continue;
                    };
                    if to_addr == addr {
                        continue; // self-change output
                    }
                    let sats = vo.get("value").and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let btc = sats / 1e8;
                    if btc < 0.0005 {
                        continue; // filter dust outputs
                    }
                    let usd = btc * btc_price;
                    agg.entry(to_addr.to_string())
                        .and_modify(|e| {
                            e.usd_total += usd;
                            e.native_total += btc;
                            e.tx_count += 1;
                        })
                        .or_insert(AggFlow {
                            to_addr: to_addr.to_string(),
                            to_name: None,
                            usd_total: usd,
                            native_total: btc,
                            primary_asset: "BTC".into(),
                            largest_single_usd: usd,
                            tx_count: 1,
                            latest_hash: txid.clone(),
                            latest_ts: block_ts,
                        });
                }
            }
        }

        // If wallet only has self-consolidation / Taproot loops (no external outflows), surface external funding counterparties
        if agg.is_empty() {
            for tx in txs {
                let txid = tx.get("txid").and_then(|x| x.as_str()).map(|s| s.to_string());
                let block_ts = tx
                    .get("status")
                    .and_then(|s| s.get("block_time"))
                    .and_then(|t| t.as_i64())
                    .map(|s| s * 1000);
                if let Some(vins) = tx.get("vin").and_then(|v| v.as_array()) {
                    for vi in vins {
                        let Some(prev) = vi.get("prevout") else { continue };
                        let Some(from_addr) = prev.get("scriptpubkey_address").and_then(|a| a.as_str()) else {
                            continue;
                        };
                        if from_addr == addr {
                            continue;
                        }
                        let btc = prev.get("value").and_then(|v| v.as_f64()).unwrap_or(0.0) / 1e8;
                        if btc < 0.0005 {
                            continue;
                        }
                        let usd = btc * btc_price;
                        agg.entry(from_addr.to_string())
                            .and_modify(|e| {
                                e.usd_total += usd;
                                e.native_total += btc;
                                e.tx_count += 1;
                            })
                            .or_insert(AggFlow {
                                to_addr: from_addr.to_string(),
                                to_name: None,
                                usd_total: usd,
                                native_total: btc,
                                primary_asset: "BTC (Inflow)".into(),
                                largest_single_usd: usd,
                                tx_count: 1,
                                latest_hash: txid.clone(),
                                latest_ts: block_ts,
                            });
                    }
                }
            }
        }

        let mut list: Vec<AggFlow> = agg.into_values().collect();
        list.sort_by(|a, b| {
            b.usd_total
                .partial_cmp(&a.usd_total)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        list
    }

    async fn trace_bitcoin(&self, root: &str, max_hops: u32) -> TraceGraphResponse {
        let max_hops = max_hops.clamp(1, 3);
        let (btc_price, (root_bal, root_txs)) = tokio::join!(
            self.fetch_btc_price(),
            self.fetch_btc_address_stats(root)
        );

        let mut nodes: HashMap<String, TraceNode> = HashMap::new();
        let mut edges_map: HashMap<(String, String), TraceEdge> = HashMap::new();
        let mut visited: HashSet<String> = HashSet::new();
        let mut queue: VecDeque<(String, u32)> = VecDeque::new();

        nodes.insert(
            root.to_string(),
            TraceNode {
                id: root.to_string(),
                address: root.to_string(),
                short_address: short_addr(root),
                label: format!("Start · {:.2} BTC", root_bal),
                category: "start".into(),
                chain: "Bitcoin".into(),
                hop: 0,
                balance_native: root_bal,
                balance_usd: root_bal * btc_price,
                total_received_usd: 0.0,
                total_sent_usd: 0.0,
                tx_count: root_txs as u32,
            },
        );
        queue.push_back((root.to_string(), 0));
        visited.insert(root.to_string());

        let max_nodes = 28usize;

        while let Some((curr_addr, hop)) = queue.pop_front() {
            if hop >= max_hops || nodes.len() >= max_nodes {
                continue;
            }
            let outflows = self.fetch_btc_outflows(&curr_addr, btc_price).await;
            let branch_limit = if hop == 0 { 6 } else if hop == 1 { 4 } else { 2 };

            // Fetch stats for top recipients in parallel
            let top_flows: Vec<AggFlow> = outflows.into_iter().take(branch_limit).collect();
            let stats_futs = top_flows.iter().map(|f| self.fetch_btc_address_stats(&f.to_addr));
            let stats_res = futures_util::future::join_all(stats_futs).await;

            for (flow, (bal_btc, tx_cnt)) in top_flows.into_iter().zip(stats_res) {
                if nodes.len() >= max_nodes && !nodes.contains_key(&flow.to_addr) {
                    break;
                }
                let (label, category) = match self.labels.lookup_local(&flow.to_addr).await {
                    Some(hit) => (hit.name, hit.category),
                    None => known_btc_entity(&flow.to_addr, tx_cnt, bal_btc),
                };
                if !nodes.contains_key(&flow.to_addr) {
                    nodes.insert(
                        flow.to_addr.clone(),
                        TraceNode {
                            id: flow.to_addr.clone(),
                            address: flow.to_addr.clone(),
                            short_address: short_addr(&flow.to_addr),
                            label: label.clone(),
                            category: category.clone(),
                            chain: "Bitcoin".into(),
                            hop: hop + 1,
                            balance_native: bal_btc,
                            balance_usd: bal_btc * btc_price,
                            total_received_usd: 0.0,
                            total_sent_usd: 0.0,
                            tx_count: tx_cnt as u32,
                        },
                    );
                }
                if let Some(src_n) = nodes.get_mut(&curr_addr) {
                    src_n.total_sent_usd += flow.usd_total;
                }
                if let Some(dst_n) = nodes.get_mut(&flow.to_addr) {
                    dst_n.total_received_usd += flow.usd_total;
                }
                let edge_key = (curr_addr.clone(), flow.to_addr.clone());
                edges_map
                    .entry(edge_key)
                    .and_modify(|e| {
                        e.amount_usd += flow.usd_total;
                        e.amount_native += flow.native_total;
                        e.tx_count += flow.tx_count;
                    })
                    .or_insert(TraceEdge {
                        id: format!("e-{}-{}", short_addr(&curr_addr), short_addr(&flow.to_addr)),
                        source: curr_addr.clone(),
                        target: flow.to_addr.clone(),
                        amount_usd: flow.usd_total,
                        amount_native: flow.native_total,
                        asset_symbol: format!("{:.2} BTC", flow.native_total),
                        tx_count: flow.tx_count,
                        latest_tx_hash: flow.latest_hash,
                        latest_timestamp: flow.latest_ts,
                    });

                // Only continue hopping through non-exchange intermediate addresses
                if category != "exchange" && tx_cnt < 5000 && visited.insert(flow.to_addr.clone()) {
                    queue.push_back((flow.to_addr, hop + 1));
                }
            }
        }

        let node_list: Vec<TraceNode> = nodes.into_values().collect();
        let edge_list: Vec<TraceEdge> = edges_map.into_values().collect();
        let summary = Self::compute_summary(&node_list, &edge_list);
        let total_traced_usd = edge_list
            .iter()
            .filter(|e| e.source == root)
            .map(|e| e.amount_usd)
            .sum::<f64>()
            .max(root_bal * btc_price);

        TraceGraphResponse {
            id: format!("btc-{}", short_addr(root)),
            title: format!("Live Bitcoin UTXO Trace (Esplora) · {}", short_addr(root)),
            root_address: root.to_string(),
            chain: "Bitcoin".into(),
            is_live: true,
            generated_at: now_ms(),
            total_traced_usd,
            nodes: node_list,
            edges: edge_list,
            summary,
        }
    }

    async fn expand_bitcoin_node(&self, addr: &str, current_hop: u32) -> (Vec<TraceNode>, Vec<TraceEdge>) {
        let btc_price = self.fetch_btc_price().await;
        let outflows = self.fetch_btc_outflows(addr, btc_price).await;
        let top_flows: Vec<AggFlow> = outflows.into_iter().take(6).collect();
        let stats_res = futures_util::future::join_all(
            top_flows.iter().map(|f| self.fetch_btc_address_stats(&f.to_addr)),
        )
        .await;

        let mut new_nodes = Vec::new();
        let mut new_edges = Vec::new();
        for (flow, (bal_btc, tx_cnt)) in top_flows.into_iter().zip(stats_res) {
            let (label, category) = match self.labels.lookup_local(&flow.to_addr).await {
                Some(hit) => (hit.name, hit.category),
                None => known_btc_entity(&flow.to_addr, tx_cnt, bal_btc),
            };
            new_nodes.push(TraceNode {
                id: flow.to_addr.clone(),
                address: flow.to_addr.clone(),
                short_address: short_addr(&flow.to_addr),
                label,
                category,
                chain: "Bitcoin".into(),
                hop: current_hop + 1,
                balance_native: bal_btc,
                balance_usd: bal_btc * btc_price,
                total_received_usd: flow.usd_total,
                total_sent_usd: 0.0,
                tx_count: tx_cnt as u32,
            });
            new_edges.push(TraceEdge {
                id: format!("e-{}-{}", short_addr(addr), short_addr(&flow.to_addr)),
                source: addr.to_string(),
                target: flow.to_addr,
                amount_usd: flow.usd_total,
                amount_native: flow.native_total,
                asset_symbol: format!("{:.2} BTC", flow.native_total),
                tx_count: flow.tx_count,
                latest_tx_hash: flow.latest_hash,
                latest_timestamp: flow.latest_ts,
            });
        }
        (new_nodes, new_edges)
    }

    /// Fetches native ETH txs AND ERC-20 token transfers in parallel and aggregates by destination
    async fn fetch_combined_outflows(
        &self,
        base_url: &str,
        addr_lower: &str,
        eth_price: f64,
        native_sym: &str,
    ) -> Vec<AggFlow> {
        let (native_txs, erc20_txs) = tokio::join!(
            self.fetch_outgoing_native(base_url, addr_lower, eth_price, native_sym),
            self.fetch_outgoing_erc20(base_url, addr_lower, eth_price)
        );

        let mut agg: HashMap<String, AggFlow> = HashMap::new();
        for item in native_txs.into_iter().chain(erc20_txs) {
            if item.to_addr.is_empty() || item.to_addr == addr_lower || item.usd_val < 1.0 {
                continue;
            }
            agg.entry(item.to_addr.clone())
                .and_modify(|e| {
                    e.usd_total += item.usd_val;
                    e.native_total += item.native_val;
                    e.tx_count += 1;
                    if item.usd_val > e.largest_single_usd {
                        e.largest_single_usd = item.usd_val;
                        e.primary_asset = item.asset.clone();
                    }
                    if e.to_name.is_none() {
                        e.to_name = item.to_name.clone();
                    }
                })
                .or_insert(AggFlow {
                    to_addr: item.to_addr,
                    to_name: item.to_name,
                    usd_total: item.usd_val,
                    native_total: item.native_val,
                    primary_asset: item.asset,
                    largest_single_usd: item.usd_val,
                    tx_count: 1,
                    latest_hash: item.hash,
                    latest_ts: item.ts,
                });
        }

        let mut out: Vec<AggFlow> = agg.into_values().collect();
        out.sort_by(|a, b| {
            b.usd_total
                .partial_cmp(&a.usd_total)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        out
    }

    async fn fetch_outgoing_native(
        &self,
        base_url: &str,
        addr: &str,
        eth_price: f64,
        native_sym: &str,
    ) -> Vec<RawFlow> {
        let url = format!("{base_url}/api/v2/addresses/{addr}/transactions?filter=from");
        let Ok(res) = self
            .http
            .get(&url)
            .timeout(Duration::from_secs(6))
            .header("User-Agent", "DexFlow/0.2")
            .send()
            .await
        else {
            return vec![];
        };
        let Ok(v) = res.json::<Value>().await else {
            return vec![];
        };
        let Some(items) = v.get("items").and_then(|i| i.as_array()) else {
            return vec![];
        };
        items
            .iter()
            .filter_map(|item| {
                let to_obj = item.get("to")?;
                let to_addr = to_obj.get("hash")?.as_str()?.to_ascii_lowercase();
                let to_name = to_obj.get("name").and_then(|x| x.as_str()).map(|s| s.to_string());
                let wei = item
                    .get("value")
                    .and_then(|x| x.as_str())
                    .and_then(|s| s.parse::<f64>().ok())
                    .unwrap_or(0.0);
                let eth_val = wei / 1e18;
                if eth_val < 0.0005 {
                    return None;
                }
                let hash = item.get("hash").and_then(|x| x.as_str()).map(|s| s.to_string());
                let ts = item
                    .get("timestamp")
                    .and_then(|t| t.as_str())
                    .and_then(|s| chrono::DateTime::parse_from_rfc3339(s).ok())
                    .map(|dt| dt.timestamp_millis());
                Some(RawFlow {
                    to_addr,
                    to_name,
                    usd_val: eth_val * eth_price,
                    native_val: eth_val,
                    asset: native_sym.to_string(),
                    hash,
                    ts,
                })
            })
            .collect()
    }

    async fn fetch_outgoing_erc20(
        &self,
        base_url: &str,
        addr: &str,
        eth_price: f64,
    ) -> Vec<RawFlow> {
        let url = format!(
            "{base_url}/api/v2/addresses/{addr}/token-transfers?type=ERC-20&filter=from"
        );
        let Ok(res) = self
            .http
            .get(&url)
            .timeout(Duration::from_secs(6))
            .header("User-Agent", "DexFlow/0.2")
            .send()
            .await
        else {
            return vec![];
        };
        let Ok(v) = res.json::<Value>().await else {
            return vec![];
        };
        let Some(items) = v.get("items").and_then(|i| i.as_array()) else {
            return vec![];
        };
        items
            .iter()
            .filter_map(|item| {
                let to_obj = item.get("to")?;
                let to_addr = to_obj.get("hash")?.as_str()?.to_ascii_lowercase();
                let to_name = to_obj.get("name").and_then(|x| x.as_str()).map(|s| s.to_string());
                let token = item.get("token")?;
                let sym = token
                    .get("symbol")
                    .and_then(|x| x.as_str())
                    .unwrap_or("ERC20")
                    .to_string();
                let decimals = item
                    .get("total")
                    .and_then(|t| t.get("decimals"))
                    .and_then(|d| d.as_str())
                    .and_then(|s| s.parse::<i32>().ok())
                    .unwrap_or(18);
                let raw_val = item
                    .get("total")
                    .and_then(|t| t.get("value"))
                    .and_then(|v| v.as_str())
                    .and_then(|s| s.parse::<f64>().ok())
                    .unwrap_or(0.0);
                let amount = raw_val / 10_f64.powi(decimals.clamp(0, 18));
                let sym_up = sym.to_ascii_uppercase();
                let rate = token
                    .get("exchange_rate")
                    .and_then(|r| r.as_str())
                    .and_then(|s| s.parse::<f64>().ok())
                    .unwrap_or_else(|| {
                        if ["USDT", "USDC", "DAI", "USDE", "FDUSD", "PYUSD", "TUSD"].contains(&sym_up.as_str()) {
                            1.0
                        } else if ["WETH", "STETH", "WSTETH", "RETH", "CBETH"].contains(&sym_up.as_str()) {
                            eth_price
                        } else if ["WBTC", "CBBTC", "TBTC"].contains(&sym_up.as_str()) {
                            eth_price * 28.0
                        } else {
                            0.0
                        }
                    });
                let usd_val = amount * rate;
                if usd_val < 5.0 {
                    return None;
                }
                let hash = item.get("tx_hash").and_then(|x| x.as_str()).map(|s| s.to_string());
                let ts = item
                    .get("timestamp")
                    .and_then(|t| t.as_str())
                    .and_then(|s| chrono::DateTime::parse_from_rfc3339(s).ok())
                    .map(|dt| dt.timestamp_millis());
                Some(RawFlow {
                    to_addr,
                    to_name,
                    usd_val,
                    native_val: amount,
                    asset: sym,
                    hash,
                    ts,
                })
            })
            .collect()
    }

    fn compute_summary(nodes: &[TraceNode], edges: &[TraceEdge]) -> TraceSummary {
        let mut to_mixers = 0.0;
        let mut to_exchanges = 0.0;
        let mut to_bridges = 0.0;
        let mut still_held = 0.0;
        let mut destinations: Vec<TraceDestination> = Vec::new();
        let outgoing_sources: HashSet<&str> = edges.iter().map(|e| e.source.as_str()).collect();

        for n in nodes {
            if n.category == "start" {
                continue;
            }
            let val = n.total_received_usd.max(n.balance_usd);
            match n.category.as_str() {
                "mixer" => {
                    to_mixers += val;
                    destinations.push(TraceDestination {
                        label: n.label.clone(),
                        category: n.category.clone(),
                        address: n.address.clone(),
                        amount_usd: val,
                        pct: 0.0,
                    });
                }
                "exchange" => {
                    to_exchanges += val;
                    destinations.push(TraceDestination {
                        label: n.label.clone(),
                        category: n.category.clone(),
                        address: n.address.clone(),
                        amount_usd: val,
                        pct: 0.0,
                    });
                }
                "bridge" => {
                    to_bridges += val;
                    destinations.push(TraceDestination {
                        label: n.label.clone(),
                        category: n.category.clone(),
                        address: n.address.clone(),
                        amount_usd: val,
                        pct: 0.0,
                    });
                }
                _ => {
                    if !outgoing_sources.contains(n.id.as_str()) {
                        still_held += val;
                        destinations.push(TraceDestination {
                            label: n.label.clone(),
                            category: n.category.clone(),
                            address: n.address.clone(),
                            amount_usd: val,
                            pct: 0.0,
                        });
                    }
                }
            }
        }

        let denom = (to_mixers + to_exchanges + to_bridges + still_held).max(1.0);
        for d in &mut destinations {
            d.pct = ((d.amount_usd / denom) * 1000.0).round() / 10.0;
        }
        destinations.sort_by(|a, b| {
            b.amount_usd
                .partial_cmp(&a.amount_usd)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        destinations.truncate(12);

        TraceSummary {
            to_mixers_usd: to_mixers,
            to_exchanges_usd: to_exchanges,
            to_bridges_usd: to_bridges,
            still_held_usd: still_held,
            destinations,
        }
    }

    async fn fetch_native_price(&self, base_url: &str) -> f64 {
        if let Ok(res) = self
            .http
            .get(format!("{base_url}/api/v2/stats"))
            .timeout(Duration::from_secs(5))
            .header("User-Agent", "DexFlow/0.2")
            .send()
            .await
        {
            if let Ok(v) = res.json::<Value>().await {
                if let Some(p) = v
                    .get("coin_price")
                    .and_then(|x| x.as_str())
                    .and_then(|s| s.parse::<f64>().ok())
                {
                    if p > 100.0 {
                        return p;
                    }
                }
            }
        }
        2500.0
    }

    async fn fetch_address_info(&self, base_url: &str, addr: &str) -> (f64, Option<String>) {
        let url = format!("{base_url}/api/v2/addresses/{addr}");
        let Ok(res) = self
            .http
            .get(&url)
            .timeout(Duration::from_secs(5))
            .header("User-Agent", "DexFlow/0.2")
            .send()
            .await
        else {
            return (0.0, None);
        };
        let Ok(v) = res.json::<Value>().await else {
            return (0.0, None);
        };
        let wei = v
            .get("coin_balance")
            .and_then(|x| x.as_str())
            .and_then(|s| s.parse::<f64>().ok())
            .unwrap_or(0.0);
        let name = v
            .get("name")
            .and_then(|x| x.as_str())
            .map(|s| s.to_string())
            .or_else(|| {
                v.get("ens_domain_name")
                    .and_then(|x| x.as_str())
                    .map(|s| s.to_string())
            });
        (wei / 1e18, name)
    }

    pub fn demo_exploit_graph() -> TraceGraphResponse {
        let mk_node = |id: &str, addr: &str, label: &str, cat: &str, hop: u32, bal: f64, rx: f64, tx: f64| {
            TraceNode {
                id: id.into(),
                address: addr.into(),
                short_address: short_addr(addr),
                label: label.into(),
                category: cat.into(),
                chain: "Ethereum".into(),
                hop,
                balance_native: bal,
                balance_usd: bal * 2500.0,
                total_received_usd: rx,
                total_sent_usd: tx,
                tx_count: ((rx / 120_000.0).max(1.0)) as u32,
            }
        };
        let mk_edge = |s: &str, t: &str, usd: f64, asset: &str, cnt: u32| TraceEdge {
            id: format!("e-{s}-{t}"),
            source: s.into(),
            target: t.into(),
            amount_usd: usd,
            amount_native: usd / 2500.0,
            asset_symbol: asset.into(),
            tx_count: cnt,
            latest_tx_hash: None,
            latest_timestamp: Some(now_ms() - 3_600_000),
        };

        let nodes = vec![
            mk_node("s1", "0x03367d2e4c9f0011223344556677889900004f7a", "Start · Victim Vault", "start", 0, 823.0, 0.0, 2_980_000.0),
            mk_node("s2", "0x69c81100aa223344556677889900112233447841", "Start · Drain Relay", "start", 0, 0.01, 0.0, 1_840_000.0),
            mk_node("h1a", "0x5c7bcd6e7de5423a257d81b442095a1a6ced35c5", "Across Protocol: SpokePool", "bridge", 1, 0.0, 482_000.0, 482_000.0),
            mk_node("h1b", "0xb8774422110099887766554433221100aabbbece", "Splitter Relay #1", "attacker", 1, 0.04, 1_940_000.0, 1_920_000.0),
            mk_node("h1c", "0x422099887766554433221100ffeeddccbbaad255", "Attacker Wallet #1", "attacker", 1, 0.02, 1_320_000.0, 1_310_000.0),
            mk_node("h1d", "0xb62a887766554433221100aabbccddeeff0038c3", "Attacker Wallet #2", "attacker", 1, 0.02, 1_078_000.0, 960_000.0),
            mk_node("h2a", "0xed3d11223344556677889900aabbccddeeff9cd7", "Aggregation Hub", "attacker", 2, 0.02, 1_680_000.0, 1_650_000.0),
            mk_node("h2b", "0x48ab99887766554433221100aabbccddeeff542e", "Still held · Cold A", "held", 2, 198.0, 594_000.0, 0.0),
            mk_node("h2c", "0xc4c5887766554433221100aabbccddeeff007de2", "Still held · Cold B", "held", 2, 165.0, 497_000.0, 0.0),
            mk_node("h2d", "0x12d66f87a04a9e220743712ce6d9bb1b5616b8fc", "Tornado Cash: 0.1 ETH", "mixer", 2, 0.0, 249_000.0, 0.0),
            mk_node("h3a", "0x910cbd523d972eb0a6f4cae4618ad62622b39dbf", "Tornado Cash: 10 ETH", "mixer", 3, 0.0, 684_000.0, 0.0),
            mk_node("h3b", "0xa160cdab225685da1d56aa342ad8841c3b53f291", "Tornado Cash: 100 ETH", "mixer", 3, 0.0, 912_000.0, 0.0),
            mk_node("h3c", "0x28c6c06298d514db089934071355e5743bf21d60", "Binance: Hot Wallet 14", "exchange", 3, 0.0, 540_000.0, 0.0),
            mk_node("h3d", "0x6cc5f688a315f3dc28a7781717a9a798a59fda7b", "OKX: Hot Wallet", "exchange", 3, 0.0, 385_000.0, 0.0),
        ];

        let edges = vec![
            mk_edge("s1", "h1a", 482_000.0, "USDC", 3),
            mk_edge("s1", "h1b", 1_420_000.0, "ETH", 4),
            mk_edge("s1", "h1c", 1_078_000.0, "USDT", 2),
            mk_edge("s2", "h1b", 520_000.0, "WETH", 2),
            mk_edge("s2", "h1c", 242_000.0, "ETH", 1),
            mk_edge("s2", "h1d", 1_078_000.0, "USDT", 3),
            mk_edge("h1b", "h2b", 594_000.0, "ETH", 1),
            mk_edge("h1b", "h2c", 497_000.0, "WETH", 1),
            mk_edge("h1b", "h2a", 829_000.0, "ETH", 5),
            mk_edge("h1c", "h2a", 851_000.0, "ETH", 4),
            mk_edge("h1c", "h2d", 249_000.0, "ETH", 9),
            mk_edge("h1d", "h3c", 540_000.0, "USDT", 2),
            mk_edge("h1d", "h3d", 385_000.0, "USDC", 2),
            mk_edge("h2a", "h3a", 684_000.0, "ETH", 14),
            mk_edge("h2a", "h3b", 912_000.0, "ETH", 9),
        ];

        let summary = Self::compute_summary(&nodes, &edges);

        TraceGraphResponse {
            id: "demo-exploit".into(),
            title: "Supply-Chain Drain Forensic Graph (ETH + ERC-20 Demo · Drag nodes or paste any 0x address)".into(),
            root_address: "0x03367d2e4c9f0011223344556677889900004f7a".into(),
            chain: "Ethereum".into(),
            is_live: false,
            generated_at: now_ms(),
            total_traced_usd: 4_820_000.0,
            nodes,
            edges,
            summary,
        }
    }
}

struct RawFlow {
    to_addr: String,
    to_name: Option<String>,
    usd_val: f64,
    native_val: f64,
    asset: String,
    hash: Option<String>,
    ts: Option<i64>,
}

struct AggFlow {
    to_addr: String,
    to_name: Option<String>,
    usd_total: f64,
    native_total: f64,
    primary_asset: String,
    largest_single_usd: f64,
    tx_count: u32,
    latest_hash: Option<String>,
    latest_ts: Option<i64>,
}
