//! DNS-over-HTTPS (DoH) resolver for DexFlow Alpha services.
//!
//! Mirrors Muara's ISP-bypass strategy (`bins/server/src/dns.rs`) while staying
//! isolated inside `dex-alpha` so Muara's files remain untouched. Public hostnames
//! (DexScreener, GeckoTerminal, Hyperliquid, Blockscout, Blockstream, Mempool,
//! DefiLlama, CoinGecko, GitHub datasets, RSS feeds, and custom Sources/LLM hosts)
//! are resolved over HTTPS directly against IP literals (`1.1.1.1`, `8.8.8.8`,
//! `1.0.0.1`, `8.8.4.4`) so ISP DNS blocklists/poisoning are bypassed without a VPN.

use std::collections::HashMap;
use std::net::{IpAddr, SocketAddr};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use reqwest::dns::{Addrs, Name, Resolve, Resolving};
use serde_json::Value;

const DOH_ENDPOINTS: &[&str] = &[
    "https://1.1.1.1/dns-query",
    "https://8.8.8.8/resolve",
    "https://1.0.0.1/dns-query",
    "https://8.8.4.4/resolve",
];

fn is_local_or_ip(host: &str) -> bool {
    if host.parse::<IpAddr>().is_ok() {
        return true;
    }
    let lower = host.to_ascii_lowercase();
    lower == "localhost"
        || lower.ends_with(".local")
        || lower.ends_with(".lan")
        || !lower.contains('.')
}

pub struct AlphaDoh {
    http: reqwest::Client,
    cache: Mutex<HashMap<String, (Vec<IpAddr>, Instant)>>,
}

impl AlphaDoh {
    pub fn new() -> Result<Arc<Self>, reqwest::Error> {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(5))
            .build()?;
        Ok(Arc::new(Self {
            http,
            cache: Mutex::new(HashMap::new()),
        }))
    }

    pub fn build_http_client() -> Result<reqwest::Client, reqwest::Error> {
        let doh = Self::new()?;
        reqwest::Client::builder()
            .dns_resolver(doh.resolver())
            .timeout(Duration::from_secs(20))
            .user_agent("DexFlow-Alpha/1.0")
            .build()
    }

    pub fn resolver(self: &Arc<Self>) -> Arc<AlphaDohResolver> {
        Arc::new(AlphaDohResolver(Arc::clone(self)))
    }

    pub async fn lookup(&self, host: &str) -> Result<Vec<IpAddr>, String> {
        if is_local_or_ip(host) {
            return system_lookup(host).await;
        }

        if let Some(ips) = self
            .cache
            .lock()
            .ok()
            .and_then(|c| {
                c.get(host)
                    .filter(|(_, until)| *until > Instant::now())
                    .map(|(ips, _)| ips.clone())
            })
        {
            return Ok(ips);
        }

        for endpoint in DOH_ENDPOINTS {
            let Ok(url) = reqwest::Url::parse_with_params(endpoint, &[("name", host), ("type", "A")])
            else {
                continue;
            };
            let Ok(res) = self
                .http
                .get(url)
                .header("accept", "application/dns-json")
                .send()
                .await
            else {
                continue;
            };
            if !res.status().is_success() {
                continue;
            }
            let Ok(bytes) = res.bytes().await else {
                continue;
            };
            let Ok(body) = serde_json::from_slice::<Value>(&bytes) else {
                continue;
            };
            let answers = body["Answer"].as_array().cloned().unwrap_or_default();
            let ips: Vec<IpAddr> = answers
                .iter()
                .filter(|a| a["type"] == 1)
                .filter_map(|a| a["data"].as_str()?.parse().ok())
                .collect();
            if ips.is_empty() {
                continue;
            }
            let ttl = answers
                .iter()
                .filter_map(|a| a["TTL"].as_u64())
                .min()
                .unwrap_or(60)
                .clamp(30, 600);
            if let Ok(mut cache) = self.cache.lock() {
                cache.insert(
                    host.to_string(),
                    (ips.clone(), Instant::now() + Duration::from_secs(ttl)),
                );
            }
            return Ok(ips);
        }

        system_lookup(host).await
    }
}

async fn system_lookup(host: &str) -> Result<Vec<IpAddr>, String> {
    tokio::net::lookup_host((host, 0))
        .await
        .map(|addrs| addrs.map(|a| a.ip()).collect())
        .map_err(|e| e.to_string())
}

pub struct AlphaDohResolver(Arc<AlphaDoh>);

impl Resolve for AlphaDohResolver {
    fn resolve(&self, name: Name) -> Resolving {
        let doh = Arc::clone(&self.0);
        let host = name.as_str().to_string();
        Box::pin(async move {
            let ips = doh
                .lookup(&host)
                .await
                .map_err(|e| -> Box<dyn std::error::Error + Send + Sync> { e.into() })?;
            Ok(Box::new(ips.into_iter().map(|ip| SocketAddr::new(ip, 0))) as Addrs)
        })
    }
}
