/* tslint:disable */
/* eslint-disable */

export class ChartEngine {
    free(): void;
    [Symbol.dispose](): void;
    bar_time_at(x: number): number | undefined;
    /**
     * The pinned column's time in ms, 0 while unpinned.
     */
    book_pinned(): number;
    book_walls(): string;
    clear_liquidations(): void;
    /**
     * Clear all stored live depth columns for wall tracking.
     */
    clear_live_depth(): void;
    clear_live(): void;
    /**
     * Forgets the tape and its joins: another market's trades follow.
     */
    clear_trades(): void;
    /**
     * The open time under this chart's own crosshair, for the other charts of
     * a layout keeping them in step; undefined while it has none.
     */
    crosshair_time(): number | undefined;
    cursor(): string;
    /**
     * Real per-price delta & volume coverage for active profiles:
     * `{ vpvr: Coverage | null, sessionTpo: [{ start, ...Coverage }], frvp: [{ id, ...Coverage }] }`
     * where `Coverage` is `{ barsCovered, barsTotal, volumeCovered, volumeTotal, estimatedSource }`.
     */
    delta_coverage(): any;
    double_click(x: number, y: number): void;
    /**
     * Draw what changed since the last frame: the chart, the liquidation feed
     * over it, or both. Returns whether the chart was drawn.
     */
    draw(now: number): boolean;
    /**
     * Draw the chart as it stands into `canvas` at `scale` the pixels, for a
     * picture to keep. The 2D renderer draws it: a still costs nothing to draw
     * slowly, and its pixels can be read back where a GPU canvas in a worker
     * cannot be counted on to hold them. `mark`: the muara mark in it, as a
     * picture passed on carries; a page of muara's own showing it leaves it out.
     */
    draw_into(shapes: OffscreenCanvas, labels: OffscreenCanvas, scale: number, now: number, mark: boolean): void;
    /**
     * The time at the plot's right edge; undefined before there are bars.
     */
    edge_time(): number | undefined;
    /**
     * One footprint bar's facts by its open time, as JSON; empty where it has none.
     */
    footprint_bar(time: number): string;
    footprint_detail(x: number, y: number): string;
    /**
     * The footprint side panel's signals and zones, as JSON; empty with no footprint.
     */
    footprint_report(): string;
    heatmap_matrix(x: number, y: number): string;
    heatmap_stats(layer: number, screen_only: boolean): string;
    /**
     * The formulas still on the chart, comma-separated ids: the rest are let go.
     */
    keep_formulas(ids: string): void;
    key(key: string): boolean;
    legend(): any;
    /**
     * `flat` draws shapes with the 2D canvas even where WebGL2 is there — the
     * path older iPhones take, forced so it can be looked at anywhere.
     */
    constructor(gl_canvas: OffscreenCanvas, text_canvas: OffscreenCanvas, feed_canvas: OffscreenCanvas, tf: string, flat: boolean);
    /**
     * Pins the liquidity heatmap's edge profile to the column at or before `time` (ms); 0, or the same column again, unpins.
     */
    pin_book(time: number): void;
    pin_view(time: number): void;
    pointer_down(x: number, y: number, button: number): void;
    pointer_hold(x: number, y: number): void;
    pointer_leave(): void;
    pointer_move(x: number, y: number): void;
    pointer_up(x: number, y: number): void;
    precision(): number;
    /**
     * The price at a height on the chart's main pane: where a line dragged from the page lands.
     */
    price_at(y: number): number;
    /**
     * The market's live fills for the Big traders study, as `[time, price, coins, bought (1 or 0), …]`,
     * oldest first: joined into taker orders as they come. `fresh`: let go of the ones before first.
     */
    push_big_fills(flat: Float64Array | number[], fresh: boolean): void;
    /**
     * One liquidation to ping beside the candles: `at` is when it reached us.
     */
    push_liquidation(usd: number, long: boolean, mark: number, at: number): void;
    /**
     * Push one live full-book depth snapshot for wall tracking: flat `[p0, q0, p1, q1, ...]` in coins.
     */
    push_live_depth(t_ms: number, bids: Float64Array | number[], asks: Float64Array | number[]): void;
    /**
     * Live trades for the tape, as `[time_ms, price, qty, buy (1 the taker bought, 0 sold), …]`, oldest
     * first; qty in coins. A trade with any other side value (or a time that is not finite) is skipped. They go into the footprint's rows at once, so the footprint, the visible,
     * session and fixed range profiles and the forming bar's delta read them on the next frame. A
     * trade before the join (`set_trade_join`, else the first trade ever pushed) is the history's and
     * is left out. Nothing tells one trade from another: push each once. The candle itself (price,
     * volume) still comes from `set_live`.
     */
    push_trades(flat: Float64Array | number[]): void;
    /**
     * What draws the shapes: `webgl2`, or `2d` where a worker has no WebGL2.
     */
    renderer(): string;
    reset_view(): void;
    resize(width: number, height: number, dpr: number): void;
    /**
     * The shapes' GPU context is back after the browser took it away: made
     * ready again, and the chart drawn anew on the next frame.
     */
    restore_gpu(): void;
    right_room(): number;
    select_wall(price: number, side: string): void;
    /**
     * The market's active price alerts, as `[id, price, id, price, …]`.
     * `[id, price, rgba, dash, width, …]`: see `alert_lines`.
     */
    set_alerts(flat: Float64Array | number[]): void;
    set_auto_scale(): void;
    /**
     * The large trades for the Big traders study, as `[time, price, qty, buy (1 or 0), trades, …]`, oldest first.
     */
    set_big_trades(flat: Float64Array | number[]): void;
    /**
     * Packed columns: `[time_ms, count, p0, usd0, p1, usd1, ...]` per column.
     */
    set_book_heatmap(step: number, cols_flat: Float64Array | number[], symbol: string): void;
    /**
     * Replace per-column book mids for history heatmap columns: flat `[t0, mid0, t1, mid1, ...]`; empty clears.
     */
    set_book_heatmap_mids(flat: Float64Array | number[]): void;
    /**
     * Volume by price, flat: for each bar, its time, how many levels follow,
     * the most and least its delta reached, then each level as price, coins
     * bought, coins sold. One array rather than a tree of objects, because a
     * busy screen is fifty thousand numbers. `fitted`: the rows join as the
     * chart zooms out, rather than each covering `grid` as the reader set it.
     * Volume Bubble Delta's own bins, flattened as for `set_footprint`, each row `bin` wide.
     */
    set_bubble_bins(flat: Float64Array | number[], bin: number): void;
    /**
     * `set_trade_join` for the bins of `set_bubble_bins`, which are fetched apart from the footprint:
     * call with the time those bins were read, after they are set.
     */
    set_bubble_join(time_ms: number): void;
    set_candles(time: Float64Array | number[], open: Float64Array | number[], high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[], volume: Float64Array | number[], buy: Float64Array | number[]): void;
    set_ctrl(ctrl: boolean): void;
    /**
     * The daily bars the chart's own were folded from, for key levels that open
     * inside a bar longer than a day. Empty clears them.
     */
    set_days(time: Float64Array | number[], open: Float64Array | number[], high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[]): void;
    /**
     * `[{id, kind, points: [{time, price}], label, style: {key: string}}]`.
     */
    set_drawings(list: Array<any>): void;
    /**
     * Scrolled so the right edge is where another chart of the layout has its own.
     */
    set_edge_time(time: number): void;
    set_external_series(kind: string, time: Float64Array | number[], primary: Float64Array | number[], secondary: Float64Array | number[], fallback: string): void;
    /**
     * Minutes whose taker flow ran hard, as `[at, price, usd, …]`, oldest first.
     */
    set_flow(flat: Float64Array | number[]): void;
    set_footprint_config(raw: string): void;
    /**
     * Only the bars from the first that differs from the last call are read again.
     */
    set_footprint(flat: Float64Array | number[], grid: number, fitted: boolean): void;
    /**
     * Extended history + live footprint packer: a bar as `[time, count, max_delta,
     * min_delta, row_height]` (row height 0 where unknown), then 7 numbers per
     * level `[price, buy, sell, buy_usd, sell_usd, buy_cnt, sell_cnt]`.
     */
    set_footprint_ext(flat: Float64Array | number[], grid: number, fitted: boolean): void;
    /**
     * `mode;valueArea;stats;profile;tableRow;signals;nakedPoc` — the mode by name, then 0 or 1, then a row's height, then CoinGlass signals & naked POC.
     */
    set_footprint_options(raw: string): void;
    set_footprint_shown(shown: boolean): void;
    /**
     * A formula's lines, fills and marks from the formula module, a bar each of the chart's closed bars, and with `live` the forming one.
     */
    set_formula(id: string, label: string, meta: string, values: Float64Array | number[], live: boolean): void;
    /**
     * Pass 1m klines, 5m klines, and CoinGlass 5m order-flow buckets into the
     * Fixed Range Volume Profile engine (`vprofile`).
     */
    set_frvp_feed(k1_time: Float64Array | number[], k1_high: Float64Array | number[], k1_low: Float64Array | number[], k1_close: Float64Array | number[], k1_vol: Float64Array | number[], k1_buy: Float64Array | number[], k5_time: Float64Array | number[], k5_high: Float64Array | number[], k5_low: Float64Array | number[], k5_close: Float64Array | number[], k5_vol: Float64Array | number[], k5_buy: Float64Array | number[], flow_flat: Float64Array | number[]): void;
    set_gex(raw: string): void;
    set_hidden(raw: string): void;
    /**
     * VWAP levels' hourly bars, or with `daily` their daily ones.
     */
    set_level_bars(daily: boolean, time: Float64Array | number[], open: Float64Array | number[], high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[], volume: Float64Array | number[]): void;
    /**
     * Another chart's crosshair time, drawn here; undefined takes it away.
     */
    set_linked_crosshair(time?: number | null): void;
    set_liq_heatmap(times: Float64Array | number[], prices: Float64Array | number[], step: number, cells_flat: Float64Array | number[]): void;
    /**
     * Packed live order book levels `[p0, qty0, p1, qty1, ...]` in coins, with native tick and nearer-side reach share.
     */
    set_live_book(tick: number, reach: number, flat: Float64Array | number[]): void;
    /**
     * The forming bar with its buyers unknown: they are read off its footprint row, else estimated.
     */
    set_live(open_time: number, open: number, high: number, low: number, close: number, volume: number): void;
    /**
     * The forming bar with what market buyers took of its volume; below 0 where unknown.
     */
    set_live_taker(open_time: number, open: number, high: number, low: number, close: number, volume: number, taker_buy: number): void;
    /**
     * Another market's candles are on the way: hold what is drawn, dimmed.
     */
    set_loading(loading: boolean): void;
    set_log_scale(log: boolean): void;
    /**
     * `off`, `weak` or `strong`.
     */
    set_magnet(mode: string): void;
    /**
     * Exchange `index`'s mark, drawn on the feed rows of hits from there.
     */
    set_mark(index: number, box_size: number, spec: string): void;
    set_message(message: string): void;
    /**
     * Summed open interest from the server: candles of one step, oldest first.
     */
    set_open_interest(time: Float64Array | number[], open: Float64Array | number[], high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[]): void;
    /**
     * The page draws the mark over this chart; a capture still paints its own.
     */
    set_page_mark(on: boolean): void;
    set_pane_weights(raw: string): void;
    /**
     * RSI and Stoch RSI in one pane, or each in its own.
     */
    set_pct_apart(apart: boolean): void;
    /**
     * Negative clears the override.
     */
    set_price_decimals(decimals: number): void;
    /**
     * The exchange's own price step for the market, 0 where unknown: the Big traders study rounds an
     * order's price to it and widens a zone by it, as the reference does.
     */
    set_price_tick(tick: number): void;
    set_replay(on: boolean): void;
    /**
     * NaN clears the selection.
     */
    set_selected(id: number): void;
    set_shift(shift: boolean): void;
    set_studies(raw: string): void;
    set_styles(raw: string): void;
    set_theme_value(key: string, value: string): boolean;
    set_timeframe(tf: string): void;
    /**
     * An empty string selects the pointer; `style` is what the new drawing will get.
     */
    set_tool(tool: string, tool_style: any): void;
    /**
     * The press under way is a finger's: alerts wait for a hold.
     */
    set_touch(touch: boolean): void;
    /**
     * `1d`, `1w`, `1M`, `asia`, `london`, `ny`, `intraday` or `custom` draws
     * TPO profiles of that period; empty, candles.
     */
    set_tpo(raw: string): void;
    /**
     * Profiles expanded, merged and split by hand, as `e=t,t;m=t;s=t`.
     */
    set_tpo_edits(raw: string): void;
    /**
     * TPO options as `key=value;key=value`, named as MMT names them.
     */
    set_tpo_settings(raw: string): void;
    /**
     * The footprint history covers every trade before `time_ms`. Call with the time the history was
     * read (never earlier than the trade stream began), after its rows are set; again after each read
     * and after the stream reconnects. A bar the tape holds is let go (all of it once closed, else its
     * trades before `time_ms`) only where a row new or holding more volume was set for it since the
     * last call; otherwise the tape keeps it. The join moves forward only. It does not touch the
     * bubbles' own bins: see `set_bubble_join`.
     */
    set_trade_join(time_ms: number): void;
    /**
     * The reader's time zone, as minutes east of UTC.
     */
    set_utc_offset(minutes: number): void;
    show_newest(): void;
    /**
     * NaN shows every bar.
     */
    show_range(days: number): void;
    /**
     * The bars from `from` to `to`, in ms, fill the plot.
     */
    show_span(from: number, to: number): void;
    studies(): Array<any>;
    take_events(): Array<any>;
    visible_from(): number;
    wheel(x: number, y: number, dx: number, dy: number): boolean;
}

