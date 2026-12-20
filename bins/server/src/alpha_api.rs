use std::convert::Infallible;
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;

use axum::extract::{Path as AxumPath, Query, State};
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::routing::{delete, get, post, put};
use axum::{Json, Router};
use dex_alpha::entity_labels::EntityLabelEngine;
use dex_alpha::market::MarketIndexService;
use dex_alpha::narratives::NarrativesService;
use dex_alpha::sources::SourcesService;
use dex_alpha::tracer::TracerService;
use dex_alpha::watch_ping::WatchPingService;
use dex_core::AlphaSettings;
use futures_util::stream::Stream;
use serde::Deserialize;
use serde_json::{json, Value};
use tokio::sync::broadcast;

#[derive(Clone)]
pub struct AlphaState {
    pub narratives: NarrativesService,
    pub market: MarketIndexService,
    pub watch: WatchPingService,
    pub tracer: TracerService,
    pub sources: SourcesService,
    pub labels: Arc<EntityLabelEngine>,
    pub tx: broadcast::Sender<(String, String)>,
}

impl AlphaState {
    pub fn new(fallback_http: reqwest::Client, data_dir: &Path) -> Self {
        let http = dex_alpha::doh::AlphaDoh::build_http_client().unwrap_or(fallback_http);
        let labels = Arc::new(EntityLabelEngine::new(http.clone(), data_dir.to_path_buf()));
        let narratives = NarrativesService::new(http.clone(), data_dir.join("narratives_archive.json"));
        let market = MarketIndexService::new(http.clone());
        let watch = WatchPingService::new(http.clone(), Arc::clone(&labels), data_dir.join("watch_store.json"));
        let tracer = TracerService::new(http, Arc::clone(&labels));
        let sources = SourcesService::new(data_dir.join("sources_store.json"));
        let (tx, _) = broadcast::channel(64);
        let state = Self {
            narratives,
            market,
            watch,
            tracer,
            sources,
            labels,
            tx,
        };
        state.spawn_realtime_collectors();
        state
    }

    fn spawn_realtime_collectors(&self) {
        // 1. Live Ping & Wallet Streamer (every 15 seconds)
        let st_ping = self.clone();
        tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_secs(15));
            loop {
                interval.tick().await;
                let src = st_ping.sources.get_all().await;
                let (feed, new_events) = st_ping.watch.refresh_feed(&src.sources, &src.settings).await;
                if st_ping.tx.receiver_count() > 0 {
                    if !new_events.is_empty() {
                        if let Ok(payload) = serde_json::to_string(&new_events) {
                            let _ = st_ping.tx.send(("ping_new".to_string(), payload));
                        }
                    }
                    if let Ok(payload) = serde_json::to_string(&feed) {
                        let _ = st_ping.tx.send(("pings".to_string(), payload));
                    }
                }
            }
        });

        // 2. Live Narratives & OHLCV Streamer (every 45 seconds)
        let st_narr = self.clone();
        tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_secs(45));
            loop {
                interval.tick().await;
                let settings = st_narr.sources.get_settings().await;
                let resp = st_narr.narratives.refresh_narratives("all", &settings).await;
                if st_narr.tx.receiver_count() > 0 {
                    if let Ok(payload) = serde_json::to_string(&resp) {
                        let _ = st_narr.tx.send(("narratives".to_string(), payload));
                    }
                }
            }
        });

        // 3. Live Market Trench Index Streamer (every 60 seconds)
        let st_mkt = self.clone();
        tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_secs(60));
            loop {
                interval.tick().await;
                let resp = st_mkt.market.refresh_index().await;
                if st_mkt.tx.receiver_count() > 0 {
                    if let Ok(payload) = serde_json::to_string(&resp) {
                        let _ = st_mkt.tx.send(("market".to_string(), payload));
                    }
                }
            }
        });
    }
}

pub fn router(state: AlphaState) -> Router {
    Router::new()
        .route("/stream", get(alpha_sse_stream))
        .route("/leaderboard", get(get_leaderboard))
        .route("/narratives", get(get_narratives))
        .route("/market", get(get_market))
        .route("/pings", get(get_pings))
        .route("/pings/read-all", post(mark_all_pings_read))
        .route("/pings/{id}/read", post(mark_ping_read))
        .route("/wallets", get(list_wallets).post(add_wallet))
        .route("/wallets/{id}", delete(remove_wallet))
        .route("/trace", get(trace_address))
        .route("/trace/expand", get(expand_trace_node))
        .route("/labels", post(upsert_custom_label))
        .route("/labels/stats", get(label_stats))
        .route("/labels/search", get(search_labels))
        .route("/labels/sync", post(sync_labels))
        .route("/labels/lookup/{address}", get(lookup_label))
        .route("/sources", get(list_sources).post(add_source))
        .route("/sources/{id}/toggle", post(toggle_source))
        .route("/sources/{id}", delete(delete_source))
        .route("/settings", put(update_settings))
        .with_state(state)
}

