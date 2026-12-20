use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use chrono::DateTime;
use dex_core::{AlphaSettings, PingEvent, PingFeedResponse, SignalSource, WatchedWallet};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tokio::sync::RwLock;

use crate::entity_labels::EntityLabelEngine;

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn blockscout_for_chain(chain: &str) -> Option<(&'static str, &'static str)> {
    match chain.to_ascii_lowercase().as_str() {
        "ethereum" | "eth" => Some(("https://eth.blockscout.com", "Ethereum")),
        "arbitrum" | "arb" => Some(("https://arbitrum.blockscout.com", "Arbitrum")),
        "base" => Some(("https://base.blockscout.com", "Base")),
        "optimism" | "op" => Some(("https://optimism.blockscout.com", "Optimism")),
        _ => None,
    }
}

fn extract_xml_tag(block: &str, tag: &str) -> Option<String> {
    let open = format!("<{tag}");
    let start_idx = block.find(&open)?;
    let after_open = &block[start_idx + open.len()..];
    let gt = after_open.find('>')?;
    let rest = &after_open[gt + 1..];
    let close = format!("</{tag}>");
    let end_idx = rest.find(&close)?;
    let raw = rest[..end_idx].trim();
    let cleaned = raw
        .strip_prefix("<![CDATA[")
        .and_then(|s| s.strip_suffix("]]>"))
        .unwrap_or(raw)
        .replace("&amp;", "&")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .trim()
        .to_string();
    if cleaned.is_empty() {
        None
    } else {
        Some(cleaned)
    }
}

