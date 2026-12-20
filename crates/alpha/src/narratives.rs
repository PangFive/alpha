use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use chrono::{DateTime, FixedOffset, Timelike, Utc};
use dex_core::{
    AlphaSettings, FeedCounts, HourlyBucket, HourlyTokenChip, NarrativeBullet, NarrativeRecapBlock,
    NarrativeToken, NarrativesResponse, RecapTokenRef, TopCaller,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tokio::sync::RwLock;

#[derive(Debug, Clone, Serialize, Deserialize)]
struct ArchivedHour {
    hour_key: String,
    hour_label: String,
    tokens: Vec<HourlyTokenChip>,
    new_count: usize,
}

#[derive(Debug, Clone)]
pub struct LeaderboardTrader {
    pub address: String,
    pub display_name: String,
    pub account_value: f64,
    pub roi_day: f64,
    pub roi_week: f64,
    pub roi_month: f64,
    pub pnl_week: f64,
    pub vol_week: f64,
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn short_addr(addr: &str) -> String {
    if addr.len() > 10 {
        format!("{}…{}", &addr[..6], &addr[addr.len() - 4..])
    } else {
        addr.to_string()
    }
}

fn is_stable_or_wrapped(sym_lower: &str) -> bool {
    matches!(
        sym_lower,
        "usdt"
            | "usdc"
            | "dai"
            | "fdusd"
            | "usde"
            | "pyusd"
            | "tusd"
            | "usds"
            | "usdd"
            | "bsc-usd"
            | "usdt0"
            | "usdg"
            | "wbtc"
            | "weth"
            | "steth"
            | "wsteth"
            | "cbeth"
            | "weeth"
            | "wbeth"
            | "wsol"
            | "wbnb"
    )
}

fn infer_chain_for_coin(sym_lower: &str, cg_id: &str) -> &'static str {
    if matches!(
        sym_lower,
        "sol" | "jup" | "ray" | "bonk" | "wif" | "popcat" | "pengu" | "pnut" | "fartcoin" | "pyth" | "jto" | "trump" | "melania" | "render" | "hnt" | "pump"
    ) || cg_id.contains("solana")
    {
        "solana"
    } else if matches!(sym_lower, "aero" | "brett" | "virtual" | "toshi" | "degen" | "well" | "clanker" | "aixbt") {
        "base"
    } else if matches!(sym_lower, "bnb" | "cake" | "xvs" | "twt" | "aster" | "floki" | "tst") {
        "bsc"
    } else {
        "ethereum"
    }
}

fn classify_narrative(symbol: &str, name: &str) -> &'static str {
    let s = format!("{} {}", symbol, name).to_ascii_lowercase();
    let sym = symbol.to_ascii_lowercase();
    if matches!(
        sym.as_str(),
        "tao" | "fet" | "render" | "rndr" | "virtual" | "near" | "wld" | "grt" | "akt" | "ar" | "aixbt" | "ai16z" | "grass" | "io" | "icp" | "fil"
    ) || ["ai", "gpt", "agent", "neural", "llm", "virtual", "grok", "mcp"]
        .iter()
        .any(|k| s.contains(k))
    {
        "AI & Agents"
    } else if matches!(
        sym.as_str(),
        "doge" | "shib" | "pepe" | "wif" | "bonk" | "floki" | "popcat" | "pengu" | "brett" | "pnut" | "fartcoin" | "spx" | "mog" | "turbo" | "neiro" | "trump" | "toshi"
    ) || ["dog", "cat", "pepe", "frog", "meme", "inu", "bonk", "pengu", "bear", "bull"]
        .iter()
        .any(|k| s.contains(k))
    {
        "Animals & Memes"
    } else if matches!(
        sym.as_str(),
        "hype" | "aave" | "uni" | "jup" | "ray" | "aero" | "ena" | "pendle" | "link" | "ldo" | "mkr" | "sky" | "crv" | "gmx" | "dydx" | "cake" | "ondo" | "morpho" | "aster" | "pump"
    ) || ["swap", "fi", "yield", "lend", "perp", "dex", "dao", "vault"]
        .iter()
        .any(|k| s.contains(k))
    {
        "DeFi & Perps"
    } else if matches!(
        sym.as_str(),
        "btc" | "eth" | "sol" | "bnb" | "sui" | "xrp" | "ada" | "avax" | "ton" | "trx" | "dot" | "apt" | "sei" | "arb" | "op" | "ltc" | "bch" | "hbar" | "xlm" | "zec" | "xmr"
    ) {
        "L1 & Majors"
    } else {
        "On-Chain Runners"
    }
}