/**
 * The forming bar for one market and interval.
 */
export class LiveFeedEngine {
    free(): void;
    [Symbol.dispose](): void;
    apply_kline(open_time: number, open: number, high: number, low: number, close: number, volume: number, last_trade_id: number, closed: boolean): boolean;
    /**
     * `apply_kline` with what market buyers took of the volume; below 0 where the stream does not say.
     */
    apply_kline_taker(open_time: number, open: number, high: number, low: number, close: number, volume: number, last_trade_id: number, closed: boolean, taker_buy: number): boolean;
    apply_trade(time: number, price: number, qty: number, last_trade_id: number): boolean;
    /**
     * `apply_trade` for a trade whose taker bought (`buy`) or sold, keeping the bar's buyers.
     */
    apply_trade_side(time: number, price: number, qty: number, buy: boolean, last_trade_id: number): boolean;
    /**
     * `{time, open, high, low, close, volume, buy, closed}` or null; `buy` is -1 where unknown.
     */
    bar(): any;
    constructor(tf: string);
}

/**
 * Where the chart bar holding `t` opens: a 2D bar on even days from the
 * epoch, a 2W one on every other Monday, a 3M one on the quarter.
 */
export function bar_start(tf: string, t: number): number;

/**
 * A `.tdc` payload (already inflated) as `{interval, time, open, high, low, close, volume}`.
 */
