# Contributing to DexFlow

Contributions, bug reports, venue parsers, Frost Script indicators, and documentation improvements are welcome.

## Project Structure

- `crates/muara-core`, `crates/codec`, `crates/frost-script`, `crates/venues`: Pure, I/O-free Rust libraries shared across native and WASM targets.
- `crates/rules-wasm`: Shared rule/alert engine compiled natively for `dex-server` and to `wasm32` for the browser.
- `crates/core`, `crates/orderflow`, `crates/alpha`: Order-flow and on-chain intelligence modules.
- `bins/server`: Axum HTTP/WebSocket server, relay cache, recorder, and static web host.
- `web/`: SolidJS + TypeScript + WebGL2/WASM frontend.

## Local Workflow

1. Fork the repository and create a feature branch from `main`.
2. Run Rust checks before opening a PR:
   ```bash
   cargo check --workspace
   cargo test --workspace
   ```
3. If modifying `web/`, verify types and production build:
   ```bash
   cd web
   npm run check
   npm run build
   ```
4. Keep commits focused with clear messages (e.g., `feat(tracer): ...`, `fix(orderflow): ...`).

## Licensing

By contributing, you agree that your contributions will be licensed under the repository's existing licenses (MIT for Rust workspace crates; AGPL-3.0-only for `web/`).
