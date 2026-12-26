# DexFlow — Open-Source Order Flow Terminal & On-Chain Intelligence Suite

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Rust](https://img.shields.io/badge/Rust-Edition%202024-orange.svg)](Cargo.toml)
[![TypeScript](https://img.shields.io/badge/Frontend-SolidJS%20%2B%20WebGL2%20%2B%20WASM-3178C6.svg)](web/package.json)

**DexFlow** is a self-hosted, local-first **order-flow terminal, market-microstructure engine, and on-chain intelligence suite** built with **Rust** (`axum`, `tokio`, `tokio-tungstenite`, `reqwest`), **WebAssembly**, and a **SolidJS / TypeScript / WebGL2** frontend.

It brings institutional-style order-flow visualization, programmable indicators, tick/book recording, and entity-labeled on-chain fund-flow tracing into a single self-hosted binary—with no mandatory paid API keys or cloud lock-in.

---

## Core Modules

1. **Order Flow Terminal & WebGL2/WASM Engine**
   - Multi-venue market data feeds (Binance, Bybit, Hyperliquid Perp WebSocket L2 + live trades, dYdX v4 Perp)
   - Synchronized charting with **Order Book Heatmap**, **Footprint**, **Liquidation Cluster Overlay**, **Gamma Exposure (GEX)**, **Volume**, **CVD**, and **Open Interest (OI)**
   - Live Order Book DOM, Live Trades Tape, drawing tools, trading journal, paper/training accounts, and local historical book recording & replay (`recorder_engine`, `book_history`)
   - **Frost Script (`muara-frost-script`) & WASM Rules (`muara-rules-wasm`)**: sandboxed indicator scripting language (Pine Script semantics, zero I/O) and shared browser/server alert rule engine
2. **Narratives (`Alpha`)**
   - Session-segmented narrative tracking (`24h`, `Asia`, `Europe`, `US`), hour-by-hour timeline, running tokens with sparklines, and `$1M+` market-cap tracker powered by **DexScreener** & **GeckoTerminal**
3. **Ping & Watch (`Alpha`)**
   - Real-time wallet activity alerts (*Hyperliquid whale fills* + *Ethereum ERC-20 transfers*) with **Consensus Buy** detection, filters, unread counters, and persistent local watchlists (`data/watch_store.json`)
4. **Market / Trench Index (`Alpha`)**
   - Composite `0–100` on-chain activity index (`Dead → Cold → Warm → Hot → Euphoria`) derived from **DefiLlama** (DEX volume, launchpad volume, trading-bot fees) and **GeckoTerminal** (new pools), with a 30-day zoned chart, 12-month calendar heatmap, and chain breakdown
5. **On-Chain Tracer (`Alpha`)**
   - Interactive fund-flow graph explorer (pan/zoom, animated flow dots, `Canvas / Report` modes, one-click address inspection/copy) built on **Ethereum Blockscout v2 API** (no API key required) with automatic entity labeling for mixers (e.g. Tornado Cash), CEXs, and bridges

---

## Workspace Architecture

```text
.
├── Cargo.toml                 # Rust workspace (v0.9.2, Edition 2024)
├── Start-DexFlow.bat          # One-click Windows launcher (port 3460)
├── crates/
│   ├── core/                  # Shared domain types (OrderFlow, Narratives, Ping, Market, Tracer)
│   ├── orderflow/             # Live venue order-flow streams, DNS/DoH, and state store
│   ├── alpha/                 # DefiLlama Trench Index, DexScreener/GeckoTerminal Narratives, Blockscout Tracer, Watch & Ping
│   ├── muara-core/            # Zero-dependency candles, timeframes, indicators & studies (native + WASM)
│   ├── codec/                 # Delta + varint columnar candle partition codec (native + browser worker)
│   ├── venues/                # Pure exchange URL builders & response parsers (Binance, Bybit)
│   ├── frost-script/          # Sandboxed custom indicator scripting engine
│   └── rules-wasm/            # Alert & rule evaluation engine (linked natively and compiled to WASM)
├── bins/
│   └── server/                # Axum HTTP + WebSocket server, feed relay, recorder, GEX/liquidations, static host
└── web/                       # SolidJS + Vite + TypeScript + WebGL2 + WASM frontend
```

---

## Quick Start

### Prerequisites
- **Rust** toolchain (`1.95+`, Edition 2024)
- **Node.js** (`20+`) and `npm`

### Build from Source

```bash
# 1. Build the frontend
cd web
npm install
npm run build
cd ..

# 2. Build the Rust server binary
cargo build --release --bin dex-server

# 3. Run the server (default: http://127.0.0.1:3460)
./target/release/dex-server --port 3460
```

On Windows, you can also launch a prebuilt release binary directly via `Start-DexFlow.bat`.

### Server CLI Options

| Flag | Environment Variable | Default | Description |
|---|---|---|---|
| `--host` | `HOST` | `127.0.0.1` | Bind address |
| `--port` | `PORT` | `3460` | HTTP/WebSocket listening port |
| `--data-dir` | `MUARA_DATA_DIR` | `./data` | Local storage for watchlists, workspaces, and recordings |
| `--web-dir` | `MUARA_WEB_DIR` | `./web/dist` | Built frontend asset directory |
| `--admin-password` | `MUARA_ADMIN_PASSWORD` | *(empty)* | Enables Settings → Admin when non-empty |
| `--record-max-bytes` | `MUARA_RECORD_MAX_BYTES` | `4294967296` | Recording storage cap (4 GB; pauses under 512 MB free disk) |

---

## Development & Checks

```bash
# Rust workspace checks & tests
cargo check --workspace
cargo test --workspace

# Frontend type-checking & dev server
cd web
npm run check
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on submitting issues and pull requests.

---

## License

- The Rust workspace crates (`Cargo.toml`, `crates/*`, `bins/*`) are licensed under the **MIT License** — see [LICENSE](LICENSE).
- The web frontend package (`web/package.json`) is licensed under **AGPL-3.0-only**.