fn detect_symbol_in_title(title: &str) -> String {
    const TICKERS: &[(&str, &str)] = &[
        ("bitcoin", "BTC"),
        ("btc", "BTC"),
        ("ethereum", "ETH"),
        ("ether", "ETH"),
        ("eth", "ETH"),
        ("solana", "SOL"),
        ("sol", "SOL"),
        ("hyperliquid", "HYPE"),
        ("hype", "HYPE"),
        ("xrp", "XRP"),
        ("bnb", "BNB"),
        ("doge", "DOGE"),
        ("sui", "SUI"),
        ("arbitrum", "ARB"),
        ("base", "BASE"),
        ("usdt", "USDT"),
        ("usdc", "USDC"),
    ];
    let lower = title.to_ascii_lowercase();
    for &(k, sym) in TICKERS {
        if lower.contains(k) {
            return sym.to_string();
        }
    }
    "NEWS".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct PersistedStore {
    wallets: Vec<WatchedWallet>,
    read_ids: Vec<String>,
}

fn default_wallets() -> Vec<WatchedWallet> {
    let ts = now_ms();
    vec![
        WatchedWallet {
            id: "w-hl-1".into(),
            address: "0xdfc24b077bc1425ad1dea75bcb6f8158e10df303".into(),
            label: "Hyperliquid HLP Vault".into(),
            chain: "hyperliquid".into(),
            category: "whale_perp".into(),
            added_at: ts,
            notes: Some("Market-making liquidity vault".into()),
        },
        WatchedWallet {
            id: "w-hl-2".into(),
            address: "0x010461c14e146ac35fe42271bdc1134ee31c703a".into(),
            label: "HL Top Trader #1".into(),
            chain: "hyperliquid".into(),
            category: "tracked".into(),
            added_at: ts,
            notes: Some("High-velocity perp directional whale".into()),
        },
        WatchedWallet {
            id: "w-hl-3".into(),
            address: "0x20c2d95a3dfdca9e9ad12794d5fa6fad99da44f5".into(),
            label: "HL Whale Desk #2".into(),
            chain: "hyperliquid".into(),
            category: "tracked".into(),
            added_at: ts,
            notes: Some("Active BTC/ETH/SOL swing account".into()),
        },
        WatchedWallet {
            id: "w-eth-1".into(),
            address: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045".into(),
            label: "vitalik.eth".into(),
            chain: "ethereum".into(),
            category: "tracked".into(),
            added_at: ts,
            notes: Some("Ethereum founder public address".into()),
        },
        WatchedWallet {
            id: "w-eth-2".into(),
            address: "0x28C6c06298d514Db089934071355E5743bf21d60".into(),
            label: "Binance Hot 14".into(),
            chain: "ethereum".into(),
            category: "tracked".into(),
            added_at: ts,
            notes: Some("Exchange inflow/outflow monitor".into()),
        },
        WatchedWallet {
            id: "w-btc-1".into(),
            address: "bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h".into(),
            label: "Binance BTC Hot".into(),
            chain: "bitcoin".into(),
            category: "tracked".into(),
            added_at: ts,
            notes: Some("Live Bitcoin UTXO flow monitor".into()),
        },
    ]
}

#[derive(Clone)]
pub struct WatchPingService {
    http: reqwest::Client,
    labels: Arc<EntityLabelEngine>,
    store_path: PathBuf,
    wallets: Arc<RwLock<Vec<WatchedWallet>>>,
    read_ids: Arc<RwLock<HashSet<String>>>,
    cached_events: Arc<RwLock<(Vec<PingEvent>, i64)>>,
    seen_event_ids: Arc<RwLock<HashSet<String>>>,
}

impl WatchPingService {
    pub fn new(http: reqwest::Client, labels: Arc<EntityLabelEngine>, store_path: PathBuf) -> Self {
        let loaded = std::fs::read_to_string(&store_path)
            .ok()
            .and_then(|s| serde_json::from_str::<PersistedStore>(&s).ok());
        let (wallets, read_set) = match loaded {
            Some(st) if !st.wallets.is_empty() => (st.wallets, st.read_ids.into_iter().collect()),
            _ => (default_wallets(), HashSet::new()),
        };

        let svc = Self {
            http,
            labels,
            store_path,
            wallets: Arc::new(RwLock::new(wallets)),
            read_ids: Arc::new(RwLock::new(read_set)),
            cached_events: Arc::new(RwLock::new((Vec::new(), 0))),
            seen_event_ids: Arc::new(RwLock::new(HashSet::new())),
        };
        svc.save_sync_best_effort();
        svc
    }

    fn save_sync_best_effort(&self) {
        if let Some(parent) = self.store_path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
    }

    async fn persist(&self) {
        let wallets = self.wallets.read().await.clone();
        let read_ids: Vec<String> = self.read_ids.read().await.iter().cloned().collect();
        let store = PersistedStore { wallets, read_ids };
        if let Some(parent) = self.store_path.parent() {
            let _ = tokio::fs::create_dir_all(parent).await;
        }
        if let Ok(json_str) = serde_json::to_string_pretty(&store) {
            let _ = tokio::fs::write(&self.store_path, json_str).await;
        }
    }

    pub async fn list_wallets(&self) -> Vec<WatchedWallet> {
        self.wallets.read().await.clone()
    }

    pub async fn add_wallet(
        &self,
        address: String,
        label: String,
        chain: String,
        category: String,
        notes: Option<String>,
    ) -> WatchedWallet {
        let resolved_label = if label.trim().is_empty() {
            self.labels
                .resolve_address(&address, &chain)
                .await
                .map(|e| e.name)
                .unwrap_or_else(|| format!("{}…", &address.chars().take(8).collect::<String>()))
        } else {
            label.trim().to_string()
        };
        let wallet = WatchedWallet {
            id: format!("w-{}", now_ms()),
            address: address.trim().to_string(),
            label: resolved_label,
            chain: chain.to_ascii_lowercase(),
            category: category.to_ascii_lowercase(),
            added_at: now_ms(),
            notes,
        };
        {
            let mut w = self.wallets.write().await;
            w.insert(0, wallet.clone());
        }
        {
            let mut c = self.cached_events.write().await;
            c.1 = 0;
        }
        self.persist().await;
        wallet
    }

    pub async fn remove_wallet(&self, id: &str) -> bool {
        let removed = {
            let mut w = self.wallets.write().await;
            let before = w.len();
            w.retain(|item| item.id != id);
            w.len() < before
        };
        if removed {
            let mut c = self.cached_events.write().await;
            c.1 = 0;
            self.persist().await;
        }
        removed
    }

    pub async fn mark_all_read(&self) {
        let ids: Vec<String> = {
            let c = self.cached_events.read().await;
            c.0.iter().map(|e| e.id.clone()).collect()
        };
        {
            let mut r = self.read_ids.write().await;
            for id in ids {
                r.insert(id);
            }
        }
        self.persist().await;
    }

    pub async fn mark_read(&self, id: &str) {
        {
            let mut r = self.read_ids.write().await;
            r.insert(id.to_string());
        }
        self.persist().await;
    }

    pub async fn get_feed(&self, sources: &[SignalSource], settings: &AlphaSettings) -> PingFeedResponse {
        let needs_refresh = {
            let c = self.cached_events.read().await;
            c.0.is_empty() || now_ms() - c.1 > 20_000
        };
        if needs_refresh {
            return self.refresh_feed(sources, settings).await.0;
        }
        self.build_response().await
    }

    async fn build_response(&self) -> PingFeedResponse {
        let wallets = self.wallets.read().await.clone();
        let mut events = self.cached_events.read().await.0.clone();
        let read_set = self.read_ids.read().await;
        for ev in &mut events {
            ev.read = read_set.contains(&ev.id);
        }
        let unread_count = events.iter().filter(|e| !e.read).count();
        PingFeedResponse {
            unread_count,
            total_count: events.len(),
            events,
            wallets,
            updated_at: now_ms(),
        }
    }

    /// Refresh all real live sources and return (full feed, newly discovered events for SSE push).
    pub async fn refresh_feed(
        &self,
        sources: &[SignalSource],
        settings: &AlphaSettings,
    ) -> (PingFeedResponse, Vec<PingEvent>) {
        let wallets = self.wallets.read().await.clone();
        let fresh = self.collect_live_events(&wallets, sources, settings).await;

        let mut new_events = Vec::new();
        {
            let mut seen = self.seen_event_ids.write().await;
            let first_boot = seen.is_empty();
            for ev in &fresh {
                if seen.insert(ev.id.clone()) && !first_boot {
                    new_events.push(ev.clone());
                }
            }
            if seen.len() > 2000 {
                seen.clear();
                for ev in &fresh {
                    seen.insert(ev.id.clone());
                }
            }
        }
        {
            let mut c = self.cached_events.write().await;
            c.0 = fresh;
            c.1 = now_ms();
        }

        (self.build_response().await, new_events)
    }

    async fn collect_live_events(
        &self,
        wallets: &[WatchedWallet],
        sources: &[SignalSource],
        settings: &AlphaSettings,
    ) -> Vec<PingEvent> {
        let min_usd = settings.ping_min_usd.max(0.0);

        let (hl_events, evm_events, btc_events, surge_events, rss_events) = tokio::join!(
            self.poll_hyperliquid_wallets(wallets, min_usd),
            self.poll_evm_wallets(wallets, min_usd),
            self.poll_btc_wallets(wallets, min_usd),
            self.poll_onchain_surges(),
            self.poll_rss_sources(sources)
        );

        let mut raw_events: Vec<PingEvent> = Vec::new();
        raw_events.extend(hl_events);
        raw_events.extend(evm_events);
        raw_events.extend(btc_events);
        raw_events.extend(surge_events);
        raw_events.extend(rss_events);

        // Real cross-wallet consensus among user's own watched wallets (actual summed USD & real timestamp)
        let mut by_token: HashMap<String, (Vec<String>, f64, i64, String)> = HashMap::new();
        for ev in &raw_events {
            if ev.kind != "consensus" && ev.kind != "x" && (ev.side == "buy" || ev.side == "long") {
                let entry = by_token
                    .entry(ev.token_symbol.clone())
                    .or_insert_with(|| (Vec::new(), 0.0, 0, ev.chain.clone()));
                for w in &ev.wallets {
                    if !entry.0.contains(w) {
                        entry.0.push(w.clone());
                    }
                }
                entry.1 += ev.usd_value;
                if ev.timestamp > entry.2 {
                    entry.2 = ev.timestamp;
                }
            }
        }
        for (sym, (w_list, sum_usd, latest_ts, ch)) in by_token {
            if w_list.len() >= 2 {
                raw_events.push(PingEvent {
                    id: format!("consensus-watched-{}-{}", sym, w_list.len()),
                    timestamp: if latest_ts > 0 { latest_ts } else { now_ms() },
                    kind: "consensus".into(),
                    chain: ch,
                    title: format!(
                        "{} watched wallets aligned bullish on ${} ({})",
                        w_list.len(),
                        sym,
                        w_list.join(", ")
                    ),
                    subtitle: "Watched Wallet Consensus".into(),
                    token_symbol: sym,
                    token_address: None,
                    usd_value: sum_usd,
                    market_cap: None,
                    side: "buy".into(),
                    wallet_count: w_list.len(),
                    wallets: w_list,
                    tx_hash: None,
                    read: false,
                });
            }
        }

        raw_events.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
        raw_events.truncate(80);
        raw_events
    }

    async fn poll_hyperliquid_wallets(&self, wallets: &[WatchedWallet], min_usd: f64) -> Vec<PingEvent> {
        let futs: Vec<_> = wallets
            .iter()
            .filter(|w| w.chain == "hyperliquid")
            .take(8)
            .map(|w| async move {
                let mut out = Vec::new();
                let Ok(resp) = self
                    .http
                    .post("https://api.hyperliquid.xyz/info")
                    .timeout(Duration::from_secs(7))
                    .json(&json!({"type": "userFills", "user": w.address}))
                    .send()
                    .await
                else {
                    return out;
                };
                let Ok(fills) = resp.json::<Vec<Value>>().await else {
                    return out;
                };
                for f in fills.iter().take(6) {
                    let coin = f
                        .get("coin")
                        .and_then(|v| v.as_str())
                        .unwrap_or("PERP")
                        .to_ascii_uppercase();
                    let px = f
                        .get("px")
                        .and_then(|v| v.as_str())
                        .and_then(|s| s.parse::<f64>().ok())
                        .unwrap_or(0.0);
                    let sz = f
                        .get("sz")
                        .and_then(|v| v.as_str())
                        .and_then(|s| s.parse::<f64>().ok())
                        .unwrap_or(0.0);
                    let usd = px * sz;
                    if usd < min_usd.max(50.0) {
                        continue;
                    }
                    let is_buy = f.get("side").and_then(|v| v.as_str()) == Some("B");
                    let dir = f
                        .get("dir")
                        .and_then(|v| v.as_str())
                        .unwrap_or(if is_buy { "Open Long" } else { "Open Short" });
                    let ts = f.get("time").and_then(|v| v.as_i64()).unwrap_or_else(now_ms);
                    let tid = f
                        .get("tid")
                        .map(|x| x.to_string())
                        .unwrap_or_else(|| ts.to_string());
                    let side = if is_buy { "long" } else { "short" };
                    let kind = if w.category == "my_wallet" {
                        "my_wallet"
                    } else {
                        "whale_perp"
                    };

                    out.push(PingEvent {
                        id: format!("hl-{}-{}", w.id, tid),
                        timestamp: ts,
                        kind: kind.into(),
                        chain: "hyperliquid".into(),
                        title: format!("{} {} ${:.0} of ${} @ ${:.2}", w.label, dir, usd, coin, px),
                        subtitle: format!("Hyperliquid Perp · {}", w.category.replace('_', " ")),
                        token_symbol: coin,
                        token_address: None,
                        usd_value: usd,
                        market_cap: None,
                        side: side.into(),
                        wallet_count: 1,
                        wallets: vec![w.label.clone()],
                        tx_hash: f.get("hash").and_then(|h| h.as_str()).map(|s| s.to_string()),
                        read: false,
                    });
                }
                out
            })
            .collect();
        futures_util::future::join_all(futs)
            .await
            .into_iter()
            .flatten()
            .collect()
    }

    async fn poll_evm_wallets(&self, wallets: &[WatchedWallet], min_usd: f64) -> Vec<PingEvent> {
        let futs: Vec<_> = wallets
            .iter()
            .filter_map(|w| blockscout_for_chain(&w.chain).map(|(base, cname)| (w, base, cname)))
            .take(8)
            .map(|(w, base_url, chain_name)| async move {
                let mut out = Vec::new();
                let url = format!("{base_url}/api/v2/addresses/{}/token-transfers?type=ERC-20", w.address);
                let Ok(resp) = self
                    .http
                    .get(&url)
                    .timeout(Duration::from_secs(7))
                    .header("User-Agent", "DexFlow/1.0")
                    .send()
                    .await
                else {
                    return out;
                };
                let Ok(val) = resp.json::<Value>().await else {
                    return out;
                };
                let Some(items) = val.get("items").and_then(|i| i.as_array()) else {
                    return out;
                };
                for item in items.iter().take(5) {
                    let sym = item
                        .get("token")
                        .and_then(|t| t.get("symbol"))
                        .and_then(|s| s.as_str())
                        .unwrap_or("ERC20")
                        .trim()
                        .to_string();
                    // Skip phishing / airdrop spam tokens with URLs or overly long symbols
                    if sym.is_empty() || sym.len() > 14 || sym.contains(' ') || sym.contains('.') || sym.contains('/') {
                        continue;
                    }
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
                    let ex_rate = item
                        .get("token")
                        .and_then(|t| t.get("exchange_rate"))
                        .and_then(|r| r.as_str())
                        .and_then(|s| s.parse::<f64>().ok())
                        .unwrap_or(0.0);
                    let usd = amount * ex_rate;
                    // Skip unpriced zero-USD spam transfers and dust below threshold
                    if usd < min_usd.max(100.0) {
                        continue;
                    }
                    let to_addr = item
                        .get("to")
                        .and_then(|t| t.get("hash"))
                        .and_then(|h| h.as_str())
                        .unwrap_or("");
                    let is_incoming = to_addr.eq_ignore_ascii_case(&w.address);
                    let tx_hash = item
                        .get("transaction_hash")
                        .or_else(|| item.get("tx_hash"))
                        .and_then(|h| h.as_str())
                        .map(|s| s.to_string());
                    let log_idx = item
                        .get("log_index")
                        .and_then(|l| l.as_u64().or_else(|| l.as_str().and_then(|s| s.parse().ok())))
                        .unwrap_or(0);
                    let ts = item
                        .get("timestamp")
                        .and_then(|t| t.as_str())
                        .and_then(|s| DateTime::parse_from_rfc3339(s).ok())
                        .map(|dt| dt.timestamp_millis())
                        .unwrap_or_else(now_ms);
                    let token_addr = item
                        .get("token")
                        .and_then(|t| t.get("address_hash").or_else(|| t.get("address")))
                        .and_then(|a| a.as_str())
                        .map(|s| s.to_string());
                    let kind = if w.category == "my_wallet" { "my_wallet" } else { "tracked" };
                    let action = if is_incoming { "received" } else { "sent" };
                    let usd_label = format!("${:.0}", usd);

                    out.push(PingEvent {
                        id: format!("evm-{}-{}-{}-{}", w.chain, w.id, tx_hash.as_deref().unwrap_or("tx"), log_idx),
                        timestamp: ts,
                        kind: kind.into(),
                        chain: w.chain.clone(),
                        title: format!("{} {} {} of ${}", w.label, action, usd_label, sym),
                        subtitle: format!("{chain_name} ERC-20 · {}", w.category.replace('_', " ")),
                        token_symbol: sym,
                        token_address: token_addr,
                        usd_value: usd,
                        market_cap: None,
                        side: if is_incoming { "buy" } else { "sell" }.into(),
                        wallet_count: 1,
                        wallets: vec![w.label.clone()],
                        tx_hash,
                        read: false,
                    });
                }
                out
            })
            .collect();
        futures_util::future::join_all(futs)
            .await
            .into_iter()
            .flatten()
            .collect()
    }

    async fn poll_btc_wallets(&self, wallets: &[WatchedWallet], min_usd: f64) -> Vec<PingEvent> {
        let btc_wallets: Vec<&WatchedWallet> = wallets
            .iter()
            .filter(|w| w.chain == "bitcoin" || w.chain == "btc")
            .take(4)
            .collect();
        if btc_wallets.is_empty() {
            return Vec::new();
        }
        let mut price_usd = 90_000.0;
        for purl in [
            "https://mempool.emzy.de/api/v1/prices",
            "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd",
        ] {
            if let Ok(resp) = self.http.get(purl).timeout(Duration::from_secs(4)).send().await {
                if let Ok(v) = resp.json::<Value>().await {
                    if let Some(p) = v
                        .get("USD")
                        .and_then(|x| x.as_f64())
                        .or_else(|| v.get("bitcoin").and_then(|b| b.get("usd")).and_then(|x| x.as_f64()))
                    {
                        if p > 1000.0 {
                            price_usd = p;
                            break;
                        }
                    }
                }
            }
        }

        let futs: Vec<_> = btc_wallets
            .into_iter()
            .map(|w| async move {
                let mut out = Vec::new();
                let mut txs: Vec<Value> = Vec::new();
                for base in [
                    "https://blockstream.info/api",
                    "https://mempool.emzy.de/api",
                    "https://btcscan.org/api",
                ] {
                    let url = format!("{base}/address/{}/txs", w.address);
                    if let Ok(resp) = self
                        .http
                        .get(&url)
                        .timeout(Duration::from_secs(6))
                        .header("User-Agent", "DexFlow/1.0")
                        .send()
                        .await
                    {
                        if resp.status().is_success() {
                            if let Ok(parsed) = resp.json::<Vec<Value>>().await {
                                txs = parsed;
                                break;
                            }
                        }
                    }
                }
                if txs.is_empty() {
                    return out;
                }
                for tx in txs.iter().take(4) {
                    let txid = tx.get("txid").and_then(|x| x.as_str()).unwrap_or("").to_string();
                    let ts = tx
                        .get("status")
                        .and_then(|s| s.get("block_time"))
                        .and_then(|t| t.as_i64())
                        .map(|s| s * 1000)
                        .unwrap_or_else(now_ms);
                    let mut in_sat: i64 = 0;
                    let mut out_sat: i64 = 0;
                    if let Some(vins) = tx.get("vin").and_then(|v| v.as_array()) {
                        for vi in vins {
                            if vi
                                .get("prevout")
                                .and_then(|p| p.get("scriptpubkey_address"))
                                .and_then(|a| a.as_str())
                                == Some(w.address.as_str())
                            {
                                out_sat += vi
                                    .get("prevout")
                                    .and_then(|p| p.get("value"))
                                    .and_then(|v| v.as_i64())
                                    .unwrap_or(0);
                            }
                        }
                    }
                    if let Some(vouts) = tx.get("vout").and_then(|v| v.as_array()) {
                        for vo in vouts {
                            if vo.get("scriptpubkey_address").and_then(|a| a.as_str())
                                == Some(w.address.as_str())
                            {
                                in_sat += vo.get("value").and_then(|v| v.as_i64()).unwrap_or(0);
                            }
                        }
                    }
                    let net_sat = in_sat - out_sat;
                    let btc = (net_sat.abs() as f64) / 1e8;
                    let usd = btc * price_usd;
                    if usd < min_usd.max(100.0) {
                        continue;
                    }
                    let is_in = net_sat >= 0;
                    let kind = if w.category == "my_wallet" { "my_wallet" } else { "tracked" };
                    out.push(PingEvent {
                        id: format!("btc-{}-{}", w.id, txid),
                        timestamp: ts,
                        kind: kind.into(),
                        chain: "bitcoin".into(),
                        title: format!(
                            "{} {} {:.3} BTC (${:.0})",
                            w.label,
                            if is_in { "received" } else { "sent" },
                            btc,
                            usd
                        ),
                        subtitle: "Bitcoin UTXO · mempool.space".into(),
                        token_symbol: "BTC".into(),
                        token_address: None,
                        usd_value: usd,
                        market_cap: None,
                        side: if is_in { "buy" } else { "sell" }.into(),
                        wallet_count: 1,
                        wallets: vec![w.label.clone()],
                        tx_hash: Some(txid),
                        read: false,
                    });
                }
                out
            })
            .collect();
        futures_util::future::join_all(futs)
            .await
            .into_iter()
            .flatten()
            .collect()
    }

    /// Real on-chain buyer surge pings from DexScreener high-liquidity pairs (zero 429 rate-limit).
    async fn poll_onchain_surges(&self) -> Vec<PingEvent> {
        let Ok(res) = self
            .http
            .get("https://api.dexscreener.com/token-boosts/top/v1")
            .timeout(Duration::from_secs(7))
            .header("User-Agent", "DexFlow/1.0")
            .send()
            .await
        else {
            return Vec::new();
        };
        let Ok(boosts) = res.json::<Vec<Value>>().await else {
            return Vec::new();
        };
        let mut by_chain: HashMap<String, Vec<String>> = HashMap::new();
        for b in &boosts {
            let Some(ch) = b.get("chainId").and_then(|c| c.as_str()) else { continue };
            if !matches!(ch, "solana" | "base" | "ethereum" | "bsc") {
                continue;
            }
            if let Some(addr) = b.get("tokenAddress").and_then(|a| a.as_str()) {
                let list = by_chain.entry(ch.to_string()).or_default();
                if list.len() < 8 && !list.iter().any(|x| x == addr) {
                    list.push(addr.to_string());
                }
            }
        }
        let futs: Vec<_> = by_chain
            .into_iter()
            .map(|(ch, addrs)| async move {
                let mut out = Vec::new();
                let url = format!("https://api.dexscreener.com/tokens/v1/{ch}/{}", addrs.join(","));
                let Ok(resp) = self
                    .http
                    .get(&url)
                    .timeout(Duration::from_secs(7))
                    .header("User-Agent", "DexFlow/1.0")
                    .send()
                    .await
                else {
                    return out;
                };
                let Ok(pairs) = resp.json::<Vec<Value>>().await else {
                    return out;
                };
                let now = now_ms();
                let mut seen_sym = HashSet::new();
                for p in pairs {
                    let Some(sym) = p.get("baseToken").and_then(|b| b.get("symbol")).and_then(|s| s.as_str()) else {
                        continue;
                    };
                    if !seen_sym.insert(sym.to_ascii_uppercase()) {
                        continue;
                    }
                    let liq = p.get("liquidity").and_then(|l| l.get("usd")).and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let vol_h1 = p.get("volume").and_then(|v| v.get("h1")).and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let buys_h1 = p.get("txns").and_then(|t| t.get("h1")).and_then(|h| h.get("buys")).and_then(|v| v.as_u64()).unwrap_or(0);
                    let chg_h1 = p.get("priceChange").and_then(|c| c.get("h1")).and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let mc = p.get("marketCap").or_else(|| p.get("fdv")).and_then(|v| v.as_f64()).unwrap_or(0.0);
                    if liq < 25_000.0 || vol_h1 < 15_000.0 || buys_h1 < 25 {
                        continue;
                    }
                    let pair_url = p.get("url").and_then(|u| u.as_str()).map(|s| s.to_string());
                    let pool_addr = p.get("pairAddress").and_then(|a| a.as_str()).map(|s| s.to_string());
                    out.push(PingEvent {
                        id: format!("surge-{ch}-{}", pool_addr.as_deref().unwrap_or(sym)),
                        timestamp: now,
                        kind: "consensus".into(),
                        chain: ch.clone(),
                        title: format!("{buys_h1} buys in 1h ({:+.1}%) on ${sym} ({ch})", chg_h1),
                        subtitle: "On-Chain Surge · DexScreener".into(),
                        token_symbol: sym.to_string(),
                        token_address: pool_addr,
                        usd_value: vol_h1,
                        market_cap: if mc > 0.0 { Some(mc) } else { None },
                        side: if chg_h1 >= 0.0 { "buy" } else { "sell" }.into(),
                        wallet_count: buys_h1 as usize,
                        wallets: vec![format!("{ch} DEX")],
                        tx_hash: pair_url,
                        read: false,
                    });
                    if out.len() >= 3 {
                        break;
                    }
                }
                out
            })
            .collect();
        futures_util::future::join_all(futs)
            .await
            .into_iter()
            .flatten()
            .collect()
    }

    /// Real RSS / News feed poller driven by user's enabled Sources.
    async fn poll_rss_sources(&self, sources: &[SignalSource]) -> Vec<PingEvent> {
        let rss_list: Vec<&SignalSource> = sources
            .iter()
            .filter(|s| s.enabled && (s.kind == "rss" || s.handle_or_url.contains("rss") || s.handle_or_url.ends_with(".xml")))
            .take(4)
            .collect();
        if rss_list.is_empty() {
            return Vec::new();
        }
        let futs: Vec<_> = rss_list
            .into_iter()
            .map(|src| async move {
                let mut out = Vec::new();
                let Ok(resp) = self
                    .http
                    .get(&src.handle_or_url)
                    .timeout(Duration::from_secs(7))
                    .header("User-Agent", "DexFlow/1.0")
                    .send()
                    .await
                else {
                    return out;
                };
                let Ok(xml) = resp.text().await else {
                    return out;
                };
                for (idx, chunk) in xml.split("<item>").skip(1).take(5).enumerate() {
                    let Some(title) = extract_xml_tag(chunk, "title") else { continue };
                    let link = extract_xml_tag(chunk, "link");
                    let ts = extract_xml_tag(chunk, "pubDate")
                        .and_then(|d| DateTime::parse_from_rfc2822(&d).ok())
                        .map(|dt| dt.timestamp_millis())
                        .unwrap_or_else(|| now_ms() - (idx as i64) * 60_000);
                    let sym = detect_symbol_in_title(&title);
                    out.push(PingEvent {
                        id: format!("rss-{}-{}", src.id, link.as_deref().unwrap_or(&title).len() + idx * 97),
                        timestamp: ts,
                        kind: "x".into(),
                        chain: "news".into(),
                        title,
                        subtitle: format!("{} · Live RSS", src.name),
                        token_symbol: sym,
                        token_address: None,
                        usd_value: 0.0,
                        market_cap: None,
                        side: "buy".into(),
                        wallet_count: 1,
                        wallets: vec![src.name.clone()],
                        tx_hash: link,
                        read: false,
                    });
                }
                out
            })
            .collect();
        futures_util::future::join_all(futs)
            .await
            .into_iter()
            .flatten()
            .collect()
    }
}