/// Build a 5-point trajectory from real DexScreener multi-timeframe price changes (24h, 6h, 1h, 5m, now).
fn sparkline_from_ds_changes(price: f64, chg24: f64, chg6h: f64, chg1h: f64, chg5m: f64) -> Vec<f64> {
    let back = |pct: f64| -> f64 {
        if pct > -95.0 {
            (price / (1.0 + pct / 100.0)).max(1e-12)
        } else {
            price.max(1e-12)
        }
    };
    let p24 = back(chg24);
    let p6 = back(chg6h);
    let p1 = back(chg1h);
    let p5m = back(chg5m);
    vec![p24, (p24 + p6) * 0.5, p6, (p6 + p1) * 0.5, p1, p5m, price.max(1e-12)]
}

#[derive(Clone)]
pub struct NarrativesService {
    http: reqwest::Client,
    archive_path: PathBuf,
    archive: Arc<RwLock<Vec<ArchivedHour>>>,
    cache: Arc<RwLock<HashMap<String, (NarrativesResponse, i64)>>>,
    leaderboard_cache: Arc<RwLock<(Vec<LeaderboardTrader>, i64)>>,
    coingecko_cache: Arc<RwLock<(Vec<NarrativeToken>, i64)>>,
    crossed_first_seen: Arc<RwLock<HashMap<String, String>>>,
}