async fn alpha_sse_stream(
    State(st): State<AlphaState>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let rx = st.tx.subscribe();
    let initial = futures_util::stream::once(async {
        Ok::<Event, Infallible>(Event::default().event("connected").data("{\"live\":true}"))
    });
    let live = futures_util::stream::unfold(rx, |mut rx| async move {
        loop {
            match rx.recv().await {
                Ok((ev_name, payload)) => {
                    let ev = Event::default().event(ev_name).data(payload);
                    return Some((Ok::<Event, Infallible>(ev), rx));
                }
                Err(broadcast::error::RecvError::Lagged(_)) => continue,
                Err(broadcast::error::RecvError::Closed) => return None,
            }
        }
    });
    let stream = futures_util::StreamExt::chain(initial, live);
    Sse::new(stream).keep_alive(KeepAlive::new().interval(Duration::from_secs(15)).text("ping"))
}

async fn get_leaderboard(State(st): State<AlphaState>) -> Json<Value> {
    let traders = st.narratives.get_top_traders().await;
    let items: Vec<Value> = traders
        .into_iter()
        .take(25)
        .map(|t| {
            json!({
                "address": t.address,
                "displayName": t.display_name,
                "accountValue": t.account_value,
                "roiDay": t.roi_day,
                "roiWeek": t.roi_week,
                "roiMonth": t.roi_month,
                "pnlWeek": t.pnl_week,
                "volWeek": t.vol_week,
            })
        })
        .collect();
    Json(json!({ "items": items }))
}

#[derive(Deserialize)]
struct NarrativesQuery {
    #[serde(default = "default_all")]
    chain: String,
}

fn default_all() -> String {
    "all".to_string()
}

async fn get_narratives(State(st): State<AlphaState>, Query(q): Query<NarrativesQuery>) -> Json<Value> {
    let settings = st.sources.get_settings().await;
    let resp = st.narratives.get_narratives(&q.chain, &settings).await;
    Json(serde_json::to_value(resp).unwrap_or_else(|_| json!({})))
}

async fn get_market(State(st): State<AlphaState>) -> Json<Value> {
    let resp = st.market.get_index().await;
    Json(serde_json::to_value(resp).unwrap_or_else(|_| json!({})))
}

async fn get_pings(State(st): State<AlphaState>) -> Json<Value> {
    let src = st.sources.get_all().await;
    let resp = st.watch.get_feed(&src.sources, &src.settings).await;
    Json(serde_json::to_value(resp).unwrap_or_else(|_| json!({})))
}

async fn mark_all_pings_read(State(st): State<AlphaState>) -> Json<Value> {
    st.watch.mark_all_read().await;
    let src = st.sources.get_all().await;
    let feed = st.watch.get_feed(&src.sources, &src.settings).await;
    if let Ok(payload) = serde_json::to_string(&feed) {
        let _ = st.tx.send(("pings".to_string(), payload));
    }
    Json(json!({ "ok": true }))
}

async fn mark_ping_read(State(st): State<AlphaState>, AxumPath(id): AxumPath<String>) -> Json<Value> {
    st.watch.mark_read(&id).await;
    let src = st.sources.get_all().await;
    let feed = st.watch.get_feed(&src.sources, &src.settings).await;
    if let Ok(payload) = serde_json::to_string(&feed) {
        let _ = st.tx.send(("pings".to_string(), payload));
    }
    Json(json!({ "ok": true }))
}