export function decode_partition(bytes: Uint8Array | number[]): object;

/**
 * Fold candles into a chart timeframe, dropping a bucket that has not closed.
 */
export function fold_candles(tf: string, time: Float64Array | number[], open: Float64Array | number[], high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[], volume: Float64Array | number[], buy: Float64Array | number[], now: number): object;

/**
 * Indicator values on the last closed bar, and the prior session's profile
 * levels built from `src_*` candles at the profile's source interval.
 */
export function indicator_values(tf: string, time: Float64Array | number[], open: Float64Array | number[], high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[], volume: Float64Array | number[], src_time: Float64Array | number[], src_open: Float64Array | number[], src_high: Float64Array | number[], src_low: Float64Array | number[], src_close: Float64Array | number[], src_volume: Float64Array | number[], basis: string): any;

/**
 * The session a timeframe's profile describes and the interval it is built from.
 */
export function profile_spec(tf: string): any;

export function start(): void;

export function study_catalog(): Array<any>;

/**
 * A market's technical rating over bars oldest first, as JSON
 * (`muara_core::rating::technical`); empty under sixty bars.
 */
export function symbol_rating(high: Float64Array | number[], low: Float64Array | number[], close: Float64Array | number[]): string;

/**
 * Percent returns over 1W, 1M, 3M, 6M, YTD and 1Y from daily bars, NaN where no bar is that old.
 */
