use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ExchangeId {
    Hyperliquid,
    Binance,
    Bybit,
    Okx,
    Dydx,
}

impl ExchangeId {
    pub fn as_str(&self) -> &'static str {
        match self {
            ExchangeId::Hyperliquid => "hyperliquid",
            ExchangeId::Binance => "binance",
            ExchangeId::Bybit => "bybit",
            ExchangeId::Okx => "okx",
            ExchangeId::Dydx => "dydx",
        }
    }

    pub fn from_str_lossy(s: &str) -> Self {
        match s.to_ascii_lowercase().as_str() {
            "binance" => ExchangeId::Binance,
            "bybit" => ExchangeId::Bybit,
            "okx" => ExchangeId::Okx,
            "dydx" => ExchangeId::Dydx,
            _ => ExchangeId::Hyperliquid,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketTicker {
    pub exchange: ExchangeId,
    pub symbol: String,
    pub display_pair: String,
    pub price: f64,
    pub change_24h: f64,
    pub volume_24h: f64,
    pub open_interest_usd: f64,
    pub funding_rate: f64,
    pub mark_price: f64,
    pub max_leverage: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CandlePoint {
    pub time: i64,
    pub open: f64,
    pub high: f64,
    pub low: f64,
    pub close: f64,
    pub volume: f64,
    pub buy_volume: f64,
    pub sell_volume: f64,
    pub cvd: f64,
    pub oi: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BookLevel {
    pub price: f64,
    pub size: f64,
    pub orders: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderBookSnapshot {
    pub bids: Vec<BookLevel>,
    pub asks: Vec<BookLevel>,
    pub mid: f64,
    pub spread_bps: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeatmapLevel {
    pub price: f64,
    pub size: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeatmapColumn {
    pub time: i64,
    pub bids: Vec<HeatmapLevel>,
    pub asks: Vec<HeatmapLevel>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TradeTick {
    pub id: String,
    pub time: i64,
    pub price: f64,
    pub size: f64,
    pub usd_value: f64,
    pub side: String,
    pub exchange: ExchangeId,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LiquidationCluster {
    pub price: f64,
    pub side: String,
    pub notional_usd: f64,
    pub leverage_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LiquidationSummary {
    pub sampled_traders: u32,
    pub coverage_pct: u32,
    pub longs_usd: f64,
    pub shorts_usd: f64,
    pub clusters: Vec<LiquidationCluster>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CrossExchangeRow {
    pub exchange: ExchangeId,
    pub price: f64,
    pub volume_24h: f64,
    pub open_interest_usd: f64,
    pub funding_rate: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TerminalSnapshot {
    pub exchange: ExchangeId,
    pub symbol: String,
    pub timeframe: String,
    pub ticker: MarketTicker,
    pub candles: Vec<CandlePoint>,
    pub order_book: OrderBookSnapshot,
    pub heatmap: Vec<HeatmapColumn>,
    pub heatmap_recorded_count: usize,
    pub trades: Vec<TradeTick>,
    pub liquidations: LiquidationSummary,
    pub cross_exchange: Vec<CrossExchangeRow>,
    pub feeds_online: u32,
    pub feeds_total: u32,
    pub server_time: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStatus {
    pub feeds_online: u32,
    pub feeds_total: u32,
    pub hl_connected: bool,
    pub binance_connected: bool,
    pub bybit_connected: bool,
    pub okx_connected: bool,
    pub dydx_connected: bool,
    pub markets_count: usize,
}

// ── Alpha: Narratives ────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NarrativeToken {
    pub id: String,
    pub symbol: String,
    pub name: String,
    pub chain: String,
    pub address: String,
    pub price_usd: f64,
    pub change_24h: f64,
    pub change_1h: f64,
    pub market_cap: f64,
    pub volume_24h: f64,
    pub liquidity_usd: f64,
    pub pair_url: String,
    pub image_url: Option<String>,
    pub sparkline: Vec<f64>,
    pub narrative_tag: String,
    pub tracked_count: u32,
    pub caller_count: u32,
    pub age_days: u32,
    pub peak_multiple: f64,
    pub drawdown_from_peak_pct: f64,
    pub crossed_at_wib: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecapTokenRef {
    pub symbol: String,
    pub change_24h: f64,
    pub market_cap: f64,
    pub volume_24h: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NarrativeBullet {
    pub index: u32,
    pub theme: String,
    pub summary: String,
    pub tokens: Vec<RecapTokenRef>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NarrativeRecapBlock {
    pub id: String,
    pub session: String,
    pub label: String,
    pub window_wib: String,
    pub updated_at_wib: String,
    pub headline: String,
    pub bullets: Vec<NarrativeBullet>,
    pub passed_filter_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HourlyTokenChip {
    pub symbol: String,
    pub image_url: Option<String>,
    pub chain: String,
    pub change_24h: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HourlyBucket {
    pub hour_label: String,
    pub is_now: bool,
    pub new_count: usize,
    pub archived: bool,
    pub tokens: Vec<HourlyTokenChip>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FeedCounts {
    pub all: usize,
    pub recaps: usize,
    pub tracked_buys: usize,
    pub consensus: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopCaller {
    pub rank: u32,
    pub handle: String,
    pub win_rate: u32,
    pub best_call: String,
    pub multiple: String,
    pub calls_7d: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NarrativesResponse {
    pub updated_at: i64,
    pub headline: String,
    pub subheadline: String,
    pub llm_powered: bool,
    pub recaps: Vec<NarrativeRecapBlock>,
    pub hourly: Vec<HourlyBucket>,
    pub running_now: Vec<NarrativeToken>,
    pub crossed_one_million: Vec<NarrativeToken>,
    pub feed_counts: FeedCounts,
    pub top_callers: Vec<TopCaller>,
}

// ── Alpha: Ping, Watch & Sources ─────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WatchedWallet {
    pub id: String,
    pub address: String,
    pub label: String,
    pub chain: String,
    pub category: String,
    pub added_at: i64,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PingEvent {
    pub id: String,
    pub timestamp: i64,
    pub kind: String,
    pub chain: String,
    pub title: String,
    pub subtitle: String,
    pub token_symbol: String,
    pub token_address: Option<String>,
    pub usd_value: f64,
    pub market_cap: Option<f64>,
    pub side: String,
    pub wallet_count: usize,
    pub wallets: Vec<String>,
    pub tx_hash: Option<String>,
    pub read: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PingFeedResponse {
    pub unread_count: usize,
    pub total_count: usize,
    pub events: Vec<PingEvent>,
    pub wallets: Vec<WatchedWallet>,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SignalSource {
    pub id: String,
    pub name: String,
    pub kind: String, // "x_account" | "telegram" | "smart_list" | "rss"
    pub handle_or_url: String,
    pub enabled: bool,
    pub weight: u32,
    pub notes: Option<String>,
    pub added_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AlphaSettings {
    pub helius_api_key: String,
    pub llm_api_key: String,
    pub llm_base_url: String,
    pub llm_model: String,
    pub ping_min_usd: f64,
    pub sound_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourcesResponse {
    pub sources: Vec<SignalSource>,
    pub settings: AlphaSettings,
}

// ── Alpha: Market (Trench Index & Mindshare) ─────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryComparison {
    pub avg_90d: u32,
    pub delta_90d: i32,
    pub avg_1y: u32,
    pub delta_1y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IndexDriver {
    pub id: String,
    pub label: String,
    pub weight_pct: u32,
    pub score: u32,
    pub raw_display: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyScorePoint {
    pub date: String,
    pub score: u32,
    pub zone: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PeakPoint {
    pub score: u32,
    pub date: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketKpis {
    pub dex_volume_24h: f64,
    pub dex_volume_change_24h: f64,
    pub launchpad_volume_24h: f64,
    pub bot_fees_24h: f64,
    pub new_launches_24h: u64,
    pub chains_tracked: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChainVolumeRow {
    pub chain: String,
    pub volume_24h: f64,
    pub share_pct: f64,
    pub change_24h: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MindshareRow {
    pub sector: String,
    pub share_pct: f64,
    pub change_24h_pct: f64,
    pub volume_24h: f64,
    pub top_tokens: Vec<String>,
    pub sentiment: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketIndexResponse {
    pub score: u32,
    pub zone: String,
    pub delta_vs_yesterday: i32,
    pub updated_at: i64,
    pub history_comparison: HistoryComparison,
    pub drivers: Vec<IndexDriver>,
    pub last_30_days: Vec<DailyScorePoint>,
    pub calendar_12_months: Vec<DailyScorePoint>,
    pub peak_12m: PeakPoint,
    pub kpis: MarketKpis,
    pub chains_breakdown: Vec<ChainVolumeRow>,
    pub mindshare: Vec<MindshareRow>,
}

// ── Alpha: Tracer (On-Chain Fund Flow Graph) ─────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TraceNode {
    pub id: String,
    pub address: String,
    pub short_address: String,
    pub label: String,
    pub category: String,
    pub chain: String,
    pub hop: u32,
    pub balance_native: f64,
    pub balance_usd: f64,
    pub total_received_usd: f64,
    pub total_sent_usd: f64,
    pub tx_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TraceEdge {
    pub id: String,
    pub source: String,
    pub target: String,
    pub amount_usd: f64,
    pub amount_native: f64,
    pub asset_symbol: String,
    pub tx_count: u32,
    pub latest_tx_hash: Option<String>,
    pub latest_timestamp: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TraceDestination {
    pub label: String,
    pub category: String,
    pub address: String,
    pub amount_usd: f64,
    pub pct: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TraceSummary {
    pub to_mixers_usd: f64,
    pub to_exchanges_usd: f64,
    pub to_bridges_usd: f64,
    pub still_held_usd: f64,
    pub destinations: Vec<TraceDestination>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TraceGraphResponse {
    pub id: String,
    pub title: String,
    pub root_address: String,
    pub chain: String,
    pub is_live: bool,
    pub generated_at: i64,
    pub total_traced_usd: f64,
    pub nodes: Vec<TraceNode>,
    pub edges: Vec<TraceEdge>,
    pub summary: TraceSummary,
}
