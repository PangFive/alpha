use std::path::PathBuf;
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};

use dex_core::{AlphaSettings, SignalSource, SourcesResponse};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct PersistedSources {
    sources: Vec<SignalSource>,
    settings: AlphaSettings,
}

fn default_sources() -> Vec<SignalSource> {
    let ts = now_ms();
    vec![
        SignalSource {
            id: "src-1".into(),
            name: "Hyperliquid Top Whales".into(),
            kind: "smart_list".into(),
            handle_or_url: "hyperliquid:top-vaults".into(),
            enabled: true,
            weight: 95,
            notes: Some("Live clearinghouse & fill tracker".into()),
            added_at: ts,
        },
        SignalSource {
            id: "src-2".into(),
            name: "DexScreener Boosted Runners".into(),
            kind: "smart_list".into(),
            handle_or_url: "dexscreener:boosts-top".into(),
            enabled: true,
            weight: 85,
            notes: Some("Multi-chain paid boosts & velocity filter".into()),
            added_at: ts,
        },
        SignalSource {
            id: "src-3".into(),
            name: "@lookonchain".into(),
            kind: "x_account".into(),
            handle_or_url: "https://x.com/lookonchain".into(),
            enabled: true,
            weight: 90,
            notes: Some("On-chain whale & exchange inflow alerts".into()),
            added_at: ts,
        },
        SignalSource {
            id: "src-4".into(),
            name: "@zachxbt".into(),
            kind: "x_account".into(),
            handle_or_url: "https://x.com/zachxbt".into(),
            enabled: true,
            weight: 92,
            notes: Some("Exploit & stolen fund forensic alerts".into()),
            added_at: ts,
        },
        SignalSource {
            id: "src-5".into(),
            name: "Cointelegraph Live RSS".into(),
            kind: "rss".into(),
            handle_or_url: "https://cointelegraph.com/rss".into(),
            enabled: true,
            weight: 82,
            notes: Some("Real-time breaking crypto news feed".into()),
            added_at: ts,
        },
        SignalSource {
            id: "src-6".into(),
            name: "CoinDesk Live RSS".into(),
            kind: "rss".into(),
            handle_or_url: "https://www.coindesk.com/arc/outboundfeeds/rss/".into(),
            enabled: true,
            weight: 80,
            notes: Some("Real-time institutional & macro news feed".into()),
            added_at: ts,
        },
    ]
}

fn default_settings() -> AlphaSettings {
    AlphaSettings {
        helius_api_key: String::new(),
        llm_api_key: String::new(),
        llm_base_url: "https://api.openai.com/v1".into(),
        llm_model: "gpt-4o-mini".into(),
        ping_min_usd: 250.0,
        sound_enabled: false,
    }
}

#[derive(Clone)]
pub struct SourcesService {
    path: PathBuf,
    state: Arc<RwLock<PersistedSources>>,
}

impl SourcesService {
    pub fn new(path: PathBuf) -> Self {
        let loaded = std::fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<PersistedSources>(&s).ok())
            .unwrap_or_else(|| PersistedSources {
                sources: default_sources(),
                settings: default_settings(),
            });
        if let Some(parent) = path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        Self {
            path,
            state: Arc::new(RwLock::new(loaded)),
        }
    }

    async fn persist(&self) {
        let snap = self.state.read().await.clone();
        if let Ok(text) = serde_json::to_string_pretty(&snap) {
            let _ = tokio::fs::write(&self.path, text).await;
        }
    }

    pub async fn get_all(&self) -> SourcesResponse {
        let st = self.state.read().await;
        SourcesResponse {
            sources: st.sources.clone(),
            settings: st.settings.clone(),
        }
    }

    pub async fn get_settings(&self) -> AlphaSettings {
        self.state.read().await.settings.clone()
    }

    pub async fn add_source(
        &self,
        name: String,
        kind: String,
        handle_or_url: String,
        weight: u32,
        notes: Option<String>,
    ) -> SignalSource {
        let src = SignalSource {
            id: format!("src-{}", now_ms()),
            name: name.trim().to_string(),
            kind: kind.to_ascii_lowercase(),
            handle_or_url: handle_or_url.trim().to_string(),
            enabled: true,
            weight: weight.clamp(1, 100),
            notes,
            added_at: now_ms(),
        };
        {
            let mut st = self.state.write().await;
            st.sources.insert(0, src.clone());
        }
        self.persist().await;
        src
    }

    pub async fn toggle_source(&self, id: &str) -> bool {
        let changed = {
            let mut st = self.state.write().await;
            if let Some(s) = st.sources.iter_mut().find(|x| x.id == id) {
                s.enabled = !s.enabled;
                true
            } else {
                false
            }
        };
        if changed {
            self.persist().await;
        }
        changed
    }

    pub async fn delete_source(&self, id: &str) -> bool {
        let removed = {
            let mut st = self.state.write().await;
            let before = st.sources.len();
            st.sources.retain(|x| x.id != id);
            st.sources.len() < before
        };
        if removed {
            self.persist().await;
        }
        removed
    }

    pub async fn update_settings(&self, next: AlphaSettings) -> AlphaSettings {
        {
            let mut st = self.state.write().await;
            st.settings = next.clone();
        }
        self.persist().await;
        next
    }
}