export function symbol_returns(time: Float64Array | number[], close: Float64Array | number[]): Float64Array;

/**
 * Where a timeframe's bars come from: `{interval, group, base, live, barMs, baseMs}`.
 */
export function timeframe_info(tf: string): object;

export function timeframes(): Array<any>;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_chartengine_free: (a: number, b: number) => void;
    readonly __wbg_livefeedengine_free: (a: number, b: number) => void;
    readonly bar_start: (a: number, b: number, c: number) => [number, number, number];
    readonly chartengine_bar_time_at: (a: number, b: number) => [number, number];
    readonly chartengine_book_pinned: (a: number) => number;
    readonly chartengine_book_walls: (a: number) => [number, number];
    readonly chartengine_clear_liquidations: (a: number) => void;
    readonly chartengine_clear_live: (a: number) => void;
    readonly chartengine_clear_live_depth: (a: number) => void;
    readonly chartengine_clear_trades: (a: number) => void;
    readonly chartengine_crosshair_time: (a: number) => [number, number];
    readonly chartengine_cursor: (a: number) => [number, number];
    readonly chartengine_delta_coverage: (a: number) => any;
    readonly chartengine_double_click: (a: number, b: number, c: number) => void;
    readonly chartengine_draw: (a: number, b: number) => number;
    readonly chartengine_draw_into: (a: number, b: any, c: any, d: number, e: number, f: number) => [number, number];
    readonly chartengine_edge_time: (a: number) => [number, number];
    readonly chartengine_footprint_bar: (a: number, b: number) => [number, number];
    readonly chartengine_footprint_detail: (a: number, b: number, c: number) => [number, number];
    readonly chartengine_footprint_report: (a: number) => [number, number];
    readonly chartengine_heatmap_matrix: (a: number, b: number, c: number) => [number, number];
    readonly chartengine_heatmap_stats: (a: number, b: number, c: number) => [number, number];
    readonly chartengine_keep_formulas: (a: number, b: number, c: number) => void;
    readonly chartengine_key: (a: number, b: number, c: number) => number;
    readonly chartengine_legend: (a: number) => any;
    readonly chartengine_new: (a: any, b: any, c: any, d: number, e: number, f: number) => [number, number, number];
    readonly chartengine_pin_book: (a: number, b: number) => void;
    readonly chartengine_pin_view: (a: number, b: number) => void;
    readonly chartengine_pointer_down: (a: number, b: number, c: number, d: number) => void;
    readonly chartengine_pointer_hold: (a: number, b: number, c: number) => void;
    readonly chartengine_pointer_leave: (a: number) => void;
    readonly chartengine_pointer_move: (a: number, b: number, c: number) => void;
    readonly chartengine_pointer_up: (a: number, b: number, c: number) => void;
    readonly chartengine_precision: (a: number) => number;
    readonly chartengine_price_at: (a: number, b: number) => number;
    readonly chartengine_push_big_fills: (a: number, b: number, c: number, d: number) => void;
    readonly chartengine_push_liquidation: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly chartengine_push_live_depth: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly chartengine_push_trades: (a: number, b: number, c: number) => void;
    readonly chartengine_renderer: (a: number) => [number, number];
    readonly chartengine_reset_view: (a: number) => void;
    readonly chartengine_resize: (a: number, b: number, c: number, d: number) => void;
    readonly chartengine_restore_gpu: (a: number) => [number, number];
    readonly chartengine_right_room: (a: number) => number;
    readonly chartengine_select_wall: (a: number, b: number, c: number, d: number) => void;
    readonly chartengine_set_alerts: (a: number, b: number, c: number) => void;
    readonly chartengine_set_auto_scale: (a: number) => void;
    readonly chartengine_set_big_trades: (a: number, b: number, c: number) => void;
    readonly chartengine_set_book_heatmap: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly chartengine_set_book_heatmap_mids: (a: number, b: number, c: number) => void;
    readonly chartengine_set_bubble_bins: (a: number, b: number, c: number, d: number) => void;
    readonly chartengine_set_bubble_join: (a: number, b: number) => void;
    readonly chartengine_set_candles: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number) => void;
    readonly chartengine_set_ctrl: (a: number, b: number) => void;
    readonly chartengine_set_days: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => void;
    readonly chartengine_set_drawings: (a: number, b: any) => void;
    readonly chartengine_set_edge_time: (a: number, b: number) => void;
    readonly chartengine_set_external_series: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => void;
    readonly chartengine_set_flow: (a: number, b: number, c: number) => void;
    readonly chartengine_set_footprint: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly chartengine_set_footprint_config: (a: number, b: number, c: number) => void;
    readonly chartengine_set_footprint_ext: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly chartengine_set_footprint_options: (a: number, b: number, c: number) => void;
    readonly chartengine_set_footprint_shown: (a: number, b: number) => void;
    readonly chartengine_set_formula: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => void;
    readonly chartengine_set_frvp_feed: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number, w: number, x: number, y: number, z: number, a1: number) => void;
    readonly chartengine_set_gex: (a: number, b: number, c: number) => void;
    readonly chartengine_set_hidden: (a: number, b: number, c: number) => void;
    readonly chartengine_set_level_bars: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number) => void;
    readonly chartengine_set_linked_crosshair: (a: number, b: number, c: number) => void;
    readonly chartengine_set_liq_heatmap: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly chartengine_set_live: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly chartengine_set_live_book: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly chartengine_set_live_taker: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly chartengine_set_loading: (a: number, b: number) => void;
    readonly chartengine_set_log_scale: (a: number, b: number) => void;
    readonly chartengine_set_magnet: (a: number, b: number, c: number) => void;
    readonly chartengine_set_mark: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly chartengine_set_message: (a: number, b: number, c: number) => void;
    readonly chartengine_set_open_interest: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => void;
    readonly chartengine_set_page_mark: (a: number, b: number) => void;
    readonly chartengine_set_pane_weights: (a: number, b: number, c: number) => void;
    readonly chartengine_set_pct_apart: (a: number, b: number) => void;
    readonly chartengine_set_price_decimals: (a: number, b: number) => void;
    readonly chartengine_set_price_tick: (a: number, b: number) => void;
    readonly chartengine_set_replay: (a: number, b: number) => void;
    readonly chartengine_set_selected: (a: number, b: number) => void;
    readonly chartengine_set_shift: (a: number, b: number) => void;
    readonly chartengine_set_studies: (a: number, b: number, c: number) => void;
    readonly chartengine_set_styles: (a: number, b: number, c: number) => void;
    readonly chartengine_set_theme_value: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly chartengine_set_timeframe: (a: number, b: number, c: number) => [number, number];
    readonly chartengine_set_tool: (a: number, b: number, c: number, d: any) => void;
    readonly chartengine_set_touch: (a: number, b: number) => void;
    readonly chartengine_set_tpo: (a: number, b: number, c: number) => void;
    readonly chartengine_set_tpo_edits: (a: number, b: number, c: number) => void;
    readonly chartengine_set_tpo_settings: (a: number, b: number, c: number) => void;
    readonly chartengine_set_trade_join: (a: number, b: number) => void;
    readonly chartengine_set_utc_offset: (a: number, b: number) => void;
    readonly chartengine_show_newest: (a: number) => void;
    readonly chartengine_show_range: (a: number, b: number) => void;
    readonly chartengine_show_span: (a: number, b: number, c: number) => void;
    readonly chartengine_studies: (a: number) => any;
    readonly chartengine_take_events: (a: number) => any;
    readonly chartengine_visible_from: (a: number) => number;
    readonly chartengine_wheel: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly decode_partition: (a: number, b: number) => [number, number, number];
    readonly fold_candles: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number) => [number, number, number];
    readonly indicator_values: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number, w: number, x: number, y: number, z: number, a1: number, b1: number) => [number, number, number];
    readonly livefeedengine_apply_kline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
    readonly livefeedengine_apply_kline_taker: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => number;
    readonly livefeedengine_apply_trade: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly livefeedengine_apply_trade_side: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly livefeedengine_bar: (a: number) => any;
    readonly livefeedengine_new: (a: number, b: number) => [number, number, number];
    readonly profile_spec: (a: number, b: number) => [number, number, number];
    readonly start: () => void;
    readonly study_catalog: () => any;
    readonly symbol_rating: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly symbol_returns: (a: number, b: number, c: number, d: number) => [number, number];
    readonly timeframe_info: (a: number, b: number) => [number, number, number];
    readonly timeframes: () => any;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
