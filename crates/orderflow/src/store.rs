//! Pure-Rust persistent disk store for recorded L2 Order Book Heatmap snapshots
//! and real aggressive trade-flow CVD minute buckets (zero C dependencies).

use std::collections::{HashMap, VecDeque};
use std::path::PathBuf;

use dex_core::HeatmapColumn;
use serde::{Deserialize, Serialize};
use tokio::io::AsyncWriteExt;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CvdMinuteBucket {
    pub minute_ts: i64,
    pub buy_vol: f64,
    pub sell_vol: f64,
}

#[derive(Clone)]
pub struct OrderFlowStore {
    dir: PathBuf,
}

impl OrderFlowStore {
    pub fn new(dir: PathBuf) -> Self {
        let _ = std::fs::create_dir_all(&dir);
        Self { dir }
    }

    fn heatmap_path(&self, key: &str) -> PathBuf {
        let safe = key.replace(':', "_").to_ascii_lowercase();
        self.dir.join(format!("hm_{safe}.jsonl"))
    }

    fn cvd_path(&self, key: &str) -> PathBuf {
        let safe = key.replace(':', "_").to_ascii_lowercase();
        self.dir.join(format!("cvd_{safe}.jsonl"))
    }

    pub fn load_heatmap(&self, key: &str, max_cols: usize) -> VecDeque<HeatmapColumn> {
        let path = self.heatmap_path(key);
        let Ok(content) = std::fs::read_to_string(&path) else {
            return VecDeque::new();
        };
        let mut out = VecDeque::new();
        for line in content.lines() {
            if let Ok(col) = serde_json::from_str::<HeatmapColumn>(line) {
                out.push_back(col);
                while out.len() > max_cols {
                    out.pop_front();
                }
            }
        }
        out
    }

    pub async fn append_heatmap(&self, key: &str, col: &HeatmapColumn) {
        let path = self.heatmap_path(key);
        if let Ok(mut line) = serde_json::to_string(col) {
            line.push('\n');
            if let Ok(mut f) = tokio::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(&path)
                .await
            {
                let _ = f.write_all(line.as_bytes()).await;
            }
        }
    }

    pub fn load_cvd_buckets(&self, key: &str) -> HashMap<i64, (f64, f64)> {
        let path = self.cvd_path(key);
        let Ok(content) = std::fs::read_to_string(&path) else {
            return HashMap::new();
        };
        let mut map = HashMap::new();
        for line in content.lines() {
            if let Ok(b) = serde_json::from_str::<CvdMinuteBucket>(line) {
                let entry = map.entry(b.minute_ts).or_insert((0.0, 0.0));
                entry.0 += b.buy_vol;
                entry.1 += b.sell_vol;
            }
        }
        map
    }

    pub async fn append_cvd_delta(&self, key: &str, minute_ts: i64, buy_vol: f64, sell_vol: f64) {
        let path = self.cvd_path(key);
        let b = CvdMinuteBucket {
            minute_ts,
            buy_vol,
            sell_vol,
        };
        if let Ok(mut line) = serde_json::to_string(&b) {
            line.push('\n');
            if let Ok(mut f) = tokio::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(&path)
                .await
            {
                let _ = f.write_all(line.as_bytes()).await;
            }
        }
    }
}
