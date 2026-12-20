# DexFlow — All-in-One Order Flow Terminal & Alpha Suite (Rust)

Platform trading & on-chain intelligence terpadu yang dibangun dengan **Rust** (`axum`, `tokio`, `tokio-tungstenite`, `reqwest`) + **Vite / React / TypeScript / HTML5 Canvas**.

## Arsitektur Workspace

```text
D:\Claude\Dex\
├── Cargo.toml                 # Rust Workspace (edition 2024)
├── Start-DexFlow.bat          # One-click Windows launcher (port 3460)
├── crates/
│   ├── core/                  # Domain types (OrderFlow, Narratives, Ping, Market, Tracer)
│   ├── orderflow/             # Live Hyperliquid WS + REST & dYdX v4 order flow, L2 Heatmap, CVD, OI, Liq
│   └── alpha/                 # Live DefiLlama Trench Index, DexScreener/GeckoTerminal Narratives, Blockscout Tracer, Watch & Ping
├── bins/
│   └── server/                # Axum HTTP + WebSocket server + static web/dist host
├── data/
│   └── watch_store.json       # Persistent watchlist & ping read state
└── web/                       # Frontend UI (Vite + React + Tailwind v4 + Canvas)
```

## Modul Utama

1. **Terminal (`Order Flow`)**
   - Multi-exchange Perp live: **Hyperliquid Perp** (WebSocket L2 + live trades) & **dYdX v4 Perp**
   - Multi-pane synchronized HTML5 Canvas: Candlestick + **Order Book Heatmap**, **Liquidation Cluster Overlay**, **Volume**, **CVD**, dan **Open Interest (OI)**
   - Drawing tools (Horizontal level, Trendline), Price Alerts, Live Order Book DOM, Live Trades Tape, dan `Simple / Pro` desk toggle
2. **Narratives (`Alpha`)**
   - Rekap narasi per sesi WIB (`24h`, `Asia`, `Europe`, `US`), timeline `Hour by hour`, daftar koin `Running now` dengan sparkline, dan tracker token di atas `$1M MC` dari **DexScreener** & **GeckoTerminal**
3. **Ping & Watch (`Alpha`)**
   - Notifikasi aktivitas wallet pantauan (*Hyperliquid whale fills* + *Ethereum ERC-20 transfers*) dan deteksi **Consensus Buy** dengan filter & unread counter
   - Manajemen watchlist persisten (`data/watch_store.json`)
4. **Market / Trench Index (`Alpha`)**
   - Indeks 0–100 (`Dead → Cold → Warm → Hot → Euphoria`) berbasis **DefiLlama** (DEX volume, launchpad volume, trading-bot fees) & **GeckoTerminal** (new pools)
   - Grafik 30 hari berwarna per zona, kalender heatmap 12 bulan, dan breakdown per chain
5. **Tracer (`Alpha`)**
   - Graf aliran dana on-chain interaktif (pan/zoom, animasi *Flow dots*, mode `Canvas / Report`) berbasis **Ethereum Blockscout v2 API** (tanpa API key) dengan pelabelan otomatis untuk Mixer (Tornado Cash), CEX, dan Bridge

## Cara Menjalankan

### Opsi 1 — Langsung jalankan binary release (Rekomendasi)
Klik dua kali `Start-DexFlow.bat` atau jalankan di PowerShell:
```powershell
.\target\x86_64-pc-windows-gnullvm\release\dex-server.exe --port 3460
```
Lalu buka `http://127.0.0.1:3460/`.

### Opsi 2 — Rebuild dari source
```powershell
# Build frontend
cd web
npm.cmd run build
cd ..

# Build backend Rust (release)
cargo build --release --bin dex-server
```