async fn list_wallets(State(st): State<AlphaState>) -> Json<Value> {
    let wallets = st.watch.list_wallets().await;
    Json(serde_json::to_value(wallets).unwrap_or_else(|_| json!([])))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AddWalletBody {
    address: String,
    #[serde(default)]
    label: String,
    #[serde(default = "default_eth")]
    chain: String,
    #[serde(default = "default_tracked")]
    category: String,
    notes: Option<String>,
}

fn default_eth() -> String {
    "ethereum".to_string()
}
fn default_tracked() -> String {
    "tracked".to_string()
}

async fn add_wallet(State(st): State<AlphaState>, Json(body): Json<AddWalletBody>) -> Json<Value> {
    let w = st
        .watch
        .add_wallet(body.address, body.label, body.chain, body.category, body.notes)
        .await;
    let st_bg = st.clone();
    tokio::spawn(async move {
        let src = st_bg.sources.get_all().await;
        let (feed, _) = st_bg.watch.refresh_feed(&src.sources, &src.settings).await;
        if let Ok(payload) = serde_json::to_string(&feed) {
            let _ = st_bg.tx.send(("pings".to_string(), payload));
        }
    });
    Json(serde_json::to_value(w).unwrap_or_else(|_| json!({})))
}

async fn remove_wallet(State(st): State<AlphaState>, AxumPath(id): AxumPath<String>) -> Json<Value> {
    let removed = st.watch.remove_wallet(&id).await;
    Json(json!({ "ok": removed }))
}

#[derive(Deserialize)]
struct TraceQuery {
    #[serde(default)]
    address: String,
    #[serde(default = "default_hops")]
    hops: u32,
    #[serde(default = "default_eth")]
    chain: String,
}

fn default_hops() -> u32 {
    2
}

async fn trace_address(State(st): State<AlphaState>, Query(q): Query<TraceQuery>) -> Json<Value> {
    let resp = st.tracer.trace_address(&q.address, q.hops, &q.chain).await;
    Json(serde_json::to_value(resp).unwrap_or_else(|_| json!({})))
}

#[derive(Deserialize)]
struct ExpandQuery {
    address: String,
    #[serde(default = "default_hop")]
    hop: u32,
    #[serde(default = "default_eth")]
    chain: String,
}

fn default_hop() -> u32 {
    1
}

async fn expand_trace_node(State(st): State<AlphaState>, Query(q): Query<ExpandQuery>) -> Json<Value> {
    let (nodes, edges) = st.tracer.expand_node(&q.address, q.hop, &q.chain).await;
    Json(json!({ "nodes": nodes, "edges": edges }))
}

#[derive(Deserialize)]
struct LabelSearchQuery {
    #[serde(default)]
    q: String,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn default_limit() -> usize {
    40
}

async fn label_stats(State(st): State<AlphaState>) -> Json<Value> {
    let stats = st.labels.stats().await;
    Json(serde_json::to_value(stats).unwrap_or_else(|_| json!({})))
}

async fn search_labels(State(st): State<AlphaState>, Query(q): Query<LabelSearchQuery>) -> Json<Value> {
    let items = st.labels.search(&q.q, q.limit).await;
    Json(json!({ "items": items, "count": items.len() }))
}

#[derive(Deserialize)]
struct LookupQuery {
    #[serde(default = "default_eth")]
    chain: String,
}

async fn lookup_label(
    State(st): State<AlphaState>,
    AxumPath(address): AxumPath<String>,
    Query(q): Query<LookupQuery>,
) -> Json<Value> {
    let label = st.labels.resolve_address(&address, &q.chain).await;
    Json(json!({ "found": label.is_some(), "label": label }))
}

#[derive(Deserialize)]
struct UpsertLabelBody {
    address: String,
    name: String,
    entity: Option<String>,
    category: Option<String>,
    chain: Option<String>,
    #[serde(default)]
    tags: Vec<String>,
}

async fn upsert_custom_label(State(st): State<AlphaState>, Json(body): Json<UpsertLabelBody>) -> Json<Value> {
    let label = st
        .labels
        .upsert_custom(body.address, body.name, body.entity, body.category, body.chain, body.tags)
        .await;
    Json(serde_json::to_value(label).unwrap_or_else(|_| json!({})))
}

async fn sync_labels(State(st): State<AlphaState>) -> Json<Value> {
    let labels = Arc::clone(&st.labels);
    tokio::spawn(async move {
        labels.sync_open_datasets().await;
    });
    Json(json!({ "ok": true, "status": "syncing" }))
}

async fn list_sources(State(st): State<AlphaState>) -> Json<Value> {
    let resp = st.sources.get_all().await;
    Json(serde_json::to_value(resp).unwrap_or_else(|_| json!({})))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AddSourceBody {
    name: String,
    kind: String,
    handle_or_url: String,
    #[serde(default = "default_weight")]
    weight: u32,
    notes: Option<String>,
}

fn default_weight() -> u32 {
    75
}

async fn add_source(State(st): State<AlphaState>, Json(body): Json<AddSourceBody>) -> Json<Value> {
    let src = st
        .sources
        .add_source(body.name, body.kind, body.handle_or_url, body.weight, body.notes)
        .await;
    Json(serde_json::to_value(src).unwrap_or_else(|_| json!({})))
}

async fn toggle_source(State(st): State<AlphaState>, AxumPath(id): AxumPath<String>) -> Json<Value> {
    let ok = st.sources.toggle_source(&id).await;
    Json(json!({ "ok": ok }))
}

async fn delete_source(State(st): State<AlphaState>, AxumPath(id): AxumPath<String>) -> Json<Value> {
    let ok = st.sources.delete_source(&id).await;
    Json(json!({ "ok": ok }))
}

async fn update_settings(State(st): State<AlphaState>, Json(body): Json<AlphaSettings>) -> Json<Value> {
    let saved = st.sources.update_settings(body).await;
    Json(serde_json::to_value(saved).unwrap_or_else(|_| json!({})))
}