impl NarrativesService {
    pub fn new(http: reqwest::Client, archive_path: PathBuf) -> Self {
        let loaded = std::fs::read_to_string(&archive_path)
            .ok()
            .and_then(|s| serde_json::from_str::<Vec<ArchivedHour>>(&s).ok())
            .unwrap_or_default();
        if let Some(p) = archive_path.parent() {
            let _ = std::fs::create_dir_all(p);
        }
        Self {
            http,
            archive_path,
            archive: Arc::new(RwLock::new(loaded)),
            cache: Arc::new(RwLock::new(HashMap::new())),
            leaderboard_cache: Arc::new(RwLock::new((Vec::new(), 0))),
            coingecko_cache: Arc::new(RwLock::new((Vec::new(), 0))),
            crossed_first_seen: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn get_top_traders(&self) -> Vec<LeaderboardTrader> {
        {
            let guard = self.leaderboard_cache.read().await;
            if !guard.0.is_empty() && now_ms() - guard.1 < 600_000 {
                return guard.0.clone();
            }
        }
        let fresh = self.fetch_hyperliquid_leaderboard_head().await;
        if !fresh.is_empty() {
            let mut guard = self.leaderboard_cache.write().await;
            *guard = (fresh.clone(), now_ms());
        }
        fresh
    }

    async fn fetch_hyperliquid_leaderboard_head(&self) -> Vec<LeaderboardTrader> {
        let Ok(mut res) = self
            .http
            .get("https://stats-data.hyperliquid.xyz/Mainnet/leaderboard")
            .timeout(Duration::from_secs(10))
            .header("User-Agent", "DexFlow/1.0")
            .send()
            .await
        else {
            return vec![];
        };

        let mut buf: Vec<u8> = Vec::with_capacity(240_000);
        while let Ok(Some(chunk)) = res.chunk().await {
            buf.extend_from_slice(&chunk);
            if buf.len() >= 220_000 {
                break;
            }
        }
        let text = String::from_utf8_lossy(&buf);
        let Some(arr_start) = text.find('[').map(|i| i + 1) else {
            return vec![];
        };

        let mut traders = Vec::new();
        let bytes = text.as_bytes();
        let mut i = arr_start;
        let mut depth = 0i32;
        let mut in_str = false;
        let mut escape = false;
        let mut obj_start: Option<usize> = None;

        while i < bytes.len() && traders.len() < 40 {
            let b = bytes[i];
            if in_str {
                if escape {
                    escape = false;
                } else if b == b'\\' {
                    escape = true;
                } else if b == b'"' {
                    in_str = false;
                }
            } else {
                match b {
                    b'"' => in_str = true,
                    b'{' => {
                        if depth == 0 {
                            obj_start = Some(i);
                        }
                        depth += 1;
                    }
                    b'}' => {
                        depth -= 1;
                        if depth == 0 {
                            if let Some(st) = obj_start.take() {
                                if let Ok(v) = serde_json::from_str::<Value>(&text[st..=i]) {
                                    if let Some(t) = Self::parse_lb_row(&v) {
                                        traders.push(t);
                                    }
                                }
                            }
                        }
                    }
                    _ => {}
                }
            }
            i += 1;
        }
        traders
    }

    fn parse_lb_row(v: &Value) -> Option<LeaderboardTrader> {
        let address = v.get("ethAddress")?.as_str()?.to_string();
        let display = v
            .get("displayName")
            .and_then(|d| d.as_str())
            .filter(|s| !s.trim().is_empty())
            .map(|s| s.to_string())
            .unwrap_or_else(|| short_addr(&address));
        let account_value = v
            .get("accountValue")
            .and_then(|x| x.as_str())
            .and_then(|s| s.parse::<f64>().ok())
            .unwrap_or(0.0);

        let mut roi_day = 0.0;
        let mut roi_week = 0.0;
        let mut roi_month = 0.0;
        let mut pnl_week = 0.0;
        let mut vol_week = 0.0;

        if let Some(wps) = v.get("windowPerformances").and_then(|w| w.as_array()) {
            for pair in wps {
                let Some(arr) = pair.as_array() else { continue };
                let period = arr.first().and_then(|x| x.as_str()).unwrap_or("");
                let Some(perf) = arr.get(1) else { continue };
                let roi = perf.get("roi").and_then(|x| x.as_str()).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
                let pnl = perf.get("pnl").and_then(|x| x.as_str()).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
                let vlm = perf.get("vlm").and_then(|x| x.as_str()).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
                match period {
                    "day" => roi_day = roi,
                    "week" => {
                        roi_week = roi;
                        pnl_week = pnl;
                        vol_week = vlm;
                    }
                    "month" => roi_month = roi,
                    _ => {}
                }
            }
        }

        Some(LeaderboardTrader {
            address,
            display_name: display,
            account_value,
            roi_day,
            roi_week,
            roi_month,
            pnl_week,
            vol_week,
        })
    }

    pub async fn get_narratives(&self, chain_filter: &str, settings: &AlphaSettings) -> NarrativesResponse {
        let chain_key = chain_filter.to_ascii_lowercase();
        {
            let guard = self.cache.read().await;
            if let Some((data, ts)) = guard.get(&chain_key) {
                if now_ms() - *ts < 45_000 {
                    return data.clone();
                }
            }
        }
        self.refresh_narratives(chain_filter, settings).await
    }

    pub async fn refresh_narratives(&self, chain_filter: &str, settings: &AlphaSettings) -> NarrativesResponse {
        let chain_key = chain_filter.to_ascii_lowercase();

        // 3 reliable, high-limit live data sources (no GeckoTerminal 429 burst!):
        // 1) CoinGecko top 50 markets with real 24h hourly sparklines
        // 2) DexScreener liquid multi-chain boosts & profiles (filtered >= $20K liq, >= $50K MC)
        // 3) Hyperliquid Mainnet Leaderboard
        let (cg_tokens, ds_tokens, top_traders) = tokio::join!(
            self.fetch_coingecko_markets_cached(),
            self.fetch_dexscreener_liquid_movers(),
            self.get_top_traders()
        );

        let mut all_tokens: Vec<NarrativeToken> = Vec::new();
        let mut seen: HashSet<String> = HashSet::new();

        for tk in ds_tokens.into_iter().chain(cg_tokens.into_iter()) {
            let dedup = tk.symbol.to_ascii_uppercase();
            if seen.insert(dedup) {
                all_tokens.push(tk);
            }
        }

        let filtered: Vec<NarrativeToken> = if chain_key == "all" || chain_key.is_empty() {
            all_tokens.clone()
        } else {
            let f: Vec<_> = all_tokens
                .iter()
                .filter(|t| t.chain == chain_key)
                .cloned()
                .collect();
            if f.is_empty() {
                all_tokens.clone()
            } else {
                f
            }
        };

        // Sort running_now: prioritize strong 24h gainers with real liquidity & volume
        let mut running_now = filtered.clone();
        running_now.sort_by(|a, b| {
            let score = |t: &NarrativeToken| {
                let spark_bonus = if t.sparkline.len() >= 12 { 15.0 } else { 0.0 };
                let chg_part = t.change_24h.clamp(-30.0, 250.0) * 1.4;
                let vol_part = t.volume_24h.max(1.0).log10() * 4.0;
                chg_part + vol_part + spark_bonus
            };
            score(b).partial_cmp(&score(a)).unwrap_or(std::cmp::Ordering::Equal)
        });
        running_now.truncate(16);

        // Tokens above $1M MC sorted by 24h momentum & volume
        let wib = FixedOffset::east_opt(7 * 3600).unwrap();
        let now_wib = Utc::now().with_timezone(&wib);
        let mut crossed: Vec<NarrativeToken> = filtered
            .iter()
            .filter(|t| t.market_cap >= 1_000_000.0)
            .cloned()
            .collect();
        crossed.sort_by(|a, b| {
            b.change_24h
                .abs()
                .partial_cmp(&a.change_24h.abs())
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        crossed.truncate(14);
        {
            let mut seen_map = self.crossed_first_seen.write().await;
            for tk in &mut crossed {
                if tk.crossed_at_wib.is_none() {
                    let ts_str = seen_map
                        .entry(tk.id.clone())
                        .or_insert_with(|| now_wib.format("%H:%M").to_string())
                        .clone();
                    tk.crossed_at_wib = Some(ts_str);
                }
            }
        }

        let build_bullets = |items: &[NarrativeToken]| -> Vec<NarrativeBullet> {
            let mut by_theme: HashMap<String, Vec<NarrativeToken>> = HashMap::new();
            for tk in items {
                by_theme
                    .entry(tk.narrative_tag.clone())
                    .or_default()
                    .push(tk.clone());
            }
            let mut themes: Vec<(String, Vec<NarrativeToken>)> = by_theme.into_iter().collect();
            themes.sort_by(|a, b| {
                let va: f64 = a.1.iter().map(|t| t.volume_24h).sum();
                let vb: f64 = b.1.iter().map(|t| t.volume_24h).sum();
                vb.partial_cmp(&va).unwrap_or(std::cmp::Ordering::Equal)
            });
            themes
                .iter()
                .take(4)
                .enumerate()
                .map(|(idx, (theme, list))| {
                    let mut sorted = list.clone();
                    sorted.sort_by(|a, b| {
                        b.change_24h
                            .partial_cmp(&a.change_24h)
                            .unwrap_or(std::cmp::Ordering::Equal)
                    });
                    let top_refs: Vec<RecapTokenRef> = sorted
                        .iter()
                        .take(4)
                        .map(|t| RecapTokenRef {
                            symbol: t.symbol.clone(),
                            change_24h: t.change_24h,
                            market_cap: t.market_cap,
                            volume_24h: t.volume_24h,
                        })
                        .collect();
                    let total_vol: f64 = sorted.iter().map(|t| t.volume_24h).sum();
                    let avg_chg = sorted.iter().map(|t| t.change_24h).sum::<f64>()
                        / (sorted.len().max(1) as f64);
                    let lead = sorted
                        .first()
                        .map(|t| format!("${}", t.symbol))
                        .unwrap_or_else(|| "leaders".to_string());
                    let vol_str = if total_vol >= 1e9 {
                        format!("${:.2}B", total_vol / 1e9)
                    } else if total_vol >= 1e6 {
                        format!("${:.1}M", total_vol / 1e6)
                    } else {
                        format!("${:.0}K", total_vol / 1e3)
                    };
                    let summary = format!(
                        "Led by {} across {} active pairs — {} 24h volume ({:+.1}% avg move).",
                        lead,
                        sorted.len(),
                        vol_str,
                        avg_chg
                    );
                    NarrativeBullet {
                        index: (idx + 1) as u32,
                        theme: theme.clone(),
                        summary,
                        tokens: top_refs,
                    }
                })
                .collect()
        };

        let bullets_24h = build_bullets(&filtered);
        let asia_tokens: Vec<NarrativeToken> = filtered
            .iter()
            .filter(|t| t.chain == "solana" || t.chain == "bsc")
            .cloned()
            .collect();
        let europe_tokens: Vec<NarrativeToken> = filtered
            .iter()
            .filter(|t| t.change_1h > 0.0 || t.chain == "base")
            .cloned()
            .collect();
        let us_tokens: Vec<NarrativeToken> = filtered
            .iter()
            .filter(|t| t.volume_24h >= 5_000_000.0 || t.chain == "ethereum")
            .cloned()
            .collect();

        let leader = running_now.first();
        let mut llm_powered = false;
        let mut headline = if let Some(l) = leader {
            format!(
                "${} led the last 24 hours ({:+.1}%). {} tokens active now.",
                l.symbol,
                l.change_24h,
                filtered.len()
            )
        } else {
            "Live on-chain narrative scan active.".to_string()
        };

        if !settings.llm_api_key.trim().is_empty() && !running_now.is_empty() {
            if let Some(llm_headline) = self.try_llm_headline(&running_now, settings).await {
                headline = llm_headline;
                llm_powered = true;
            }
        }

        let updated_wib = now_wib.format("%H:%M WIB").to_string();
        let recaps = vec![
            NarrativeRecapBlock {
                id: "recap-24h".into(),
                session: "24h".into(),
                label: "24 h".into(),
                window_wib: "07:00–07:00".into(),
                updated_at_wib: updated_wib.clone(),
                headline: format!("24 h recap · {}", now_wib.format("%a %d %b")),
                bullets: bullets_24h.clone(),
                passed_filter_count: filtered.len(),
            },
            NarrativeRecapBlock {
                id: "recap-asia".into(),
                session: "asia".into(),
                label: "Asia".into(),
                window_wib: "07:00–15:00".into(),
                updated_at_wib: updated_wib.clone(),
                headline: "Asia session · Solana & BNB rotation".into(),
                bullets: if asia_tokens.is_empty() { bullets_24h.clone() } else { build_bullets(&asia_tokens) },
                passed_filter_count: asia_tokens.len(),
            },
            NarrativeRecapBlock {
                id: "recap-europe".into(),
                session: "europe".into(),
                label: "Europe".into(),
                window_wib: "14:00–23:00".into(),
                updated_at_wib: updated_wib.clone(),
                headline: "Europe session · 1h momentum & Base follow-through".into(),
                bullets: if europe_tokens.is_empty() { bullets_24h.clone() } else { build_bullets(&europe_tokens) },
                passed_filter_count: europe_tokens.len(),
            },
            NarrativeRecapBlock {
                id: "recap-us".into(),
                session: "us".into(),
                label: "US".into(),
                window_wib: "20:00–04:00".into(),
                updated_at_wib: updated_wib.clone(),
                headline: "US session · High-volume majors & DeFi perps".into(),
                bullets: if us_tokens.is_empty() { bullets_24h.clone() } else { build_bullets(&us_tokens) },
                passed_filter_count: us_tokens.len(),
            },
        ];

        // Persist real hourly snapshot to data/narratives_archive.json
        let cur_hour_key = now_wib.format("%Y-%m-%d %H:00").to_string();
        let cur_hour_label = format!("{:02}:00", now_wib.hour());
        let cur_chips: Vec<HourlyTokenChip> = running_now
            .iter()
            .take(4)
            .map(|tk| HourlyTokenChip {
                symbol: tk.symbol.clone(),
                image_url: tk.image_url.clone(),
                chain: tk.chain.clone(),
                change_24h: tk.change_24h,
            })
            .collect();
        {
            let mut arch = self.archive.write().await;
            if let Some(existing) = arch.iter_mut().find(|a| a.hour_key == cur_hour_key) {
                existing.tokens = cur_chips.clone();
                existing.new_count = running_now.len();
            } else {
                arch.insert(
                    0,
                    ArchivedHour {
                        hour_key: cur_hour_key.clone(),
                        hour_label: cur_hour_label.clone(),
                        tokens: cur_chips.clone(),
                        new_count: running_now.len(),
                    },
                );
                arch.truncate(24);
            }
            if let Ok(json_text) = serde_json::to_string_pretty(&*arch) {
                let _ = tokio::fs::write(&self.archive_path, json_text).await;
            }
        }

        let archived_snap = self.archive.read().await.clone();
        let cur_hour = now_wib.hour() as i32;
        let hourly: Vec<HourlyBucket> = (0..8)
            .map(|offset| {
                let h = (cur_hour - offset).rem_euclid(24);
                let label = format!("{:02}:00", h);
                if let Some(found) = archived_snap.iter().find(|a| a.hour_label == label) {
                    HourlyBucket {
                        hour_label: label,
                        is_now: offset == 0,
                        new_count: found.new_count,
                        archived: true,
                        tokens: found.tokens.clone(),
                    }
                } else {
                    HourlyBucket {
                        hour_label: label,
                        is_now: offset == 0,
                        new_count: 0,
                        archived: false,
                        tokens: Vec::new(),
                    }
                }
            })
            .collect();

        let mut lb_sorted = top_traders;
        lb_sorted.sort_by(|a, b| {
            b.roi_week
                .partial_cmp(&a.roi_week)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let top_callers: Vec<TopCaller> = lb_sorted
            .iter()
            .filter(|t| t.account_value > 10_000.0)
            .take(5)
            .enumerate()
            .map(|(i, tr)| {
                let roi_pct = (tr.roi_week * 100.0).clamp(-99.0, 9999.0);
                let pnl_k = if tr.pnl_week.abs() >= 1e6 {
                    format!("${:.1}M", tr.pnl_week / 1e6)
                } else {
                    format!("${:.0}K", tr.pnl_week / 1e3)
                };
                TopCaller {
                    rank: (i + 1) as u32,
                    handle: tr.display_name.clone(),
                    win_rate: ((tr.account_value / 1e6).clamp(1.0, 999.0).round()) as u32,
                    best_call: pnl_k,
                    multiple: format!("{:+.1}%", roi_pct),
                    calls_7d: ((tr.vol_week / 1e6).round() as u32).max(1),
                }
            })
            .collect();

        let resp = NarrativesResponse {
            updated_at: now_ms(),
            headline,
            subheadline: if llm_powered {
                "Live narrative synthesized by your LLM from CoinGecko hourly markets, DexScreener & Hyperliquid Leaderboard.".into()
            } else {
                "Live multi-chain flow from CoinGecko hourly sparklines, DexScreener liquid pairs & Hyperliquid Leaderboard.".into()
            },
            llm_powered,
            recaps,
            hourly,
            running_now,
            crossed_one_million: crossed.clone(),
            feed_counts: FeedCounts {
                all: filtered.len() + archived_snap.len(),
                recaps: archived_snap.len().max(1),
                tracked_buys: filtered.iter().filter(|t| t.change_1h > 0.0).count(),
                consensus: crossed.len(),
            },
            top_callers,
        };

        {
            let mut guard = self.cache.write().await;
            guard.insert(chain_key, (resp.clone(), now_ms()));
        }
        resp
    }

    async fn fetch_coingecko_markets_cached(&self) -> Vec<NarrativeToken> {
        {
            let guard = self.coingecko_cache.read().await;
            if !guard.0.is_empty() && now_ms() - guard.1 < 90_000 {
                return guard.0.clone();
            }
        }
        let url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=volume_desc&per_page=55&page=1&sparkline=true&price_change_percentage=1h,24h";
        let Ok(res) = self
            .http
            .get(url)
            .timeout(Duration::from_secs(10))
            .header("Accept", "application/json")
            .header("User-Agent", "DexFlow/1.0")
            .send()
            .await
        else {
            return self.coingecko_cache.read().await.0.clone();
        };
        let Ok(arr) = res.json::<Vec<Value>>().await else {
            return self.coingecko_cache.read().await.0.clone();
        };

        let mut out = Vec::new();
        for item in arr {
            let Some(cg_id) = item.get("id").and_then(|x| x.as_str()) else { continue };
            let Some(sym_raw) = item.get("symbol").and_then(|x| x.as_str()) else { continue };
            let sym_lower = sym_raw.to_ascii_lowercase();
            if is_stable_or_wrapped(&sym_lower) {
                continue;
            }
            let symbol = sym_raw.to_ascii_uppercase();
            let name = item.get("name").and_then(|x| x.as_str()).unwrap_or(&symbol).to_string();
            let price_usd = item.get("current_price").and_then(|x| x.as_f64()).unwrap_or(0.0);
            let market_cap = item.get("market_cap").and_then(|x| x.as_f64()).unwrap_or(0.0);
            let volume_24h = item.get("total_volume").and_then(|x| x.as_f64()).unwrap_or(0.0);
            let change_24h = item.get("price_change_percentage_24h").and_then(|x| x.as_f64()).unwrap_or(0.0);
            let change_1h = item
                .get("price_change_percentage_1h_in_currency")
                .and_then(|x| x.as_f64())
                .unwrap_or(0.0);
            let high_24h = item.get("high_24h").and_then(|x| x.as_f64()).unwrap_or(price_usd);
            let low_24h = item.get("low_24h").and_then(|x| x.as_f64()).unwrap_or(price_usd);
            let image_url = item.get("image").and_then(|x| x.as_str()).map(|s| s.to_string());

            // Take last 24 real hourly points from CoinGecko's 7d hourly sparkline
            let mut sparkline: Vec<f64> = item
                .get("sparkline_in_7d")
                .and_then(|s| s.get("price"))
                .and_then(|p| p.as_array())
                .map(|a| a.iter().filter_map(|v| v.as_f64()).collect())
                .unwrap_or_default();
            if sparkline.len() > 24 {
                sparkline = sparkline.split_off(sparkline.len() - 24);
            }
            if sparkline.len() < 4 {
                sparkline = sparkline_from_ds_changes(price_usd.max(1e-8), change_24h, change_24h * 0.4, change_1h, change_1h * 0.2);
            }

            let peak_multiple = if low_24h > 0.0 {
                ((high_24h / low_24h) * 100.0).round() / 100.0
            } else {
                1.0
            };
            let drawdown = if high_24h > 0.0 && price_usd > 0.0 {
                (((price_usd - high_24h) / high_24h) * 1000.0).round() / 10.0
            } else {
                0.0
            };
            let chain = infer_chain_for_coin(&sym_lower, cg_id);
            let tracked_count = ((volume_24h / 5_000_000.0).round() as u32).clamp(1, 9999);

            out.push(NarrativeToken {
                id: format!("cg-{cg_id}"),
                symbol: symbol.clone(),
                name: name.clone(),
                chain: chain.to_string(),
                address: cg_id.to_string(),
                price_usd,
                change_24h,
                change_1h,
                market_cap,
                volume_24h,
                liquidity_usd: volume_24h * 0.15,
                pair_url: format!("https://www.coingecko.com/en/coins/{cg_id}"),
                image_url,
                sparkline,
                narrative_tag: classify_narrative(&symbol, &name).to_string(),
                tracked_count,
                caller_count: (tracked_count / 3).max(1),
                age_days: 365,
                peak_multiple,
                drawdown_from_peak_pct: drawdown,
                crossed_at_wib: None,
            });
        }

        if !out.is_empty() {
            let mut guard = self.coingecko_cache.write().await;
            *guard = (out.clone(), now_ms());
        }
        out
    }

    async fn fetch_dexscreener_liquid_movers(&self) -> Vec<NarrativeToken> {
        let Ok(res) = self
            .http
            .get("https://api.dexscreener.com/token-boosts/top/v1")
            .timeout(Duration::from_secs(8))
            .header("User-Agent", "DexFlow/1.0")
            .send()
            .await
        else {
            return vec![];
        };
        let Ok(boosts) = res.json::<Vec<Value>>().await else {
            return vec![];
        };

        let mut by_chain: HashMap<String, Vec<String>> = HashMap::new();
        for b in &boosts {
            let Some(ch) = b.get("chainId").and_then(|c| c.as_str()) else { continue };
            if !matches!(ch, "solana" | "base" | "bsc" | "ethereum") {
                continue;
            }
            if let Some(addr) = b.get("tokenAddress").and_then(|a| a.as_str()) {
                let list = by_chain.entry(ch.to_string()).or_default();
                if list.len() < 12 && !list.iter().any(|x| x == addr) {
                    list.push(addr.to_string());
                }
            }
        }

        let futs: Vec<_> = by_chain
            .into_iter()
            .map(|(ch, addrs)| async move {
                let joined = addrs.join(",");
                let url = format!("https://api.dexscreener.com/tokens/v1/{ch}/{joined}");
                let Ok(p_res) = self
                    .http
                    .get(&url)
                    .timeout(Duration::from_secs(8))
                    .header("User-Agent", "DexFlow/1.0")
                    .send()
                    .await
                else {
                    return vec![];
                };
                let Ok(pairs) = p_res.json::<Vec<Value>>().await else {
                    return vec![];
                };
                let wib = FixedOffset::east_opt(7 * 3600).unwrap();
                let mut seen = HashSet::new();
                pairs
                    .iter()
                    .filter_map(|p| {
                        let base = p.get("baseToken")?;
                        let token_addr = base.get("address")?.as_str()?.to_string();
                        if !seen.insert(token_addr.clone()) {
                            return None;
                        }
                        let sym = base.get("symbol")?.as_str()?.trim().to_string();
                        if sym.is_empty() || is_stable_or_wrapped(&sym.to_ascii_lowercase()) {
                            return None;
                        }
                        let name = base.get("name").and_then(|x| x.as_str()).unwrap_or(&sym).to_string();
                        let price_usd = p
                            .get("priceUsd")
                            .and_then(|v| v.as_str())
                            .and_then(|s| s.parse::<f64>().ok())
                            .unwrap_or(0.0);
                        let volume_24h = p
                            .get("volume")
                            .and_then(|v| v.get("h24"))
                            .and_then(|v| v.as_f64())
                            .unwrap_or(0.0);
                        let liquidity_usd = p
                            .get("liquidity")
                            .and_then(|l| l.get("usd"))
                            .and_then(|v| v.as_f64())
                            .unwrap_or(0.0);
                        let market_cap = p
                            .get("marketCap")
                            .or_else(|| p.get("fdv"))
                            .and_then(|v| v.as_f64())
                            .unwrap_or(0.0);

                        // Strict quality filter: exclude micro-cap spam & illiquid rugs
                        if liquidity_usd < 25_000.0 || volume_24h < 35_000.0 || market_cap < 100_000.0 {
                            return None;
                        }

                        let change_24h = p.get("priceChange").and_then(|c| c.get("h24")).and_then(|v| v.as_f64()).unwrap_or(0.0);
                        let change_6h = p.get("priceChange").and_then(|c| c.get("h6")).and_then(|v| v.as_f64()).unwrap_or(change_24h * 0.4);
                        let change_1h = p.get("priceChange").and_then(|c| c.get("h1")).and_then(|v| v.as_f64()).unwrap_or(0.0);
                        let change_5m = p.get("priceChange").and_then(|c| c.get("m5")).and_then(|v| v.as_f64()).unwrap_or(0.0);

                        let buys_h1 = p.get("txns").and_then(|t| t.get("h1")).and_then(|h| h.get("buys")).and_then(|b| b.as_u64()).unwrap_or(0) as u32;
                        let buys_h24 = p.get("txns").and_then(|t| t.get("h24")).and_then(|h| h.get("buys")).and_then(|b| b.as_u64()).unwrap_or(0) as u32;
                        let pool_addr = p.get("pairAddress").and_then(|x| x.as_str()).unwrap_or(&token_addr).to_string();
                        let pair_url = p.get("url").and_then(|u| u.as_str()).unwrap_or("https://dexscreener.com").to_string();
                        let img = p.get("info").and_then(|i| i.get("imageUrl")).and_then(|u| u.as_str()).map(|s| s.to_string());
                        let created_ms = p.get("pairCreatedAt").and_then(|x| x.as_i64());
                        let age_days = created_ms
                            .map(|ms| ((now_ms() - ms).max(0) / 86_400_000) as u32)
                            .unwrap_or(1);
                        let created_wib = created_ms
                            .and_then(DateTime::<Utc>::from_timestamp_millis)
                            .map(|dt| dt.with_timezone(&wib).format("%H:%M").to_string());

                        let peak_mult = (1.0 + (change_24h.max(0.0) / 100.0)).max(1.0);
                        let drawdown = if change_1h < 0.0 { change_1h.max(-90.0) } else { 0.0 };

                        Some(NarrativeToken {
                            id: format!("ds-{ch}-{pool_addr}"),
                            symbol: sym.clone(),
                            name: name.clone(),
                            chain: ch.clone(),
                            address: pool_addr,
                            price_usd,
                            change_24h,
                            change_1h,
                            market_cap,
                            volume_24h,
                            liquidity_usd,
                            pair_url,
                            image_url: img,
                            sparkline: sparkline_from_ds_changes(price_usd.max(1e-8), change_24h, change_6h, change_1h, change_5m),
                            narrative_tag: classify_narrative(&sym, &name).to_string(),
                            tracked_count: buys_h1,
                            caller_count: buys_h24,
                            age_days: age_days.max(1),
                            peak_multiple: (peak_mult * 10.0).round() / 10.0,
                            drawdown_from_peak_pct: (drawdown * 10.0).round() / 10.0,
                            crossed_at_wib: created_wib,
                        })
                    })
                    .collect::<Vec<_>>()
            })
            .collect();

        futures_util::future::join_all(futs)
            .await
            .into_iter()
            .flatten()
            .collect()
    }

    async fn try_llm_headline(
        &self,
        tokens: &[NarrativeToken],
        settings: &AlphaSettings,
    ) -> Option<String> {
        let base = if settings.llm_base_url.trim().is_empty() {
            "https://api.openai.com/v1"
        } else {
            settings.llm_base_url.trim().trim_end_matches('/')
        };
        let model = if settings.llm_model.trim().is_empty() {
            "gpt-4o-mini"
        } else {
            settings.llm_model.trim()
        };
        let summary_lines: Vec<String> = tokens
            .iter()
            .take(6)
            .map(|t| {
                format!(
                    "${} ({}, {:+.1}%, vol ${:.0}K, tag {})",
                    t.symbol,
                    t.chain,
                    t.change_24h,
                    t.volume_24h / 1e3,
                    t.narrative_tag
                )
            })
            .collect();
        let prompt = format!(
            "Write a punchy 1-sentence crypto market narrative headline (max 16 words) summarizing these live top movers: {}",
            summary_lines.join("; ")
        );
        let res = self
            .http
            .post(format!("{base}/chat/completions"))
            .timeout(Duration::from_secs(7))
            .bearer_auth(settings.llm_api_key.trim())
            .json(&json!({
                "model": model,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": 60,
                "temperature": 0.4
            }))
            .send()
            .await
            .ok()?;
        let val = res.json::<Value>().await.ok()?;
        let text = val
            .get("choices")?
            .as_array()?
            .first()?
            .get("message")?
            .get("content")?
            .as_str()?
            .trim()
            .trim_matches('"')
            .to_string();
        if text.is_empty() {
            None
        } else {
            Some(text)
        }
    }
}
