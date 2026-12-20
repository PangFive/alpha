/* @ts-self-types="./muara_wasm.d.ts" */

export class ChartEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ChartEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_chartengine_free(ptr, 0);
    }
    /**
     * @param {number} x
     * @returns {number | undefined}
     */
    bar_time_at(x) {
        const ret = wasm.chartengine_bar_time_at(this.__wbg_ptr, x);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * The pinned column's time in ms, 0 while unpinned.
     * @returns {number}
     */
    book_pinned() {
        const ret = wasm.chartengine_book_pinned(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {string}
     */
    book_walls() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_book_walls(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    clear_liquidations() {
        wasm.chartengine_clear_liquidations(this.__wbg_ptr);
    }
    /**
     * Clear all stored live depth columns for wall tracking.
     */
    clear_live_depth() {
        wasm.chartengine_clear_live_depth(this.__wbg_ptr);
    }
    clear_live() {
        wasm.chartengine_clear_live(this.__wbg_ptr);
    }
    /**
     * Forgets the tape and its joins: another market's trades follow.
     */
    clear_trades() {
        wasm.chartengine_clear_trades(this.__wbg_ptr);
    }
    /**
     * The open time under this chart's own crosshair, for the other charts of
     * a layout keeping them in step; undefined while it has none.
     * @returns {number | undefined}
     */
    crosshair_time() {
        const ret = wasm.chartengine_crosshair_time(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * @returns {string}
     */
    cursor() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_cursor(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Real per-price delta & volume coverage for active profiles:
     * `{ vpvr: Coverage | null, sessionTpo: [{ start, ...Coverage }], frvp: [{ id, ...Coverage }] }`
     * where `Coverage` is `{ barsCovered, barsTotal, volumeCovered, volumeTotal, estimatedSource }`.
     * @returns {any}
     */
    delta_coverage() {
        const ret = wasm.chartengine_delta_coverage(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} x
     * @param {number} y
     */
    double_click(x, y) {
        wasm.chartengine_double_click(this.__wbg_ptr, x, y);
    }
    /**
     * Draw what changed since the last frame: the chart, the liquidation feed
     * over it, or both. Returns whether the chart was drawn.
     * @param {number} now
     * @returns {boolean}
     */
    draw(now) {
        const ret = wasm.chartengine_draw(this.__wbg_ptr, now);
        return ret !== 0;
    }
    /**
     * Draw the chart as it stands into `canvas` at `scale` the pixels, for a
     * picture to keep. The 2D renderer draws it: a still costs nothing to draw
     * slowly, and its pixels can be read back where a GPU canvas in a worker
     * cannot be counted on to hold them. `mark`: the muara mark in it, as a
     * picture passed on carries; a page of muara's own showing it leaves it out.
     * @param {OffscreenCanvas} shapes
     * @param {OffscreenCanvas} labels
     * @param {number} scale
     * @param {number} now
     * @param {boolean} mark
     */
    draw_into(shapes, labels, scale, now, mark) {
        const ret = wasm.chartengine_draw_into(this.__wbg_ptr, shapes, labels, scale, now, mark);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The time at the plot's right edge; undefined before there are bars.
     * @returns {number | undefined}
     */
    edge_time() {
        const ret = wasm.chartengine_edge_time(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * One footprint bar's facts by its open time, as JSON; empty where it has none.
     * @param {number} time
     * @returns {string}
     */
    footprint_bar(time) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_footprint_bar(this.__wbg_ptr, time);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @param {number} x
     * @param {number} y
     * @returns {string}
     */
    footprint_detail(x, y) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_footprint_detail(this.__wbg_ptr, x, y);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * The footprint side panel's signals and zones, as JSON; empty with no footprint.
     * @returns {string}
     */
    footprint_report() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_footprint_report(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @param {number} x
     * @param {number} y
     * @returns {string}
     */
    heatmap_matrix(x, y) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_heatmap_matrix(this.__wbg_ptr, x, y);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @param {number} layer
     * @param {boolean} screen_only
     * @returns {string}
     */
    heatmap_stats(layer, screen_only) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_heatmap_stats(this.__wbg_ptr, layer, screen_only);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * The formulas still on the chart, comma-separated ids: the rest are let go.
     * @param {string} ids
     */
    keep_formulas(ids) {
        const ptr0 = passStringToWasm0(ids, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_keep_formulas(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {string} key
     * @returns {boolean}
     */
    key(key) {
        const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.chartengine_key(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
    /**
     * @returns {any}
     */
    legend() {
        const ret = wasm.chartengine_legend(this.__wbg_ptr);
        return ret;
    }
    /**
     * `flat` draws shapes with the 2D canvas even where WebGL2 is there — the
     * path older iPhones take, forced so it can be looked at anywhere.
     * @param {OffscreenCanvas} gl_canvas
     * @param {OffscreenCanvas} text_canvas
     * @param {OffscreenCanvas} feed_canvas
     * @param {string} tf
     * @param {boolean} flat
     */
    constructor(gl_canvas, text_canvas, feed_canvas, tf, flat) {
        const val2 = +flat;
        const ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.chartengine_new(gl_canvas, text_canvas, feed_canvas, ptr0, len0, val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        ChartEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Pins the liquidity heatmap's edge profile to the column at or before `time` (ms); 0, or the same column again, unpins.
     * @param {number} time
     */
    pin_book(time) {
        wasm.chartengine_pin_book(this.__wbg_ptr, time);
    }
    /**
     * @param {number} time
     */
    pin_view(time) {
        wasm.chartengine_pin_view(this.__wbg_ptr, time);
    }
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} button
     */
    pointer_down(x, y, button) {
        wasm.chartengine_pointer_down(this.__wbg_ptr, x, y, button);
    }
    /**
     * @param {number} x
     * @param {number} y
     */
    pointer_hold(x, y) {
        wasm.chartengine_pointer_hold(this.__wbg_ptr, x, y);
    }
    pointer_leave() {
        wasm.chartengine_pointer_leave(this.__wbg_ptr);
    }
    /**
     * @param {number} x
     * @param {number} y
     */
    pointer_move(x, y) {
        wasm.chartengine_pointer_move(this.__wbg_ptr, x, y);
    }
    /**
     * @param {number} x
     * @param {number} y
     */
    pointer_up(x, y) {
        wasm.chartengine_pointer_up(this.__wbg_ptr, x, y);
    }
    /**
     * @returns {number}
     */
    precision() {
        const ret = wasm.chartengine_precision(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * The price at a height on the chart's main pane: where a line dragged from the page lands.
     * @param {number} y
     * @returns {number}
     */
    price_at(y) {
        const ret = wasm.chartengine_price_at(this.__wbg_ptr, y);
        return ret;
    }
    /**
     * The market's live fills for the Big traders study, as `[time, price, coins, bought (1 or 0), …]`,
     * oldest first: joined into taker orders as they come. `fresh`: let go of the ones before first.
     * @param {Float64Array | number[]} flat
     * @param {boolean} fresh
     */
    push_big_fills(flat, fresh) {
        const val2 = +fresh;
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_push_big_fills(this.__wbg_ptr, ptr0, len0, val2);
    }
    /**
     * One liquidation to ping beside the candles: `at` is when it reached us.
     * @param {number} usd
     * @param {boolean} long
     * @param {number} mark
     * @param {number} at
     */
    push_liquidation(usd, long, mark, at) {
        wasm.chartengine_push_liquidation(this.__wbg_ptr, usd, long, mark, at);
    }
    /**
     * Push one live full-book depth snapshot for wall tracking: flat `[p0, q0, p1, q1, ...]` in coins.
     * @param {number} t_ms
     * @param {Float64Array | number[]} bids
     * @param {Float64Array | number[]} asks
     */
    push_live_depth(t_ms, bids, asks) {
        const val3 = +t_ms;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF64ToWasm0(bids, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(asks, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_push_live_depth(this.__wbg_ptr, val3, ptr0, len0, ptr1, len1);
    }
    /**
     * Live trades for the tape, as `[time_ms, price, qty, buy (1 the taker bought, 0 sold), …]`, oldest
     * first; qty in coins. A trade with any other side value (or a time that is not finite) is skipped. They go into the footprint's rows at once, so the footprint, the visible,
     * session and fixed range profiles and the forming bar's delta read them on the next frame. A
     * trade before the join (`set_trade_join`, else the first trade ever pushed) is the history's and
     * is left out. Nothing tells one trade from another: push each once. The candle itself (price,
     * volume) still comes from `set_live`.
     * @param {Float64Array | number[]} flat
     */
    push_trades(flat) {
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_push_trades(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * What draws the shapes: `webgl2`, or `2d` where a worker has no WebGL2.
     * @returns {string}
     */
    renderer() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.chartengine_renderer(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    reset_view() {
        wasm.chartengine_reset_view(this.__wbg_ptr);
    }
    /**
     * @param {number} width
     * @param {number} height
     * @param {number} dpr
     */
    resize(width, height, dpr) {
        wasm.chartengine_resize(this.__wbg_ptr, width, height, dpr);
    }
    /**
     * The shapes' GPU context is back after the browser took it away: made
     * ready again, and the chart drawn anew on the next frame.
     */
    restore_gpu() {
        const ret = wasm.chartengine_restore_gpu(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @returns {number}
     */
    right_room() {
        const ret = wasm.chartengine_right_room(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} price
     * @param {string} side
     */
    select_wall(price, side) {
        const val2 = +price;
        const ptr0 = passStringToWasm0(side, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_select_wall(this.__wbg_ptr, val2, ptr0, len0);
    }
    /**
     * The market's active price alerts, as `[id, price, id, price, …]`.
     * `[id, price, rgba, dash, width, …]`: see `alert_lines`.
     * @param {Float64Array | number[]} flat
     */
    set_alerts(flat) {
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_alerts(this.__wbg_ptr, ptr0, len0);
    }
    set_auto_scale() {
        wasm.chartengine_set_auto_scale(this.__wbg_ptr);
    }
    /**
     * The large trades for the Big traders study, as `[time, price, qty, buy (1 or 0), trades, …]`, oldest first.
     * @param {Float64Array | number[]} flat
     */
    set_big_trades(flat) {
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_big_trades(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Packed columns: `[time_ms, count, p0, usd0, p1, usd1, ...]` per column.
     * @param {number} step
     * @param {Float64Array | number[]} cols_flat
     * @param {string} symbol
     */
    set_book_heatmap(step, cols_flat, symbol) {
        const val3 = +step;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF64ToWasm0(cols_flat, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(symbol, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_book_heatmap(this.__wbg_ptr, val3, ptr0, len0, ptr1, len1);
    }
    /**
     * Replace per-column book mids for history heatmap columns: flat `[t0, mid0, t1, mid1, ...]`; empty clears.
     * @param {Float64Array | number[]} flat
     */
    set_book_heatmap_mids(flat) {
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_book_heatmap_mids(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Volume by price, flat: for each bar, its time, how many levels follow,
     * the most and least its delta reached, then each level as price, coins
     * bought, coins sold. One array rather than a tree of objects, because a
     * busy screen is fifty thousand numbers. `fitted`: the rows join as the
     * chart zooms out, rather than each covering `grid` as the reader set it.
     * Volume Bubble Delta's own bins, flattened as for `set_footprint`, each row `bin` wide.
     * @param {Float64Array | number[]} flat
     * @param {number} bin
     */
    set_bubble_bins(flat, bin) {
        const val2 = +bin;
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_bubble_bins(this.__wbg_ptr, ptr0, len0, val2);
    }
    /**
     * `set_trade_join` for the bins of `set_bubble_bins`, which are fetched apart from the footprint:
     * call with the time those bins were read, after they are set.
     * @param {number} time_ms
     */
    set_bubble_join(time_ms) {
        wasm.chartengine_set_bubble_join(this.__wbg_ptr, time_ms);
    }
    /**
     * @param {Float64Array | number[]} time
     * @param {Float64Array | number[]} open
     * @param {Float64Array | number[]} high
     * @param {Float64Array | number[]} low
     * @param {Float64Array | number[]} close
     * @param {Float64Array | number[]} volume
     * @param {Float64Array | number[]} buy
     */
    set_candles(time, open, high, low, close, volume, buy) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6;
        try {
            ptr0 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(open, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
            ptr5 = passArrayF64ToWasm0(volume, wasm.__wbindgen_malloc);
            len5 = WASM_VECTOR_LEN;
            ptr6 = passArrayF64ToWasm0(buy, wasm.__wbindgen_malloc);
            len6 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr6) { wasm.__wbindgen_free(ptr6, len6 * 8, 8); }
            if (ptr5) { wasm.__wbindgen_free(ptr5, len5 * 8, 8); }
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_candles(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6);
    }
    /**
     * @param {boolean} ctrl
     */
    set_ctrl(ctrl) {
        wasm.chartengine_set_ctrl(this.__wbg_ptr, ctrl);
    }
    /**
     * The daily bars the chart's own were folded from, for key levels that open
     * inside a bar longer than a day. Empty clears them.
     * @param {Float64Array | number[]} time
     * @param {Float64Array | number[]} open
     * @param {Float64Array | number[]} high
     * @param {Float64Array | number[]} low
     * @param {Float64Array | number[]} close
     */
    set_days(time, open, high, low, close) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(open, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_days(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    }
    /**
     * `[{id, kind, points: [{time, price}], label, style: {key: string}}]`.
     * @param {Array<any>} list
     */
    set_drawings(list) {
        wasm.chartengine_set_drawings(this.__wbg_ptr, list);
    }
    /**
     * Scrolled so the right edge is where another chart of the layout has its own.
     * @param {number} time
     */
    set_edge_time(time) {
        wasm.chartengine_set_edge_time(this.__wbg_ptr, time);
    }
    /**
     * @param {string} kind
     * @param {Float64Array | number[]} time
     * @param {Float64Array | number[]} primary
     * @param {Float64Array | number[]} secondary
     * @param {string} fallback
     */
    set_external_series(kind, time, primary, secondary, fallback) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(primary, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(secondary, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(fallback, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.chartengine_set_external_series(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    }
    /**
     * Minutes whose taker flow ran hard, as `[at, price, usd, …]`, oldest first.
     * @param {Float64Array | number[]} flat
     */
    set_flow(flat) {
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_flow(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {string} raw
     */
    set_footprint_config(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_footprint_config(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Only the bars from the first that differs from the last call are read again.
     * @param {Float64Array | number[]} flat
     * @param {number} grid
     * @param {boolean} fitted
     */
    set_footprint(flat, grid, fitted) {
        const val2 = +grid;
        const val3 = +fitted;
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_footprint(this.__wbg_ptr, ptr0, len0, val2, val3);
    }
    /**
     * Extended history + live footprint packer: a bar as `[time, count, max_delta,
     * min_delta, row_height]` (row height 0 where unknown), then 7 numbers per
     * level `[price, buy, sell, buy_usd, sell_usd, buy_cnt, sell_cnt]`.
     * @param {Float64Array | number[]} flat
     * @param {number} grid
     * @param {boolean} fitted
     */
    set_footprint_ext(flat, grid, fitted) {
        const val2 = +grid;
        const val3 = +fitted;
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_footprint_ext(this.__wbg_ptr, ptr0, len0, val2, val3);
    }
    /**
     * `mode;valueArea;stats;profile;tableRow;signals;nakedPoc` — the mode by name, then 0 or 1, then a row's height, then CoinGlass signals & naked POC.
     * @param {string} raw
     */
    set_footprint_options(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_footprint_options(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {boolean} shown
     */
    set_footprint_shown(shown) {
        wasm.chartengine_set_footprint_shown(this.__wbg_ptr, shown);
    }
    /**
     * A formula's lines, fills and marks from the formula module, a bar each of the chart's closed bars, and with `live` the forming one.
     * @param {string} id
     * @param {string} label
     * @param {string} meta
     * @param {Float64Array | number[]} values
     * @param {boolean} live
     */
    set_formula(id, label, meta, values, live) {
        const val5 = +live;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(label, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(meta, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(values, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.chartengine_set_formula(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, val5);
    }
    /**
     * Pass 1m klines, 5m klines, and CoinGlass 5m order-flow buckets into the
     * Fixed Range Volume Profile engine (`vprofile`).
     * @param {Float64Array | number[]} k1_time
     * @param {Float64Array | number[]} k1_high
     * @param {Float64Array | number[]} k1_low
     * @param {Float64Array | number[]} k1_close
     * @param {Float64Array | number[]} k1_vol
     * @param {Float64Array | number[]} k1_buy
     * @param {Float64Array | number[]} k5_time
     * @param {Float64Array | number[]} k5_high
     * @param {Float64Array | number[]} k5_low
     * @param {Float64Array | number[]} k5_close
     * @param {Float64Array | number[]} k5_vol
     * @param {Float64Array | number[]} k5_buy
     * @param {Float64Array | number[]} flow_flat
     */
    set_frvp_feed(k1_time, k1_high, k1_low, k1_close, k1_vol, k1_buy, k5_time, k5_high, k5_low, k5_close, k5_vol, k5_buy, flow_flat) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6, ptr7, len7, ptr8, len8, ptr9, len9, ptr10, len10, ptr11, len11, ptr12, len12;
        try {
            ptr0 = passArrayF64ToWasm0(k1_time, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(k1_high, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(k1_low, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(k1_close, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArrayF64ToWasm0(k1_vol, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
            ptr5 = passArrayF64ToWasm0(k1_buy, wasm.__wbindgen_malloc);
            len5 = WASM_VECTOR_LEN;
            ptr6 = passArrayF64ToWasm0(k5_time, wasm.__wbindgen_malloc);
            len6 = WASM_VECTOR_LEN;
            ptr7 = passArrayF64ToWasm0(k5_high, wasm.__wbindgen_malloc);
            len7 = WASM_VECTOR_LEN;
            ptr8 = passArrayF64ToWasm0(k5_low, wasm.__wbindgen_malloc);
            len8 = WASM_VECTOR_LEN;
            ptr9 = passArrayF64ToWasm0(k5_close, wasm.__wbindgen_malloc);
            len9 = WASM_VECTOR_LEN;
            ptr10 = passArrayF64ToWasm0(k5_vol, wasm.__wbindgen_malloc);
            len10 = WASM_VECTOR_LEN;
            ptr11 = passArrayF64ToWasm0(k5_buy, wasm.__wbindgen_malloc);
            len11 = WASM_VECTOR_LEN;
            ptr12 = passArrayF64ToWasm0(flow_flat, wasm.__wbindgen_malloc);
            len12 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr12) { wasm.__wbindgen_free(ptr12, len12 * 8, 8); }
            if (ptr11) { wasm.__wbindgen_free(ptr11, len11 * 8, 8); }
            if (ptr10) { wasm.__wbindgen_free(ptr10, len10 * 8, 8); }
            if (ptr9) { wasm.__wbindgen_free(ptr9, len9 * 8, 8); }
            if (ptr8) { wasm.__wbindgen_free(ptr8, len8 * 8, 8); }
            if (ptr7) { wasm.__wbindgen_free(ptr7, len7 * 8, 8); }
            if (ptr6) { wasm.__wbindgen_free(ptr6, len6 * 8, 8); }
            if (ptr5) { wasm.__wbindgen_free(ptr5, len5 * 8, 8); }
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_frvp_feed(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6, ptr7, len7, ptr8, len8, ptr9, len9, ptr10, len10, ptr11, len11, ptr12, len12);
    }
    /**
     * @param {string} raw
     */
    set_gex(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_gex(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {string} raw
     */
    set_hidden(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_hidden(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * VWAP levels' hourly bars, or with `daily` their daily ones.
     * @param {boolean} daily
     * @param {Float64Array | number[]} time
     * @param {Float64Array | number[]} open
     * @param {Float64Array | number[]} high
     * @param {Float64Array | number[]} low
     * @param {Float64Array | number[]} close
     * @param {Float64Array | number[]} volume
     */
    set_level_bars(daily, time, open, high, low, close, volume) {
        const val7 = +daily;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5;
        try {
            ptr0 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(open, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
            ptr5 = passArrayF64ToWasm0(volume, wasm.__wbindgen_malloc);
            len5 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr5) { wasm.__wbindgen_free(ptr5, len5 * 8, 8); }
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_level_bars(this.__wbg_ptr, val7, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5);
    }
    /**
     * Another chart's crosshair time, drawn here; undefined takes it away.
     * @param {number | null} [time]
     */
    set_linked_crosshair(time) {
        wasm.chartengine_set_linked_crosshair(this.__wbg_ptr, !isLikeNone(time), isLikeNone(time) ? 0 : time);
    }
    /**
     * @param {Float64Array | number[]} times
     * @param {Float64Array | number[]} prices
     * @param {number} step
     * @param {Float64Array | number[]} cells_flat
     */
    set_liq_heatmap(times, prices, step, cells_flat) {
        const val4 = +step;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passArrayF64ToWasm0(times, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(prices, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(cells_flat, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_liq_heatmap(this.__wbg_ptr, ptr0, len0, ptr1, len1, val4, ptr2, len2);
    }
    /**
     * Packed live order book levels `[p0, qty0, p1, qty1, ...]` in coins, with native tick and nearer-side reach share.
     * @param {number} tick
     * @param {number} reach
     * @param {Float64Array | number[]} flat
     */
    set_live_book(tick, reach, flat) {
        const val2 = +tick;
        const val3 = +reach;
        const ptr0 = passArrayF64ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_live_book(this.__wbg_ptr, val2, val3, ptr0, len0);
    }
    /**
     * The forming bar with its buyers unknown: they are read off its footprint row, else estimated.
     * @param {number} open_time
     * @param {number} open
     * @param {number} high
     * @param {number} low
     * @param {number} close
     * @param {number} volume
     */
    set_live(open_time, open, high, low, close, volume) {
        wasm.chartengine_set_live(this.__wbg_ptr, open_time, open, high, low, close, volume);
    }
    /**
     * The forming bar with what market buyers took of its volume; below 0 where unknown.
     * @param {number} open_time
     * @param {number} open
     * @param {number} high
     * @param {number} low
     * @param {number} close
     * @param {number} volume
     * @param {number} taker_buy
     */
    set_live_taker(open_time, open, high, low, close, volume, taker_buy) {
        wasm.chartengine_set_live_taker(this.__wbg_ptr, open_time, open, high, low, close, volume, taker_buy);
    }
    /**
     * Another market's candles are on the way: hold what is drawn, dimmed.
     * @param {boolean} loading
     */
    set_loading(loading) {
        wasm.chartengine_set_loading(this.__wbg_ptr, loading);
    }
    /**
     * @param {boolean} log
     */
    set_log_scale(log) {
        wasm.chartengine_set_log_scale(this.__wbg_ptr, log);
    }
    /**
     * `off`, `weak` or `strong`.
     * @param {string} mode
     */
    set_magnet(mode) {
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_magnet(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Exchange `index`'s mark, drawn on the feed rows of hits from there.
     * @param {number} index
     * @param {number} box_size
     * @param {string} spec
     */
    set_mark(index, box_size, spec) {
        const val2 = +index;
        const val3 = +box_size;
        const ptr0 = passStringToWasm0(spec, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_mark(this.__wbg_ptr, val2, val3, ptr0, len0);
    }
    /**
     * @param {string} message
     */
    set_message(message) {
        const ptr0 = passStringToWasm0(message, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_message(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Summed open interest from the server: candles of one step, oldest first.
     * @param {Float64Array | number[]} time
     * @param {Float64Array | number[]} open
     * @param {Float64Array | number[]} high
     * @param {Float64Array | number[]} low
     * @param {Float64Array | number[]} close
     */
    set_open_interest(time, open, high, low, close) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(open, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        wasm.chartengine_set_open_interest(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    }
    /**
     * The page draws the mark over this chart; a capture still paints its own.
     * @param {boolean} on
     */
    set_page_mark(on) {
        wasm.chartengine_set_page_mark(this.__wbg_ptr, on);
    }
    /**
     * @param {string} raw
     */
    set_pane_weights(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_pane_weights(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * RSI and Stoch RSI in one pane, or each in its own.
     * @param {boolean} apart
     */
    set_pct_apart(apart) {
        wasm.chartengine_set_pct_apart(this.__wbg_ptr, apart);
    }
    /**
     * Negative clears the override.
     * @param {number} decimals
     */
    set_price_decimals(decimals) {
        wasm.chartengine_set_price_decimals(this.__wbg_ptr, decimals);
    }
    /**
     * The exchange's own price step for the market, 0 where unknown: the Big traders study rounds an
     * order's price to it and widens a zone by it, as the reference does.
     * @param {number} tick
     */
    set_price_tick(tick) {
        wasm.chartengine_set_price_tick(this.__wbg_ptr, tick);
    }
    /**
     * @param {boolean} on
     */
    set_replay(on) {
        wasm.chartengine_set_replay(this.__wbg_ptr, on);
    }
    /**
     * NaN clears the selection.
     * @param {number} id
     */
    set_selected(id) {
        wasm.chartengine_set_selected(this.__wbg_ptr, id);
    }
    /**
     * @param {boolean} shift
     */
    set_shift(shift) {
        wasm.chartengine_set_shift(this.__wbg_ptr, shift);
    }
    /**
     * @param {string} raw
     */
    set_studies(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_studies(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {string} raw
     */
    set_styles(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_styles(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {string} key
     * @param {string} value
     * @returns {boolean}
     */
    set_theme_value(key, value) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(value, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.chartengine_set_theme_value(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return ret !== 0;
    }
    /**
     * @param {string} tf
     */
    set_timeframe(tf) {
        const ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.chartengine_set_timeframe(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * An empty string selects the pointer; `style` is what the new drawing will get.
     * @param {string} tool
     * @param {any} tool_style
     */
    set_tool(tool, tool_style) {
        const ptr0 = passStringToWasm0(tool, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_tool(this.__wbg_ptr, ptr0, len0, tool_style);
    }
    /**
     * The press under way is a finger's: alerts wait for a hold.
     * @param {boolean} touch
     */
    set_touch(touch) {
        wasm.chartengine_set_touch(this.__wbg_ptr, touch);
    }
    /**
     * `1d`, `1w`, `1M`, `asia`, `london`, `ny`, `intraday` or `custom` draws
     * TPO profiles of that period; empty, candles.
     * @param {string} raw
     */
    set_tpo(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_tpo(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Profiles expanded, merged and split by hand, as `e=t,t;m=t;s=t`.
     * @param {string} raw
     */
    set_tpo_edits(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_tpo_edits(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * TPO options as `key=value;key=value`, named as MMT names them.
     * @param {string} raw
     */
    set_tpo_settings(raw) {
        const ptr0 = passStringToWasm0(raw, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.chartengine_set_tpo_settings(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The footprint history covers every trade before `time_ms`. Call with the time the history was
     * read (never earlier than the trade stream began), after its rows are set; again after each read
     * and after the stream reconnects. A bar the tape holds is let go (all of it once closed, else its
     * trades before `time_ms`) only where a row new or holding more volume was set for it since the
     * last call; otherwise the tape keeps it. The join moves forward only. It does not touch the
     * bubbles' own bins: see `set_bubble_join`.
     * @param {number} time_ms
     */
    set_trade_join(time_ms) {
        wasm.chartengine_set_trade_join(this.__wbg_ptr, time_ms);
    }
    /**
     * The reader's time zone, as minutes east of UTC.
     * @param {number} minutes
     */
    set_utc_offset(minutes) {
        wasm.chartengine_set_utc_offset(this.__wbg_ptr, minutes);
    }
    show_newest() {
        wasm.chartengine_show_newest(this.__wbg_ptr);
    }
    /**
     * NaN shows every bar.
     * @param {number} days
     */
    show_range(days) {
        wasm.chartengine_show_range(this.__wbg_ptr, days);
    }
    /**
     * The bars from `from` to `to`, in ms, fill the plot.
     * @param {number} from
     * @param {number} to
     */
    show_span(from, to) {
        wasm.chartengine_show_span(this.__wbg_ptr, from, to);
    }
    /**
     * @returns {Array<any>}
     */
    studies() {
        const ret = wasm.chartengine_studies(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Array<any>}
     */
    take_events() {
        const ret = wasm.chartengine_take_events(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    visible_from() {
        const ret = wasm.chartengine_visible_from(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} dx
     * @param {number} dy
     * @returns {boolean}
     */
    wheel(x, y, dx, dy) {
        const ret = wasm.chartengine_wheel(this.__wbg_ptr, x, y, dx, dy);
        return ret !== 0;
    }
}
if (Symbol.dispose) ChartEngine.prototype[Symbol.dispose] = ChartEngine.prototype.free;

/**
 * The forming bar for one market and interval.
 */
export class LiveFeedEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        LiveFeedEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_livefeedengine_free(ptr, 0);
    }
    /**
     * @param {number} open_time
     * @param {number} open
     * @param {number} high
     * @param {number} low
     * @param {number} close
     * @param {number} volume
     * @param {number} last_trade_id
     * @param {boolean} closed
     * @returns {boolean}
     */
    apply_kline(open_time, open, high, low, close, volume, last_trade_id, closed) {
        const ret = wasm.livefeedengine_apply_kline(this.__wbg_ptr, open_time, open, high, low, close, volume, last_trade_id, closed);
        return ret !== 0;
    }
    /**
     * `apply_kline` with what market buyers took of the volume; below 0 where the stream does not say.
     * @param {number} open_time
     * @param {number} open
     * @param {number} high
     * @param {number} low
     * @param {number} close
     * @param {number} volume
     * @param {number} last_trade_id
     * @param {boolean} closed
     * @param {number} taker_buy
     * @returns {boolean}
     */
    apply_kline_taker(open_time, open, high, low, close, volume, last_trade_id, closed, taker_buy) {
        const ret = wasm.livefeedengine_apply_kline_taker(this.__wbg_ptr, open_time, open, high, low, close, volume, last_trade_id, closed, taker_buy);
        return ret !== 0;
    }
    /**
     * @param {number} time
     * @param {number} price
     * @param {number} qty
     * @param {number} last_trade_id
     * @returns {boolean}
     */
    apply_trade(time, price, qty, last_trade_id) {
        const ret = wasm.livefeedengine_apply_trade(this.__wbg_ptr, time, price, qty, last_trade_id);
        return ret !== 0;
    }
    /**
     * `apply_trade` for a trade whose taker bought (`buy`) or sold, keeping the bar's buyers.
     * @param {number} time
     * @param {number} price
     * @param {number} qty
     * @param {boolean} buy
     * @param {number} last_trade_id
     * @returns {boolean}
     */
    apply_trade_side(time, price, qty, buy, last_trade_id) {
        const ret = wasm.livefeedengine_apply_trade_side(this.__wbg_ptr, time, price, qty, buy, last_trade_id);
        return ret !== 0;
    }
    /**
     * `{time, open, high, low, close, volume, buy, closed}` or null; `buy` is -1 where unknown.
     * @returns {any}
     */
    bar() {
        const ret = wasm.livefeedengine_bar(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {string} tf
     */
    constructor(tf) {
        const ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.livefeedengine_new(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        LiveFeedEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
}
if (Symbol.dispose) LiveFeedEngine.prototype[Symbol.dispose] = LiveFeedEngine.prototype.free;

/**
 * Where the chart bar holding `t` opens: a 2D bar on even days from the
 * epoch, a 2W one on every other Monday, a 3M one on the quarter.
 * @param {string} tf
 * @param {number} t
 * @returns {number}
 */
export function bar_start(tf, t) {
    const val2 = +t;
    const ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.bar_start(ptr0, len0, val2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0];
}

/**
 * A `.tdc` payload (already inflated) as `{interval, time, open, high, low, close, volume}`.
 * @param {Uint8Array | number[]} bytes
 * @returns {object}
 */
export function decode_partition(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.decode_partition(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Fold candles into a chart timeframe, dropping a bucket that has not closed.
 * @param {string} tf
 * @param {Float64Array | number[]} time
 * @param {Float64Array | number[]} open
 * @param {Float64Array | number[]} high
 * @param {Float64Array | number[]} low
 * @param {Float64Array | number[]} close
 * @param {Float64Array | number[]} volume
 * @param {Float64Array | number[]} buy
 * @param {number} now
 * @returns {object}
 */
export function fold_candles(tf, time, open, high, low, close, volume, buy, now) {
    const val9 = +now;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6, ptr7, len7;
    try {
        ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passArrayF64ToWasm0(open, wasm.__wbindgen_malloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
        len3 = WASM_VECTOR_LEN;
        ptr4 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
        len4 = WASM_VECTOR_LEN;
        ptr5 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
        len5 = WASM_VECTOR_LEN;
        ptr6 = passArrayF64ToWasm0(volume, wasm.__wbindgen_malloc);
        len6 = WASM_VECTOR_LEN;
        ptr7 = passArrayF64ToWasm0(buy, wasm.__wbindgen_malloc);
        len7 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr7) { wasm.__wbindgen_free(ptr7, len7 * 8, 8); }
        if (ptr6) { wasm.__wbindgen_free(ptr6, len6 * 8, 8); }
        if (ptr5) { wasm.__wbindgen_free(ptr5, len5 * 8, 8); }
        if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.fold_candles(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6, ptr7, len7, val9);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Indicator values on the last closed bar, and the prior session's profile
 * levels built from `src_*` candles at the profile's source interval.
 * @param {string} tf
 * @param {Float64Array | number[]} time
 * @param {Float64Array | number[]} open
 * @param {Float64Array | number[]} high
 * @param {Float64Array | number[]} low
 * @param {Float64Array | number[]} close
 * @param {Float64Array | number[]} volume
 * @param {Float64Array | number[]} src_time
 * @param {Float64Array | number[]} src_open
 * @param {Float64Array | number[]} src_high
 * @param {Float64Array | number[]} src_low
 * @param {Float64Array | number[]} src_close
 * @param {Float64Array | number[]} src_volume
 * @param {string} basis
 * @returns {any}
 */
export function indicator_values(tf, time, open, high, low, close, volume, src_time, src_open, src_high, src_low, src_close, src_volume, basis) {
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6, ptr7, len7, ptr8, len8, ptr9, len9, ptr10, len10, ptr11, len11, ptr12, len12, ptr13, len13;
    try {
        ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passArrayF64ToWasm0(open, wasm.__wbindgen_malloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
        len3 = WASM_VECTOR_LEN;
        ptr4 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
        len4 = WASM_VECTOR_LEN;
        ptr5 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
        len5 = WASM_VECTOR_LEN;
        ptr6 = passArrayF64ToWasm0(volume, wasm.__wbindgen_malloc);
        len6 = WASM_VECTOR_LEN;
        ptr7 = passArrayF64ToWasm0(src_time, wasm.__wbindgen_malloc);
        len7 = WASM_VECTOR_LEN;
        ptr8 = passArrayF64ToWasm0(src_open, wasm.__wbindgen_malloc);
        len8 = WASM_VECTOR_LEN;
        ptr9 = passArrayF64ToWasm0(src_high, wasm.__wbindgen_malloc);
        len9 = WASM_VECTOR_LEN;
        ptr10 = passArrayF64ToWasm0(src_low, wasm.__wbindgen_malloc);
        len10 = WASM_VECTOR_LEN;
        ptr11 = passArrayF64ToWasm0(src_close, wasm.__wbindgen_malloc);
        len11 = WASM_VECTOR_LEN;
        ptr12 = passArrayF64ToWasm0(src_volume, wasm.__wbindgen_malloc);
        len12 = WASM_VECTOR_LEN;
        ptr13 = passStringToWasm0(basis, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len13 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr13) { wasm.__wbindgen_free(ptr13, len13 * 1, 1); }
        if (ptr12) { wasm.__wbindgen_free(ptr12, len12 * 8, 8); }
        if (ptr11) { wasm.__wbindgen_free(ptr11, len11 * 8, 8); }
        if (ptr10) { wasm.__wbindgen_free(ptr10, len10 * 8, 8); }
        if (ptr9) { wasm.__wbindgen_free(ptr9, len9 * 8, 8); }
        if (ptr8) { wasm.__wbindgen_free(ptr8, len8 * 8, 8); }
        if (ptr7) { wasm.__wbindgen_free(ptr7, len7 * 8, 8); }
        if (ptr6) { wasm.__wbindgen_free(ptr6, len6 * 8, 8); }
        if (ptr5) { wasm.__wbindgen_free(ptr5, len5 * 8, 8); }
        if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 8, 8); }
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 8, 8); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.indicator_values(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, ptr6, len6, ptr7, len7, ptr8, len8, ptr9, len9, ptr10, len10, ptr11, len11, ptr12, len12, ptr13, len13);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * The session a timeframe's profile describes and the interval it is built from.
 * @param {string} tf
 * @returns {any}
 */
export function profile_spec(tf) {
    const ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.profile_spec(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

export function start() {
    wasm.start();
}

/**
 * @returns {Array<any>}
 */
export function study_catalog() {
    const ret = wasm.study_catalog();
    return ret;
}

/**
 * A market's technical rating over bars oldest first, as JSON
 * (`muara_core::rating::technical`); empty under sixty bars.
 * @param {Float64Array | number[]} high
 * @param {Float64Array | number[]} low
 * @param {Float64Array | number[]} close
 * @returns {string}
 */
export function symbol_rating(high, low, close) {
    let deferred4_0;
    let deferred4_1;
    try {
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passArrayF64ToWasm0(high, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(low, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        const ret = wasm.symbol_rating(ptr0, len0, ptr1, len1, ptr2, len2);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

/**
 * Percent returns over 1W, 1M, 3M, 6M, YTD and 1Y from daily bars, NaN where no bar is that old.
 * @param {Float64Array | number[]} time
 * @param {Float64Array | number[]} close
 * @returns {Float64Array}
 */
export function symbol_returns(time, close) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArrayF64ToWasm0(time, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayF64ToWasm0(close, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
        throw e;
    }
    const ret = wasm.symbol_returns(ptr0, len0, ptr1, len1);
    var v3 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
    return v3;
}

/**
 * Where a timeframe's bars come from: `{interval, group, base, live, barMs, baseMs}`.
 * @param {string} tf
 * @returns {object}
 */
export function timeframe_info(tf) {
    const ptr0 = passStringToWasm0(tf, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.timeframe_info(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * @returns {Array<any>}
 */
export function timeframes() {
    const ret = wasm.timeframes();
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_boolean_get_0000000000000001: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_is_null_0000000000000002: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_object_0000000000000003: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_undefined_0000000000000004: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_number_get_0000000000000005: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_0000000000000006: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_0000000000000007: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_activeTexture_0000000000000008: function(arg0, arg1) {
            arg0.activeTexture(arg1 >>> 0);
        },
        __wbg_attachShader_0000000000000009: function(arg0, arg1, arg2) {
            arg0.attachShader(arg1, arg2);
        },
        __wbg_beginPath_000000000000000a: function(arg0) {
            arg0.beginPath();
        },
        __wbg_bindBuffer_000000000000000b: function(arg0, arg1, arg2) {
            arg0.bindBuffer(arg1 >>> 0, arg2);
        },
        __wbg_bindTexture_000000000000000c: function(arg0, arg1, arg2) {
            arg0.bindTexture(arg1 >>> 0, arg2);
        },
        __wbg_bindVertexArray_000000000000000d: function(arg0, arg1) {
            arg0.bindVertexArray(arg1);
        },
        __wbg_blendFuncSeparate_000000000000000e: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.blendFuncSeparate(arg1 >>> 0, arg2 >>> 0, arg3 >>> 0, arg4 >>> 0);
        },
        __wbg_bufferData_000000000000000f: function(arg0, arg1, arg2, arg3) {
            arg0.bufferData(arg1 >>> 0, arg2, arg3 >>> 0);
        },
        __wbg_bufferSubData_0000000000000010: function(arg0, arg1, arg2, arg3) {
            arg0.bufferSubData(arg1 >>> 0, arg2, arg3);
        },
        __wbg_clearColor_0000000000000011: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.clearColor(arg1, arg2, arg3, arg4);
        },
        __wbg_clearRect_0000000000000012: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.clearRect(arg1, arg2, arg3, arg4);
        },
        __wbg_clear_0000000000000013: function(arg0, arg1) {
            arg0.clear(arg1 >>> 0);
        },
        __wbg_clip_0000000000000014: function(arg0) {
            arg0.clip();
        },
        __wbg_closePath_0000000000000015: function(arg0) {
            arg0.closePath();
        },
        __wbg_compileShader_0000000000000016: function(arg0, arg1) {
            arg0.compileShader(arg1);
        },
        __wbg_createBuffer_0000000000000017: function(arg0) {
            const ret = arg0.createBuffer();
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_createProgram_0000000000000018: function(arg0) {
            const ret = arg0.createProgram();
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_createShader_0000000000000019: function(arg0, arg1) {
            const ret = arg0.createShader(arg1 >>> 0);
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_createTexture_000000000000001a: function(arg0) {
            const ret = arg0.createTexture();
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_createVertexArray_000000000000001b: function(arg0) {
            const ret = arg0.createVertexArray();
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_disable_000000000000001c: function(arg0, arg1) {
            arg0.disable(arg1 >>> 0);
        },
        __wbg_drawArrays_000000000000001d: function(arg0, arg1, arg2, arg3) {
            arg0.drawArrays(arg1 >>> 0, arg2, arg3);
        },
        __wbg_drawImage_000000000000001e: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5) {
            arg0.drawImage(arg1, arg2, arg3, arg4, arg5);
        }, arguments); },
        __wbg_enableVertexAttribArray_000000000000001f: function(arg0, arg1) {
            arg0.enableVertexAttribArray(arg1 >>> 0);
        },
        __wbg_enable_0000000000000020: function(arg0, arg1) {
            arg0.enable(arg1 >>> 0);
        },
        __wbg_entries_0000000000000021: function(arg0) {
            const ret = Object.entries(arg0);
            return ret;
        },
        __wbg_error_0000000000000022: function(arg0) {
            console.error(arg0);
        },
        __wbg_fillRect_0000000000000023: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.fillRect(arg1, arg2, arg3, arg4);
        },
        __wbg_fillText_0000000000000024: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            arg0.fillText(getStringFromWasm0(arg1, arg2), arg3, arg4);
        }, arguments); },
        __wbg_fill_0000000000000025: function(arg0, arg1) {
            arg0.fill(arg1);
        },
        __wbg_fill_0000000000000026: function(arg0) {
            arg0.fill();
        },
        __wbg_from_0000000000000027: function(arg0) {
            const ret = Array.from(arg0);
            return ret;
        },
        __wbg_getContext_0000000000000028: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.getContext(getStringFromWasm0(arg1, arg2));
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        }, arguments); },
        __wbg_getContext_0000000000000029: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            const ret = arg0.getContext(getStringFromWasm0(arg1, arg2), arg3);
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        }, arguments); },
        __wbg_getExtension_000000000000002a: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.getExtension(getStringFromWasm0(arg1, arg2));
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        }, arguments); },
        __wbg_getProgramInfoLog_000000000000002b: function(arg0, arg1, arg2) {
            const ret = arg1.getProgramInfoLog(arg2);
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_getProgramParameter_000000000000002c: function(arg0, arg1, arg2) {
            const ret = arg0.getProgramParameter(arg1, arg2 >>> 0);
            return ret;
        },
        __wbg_getShaderInfoLog_000000000000002d: function(arg0, arg1, arg2) {
            const ret = arg1.getShaderInfoLog(arg2);
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_getShaderParameter_000000000000002e: function(arg0, arg1, arg2) {
            const ret = arg0.getShaderParameter(arg1, arg2 >>> 0);
            return ret;
        },
        __wbg_getUniformLocation_000000000000002f: function(arg0, arg1, arg2, arg3) {
            const ret = arg0.getUniformLocation(arg1, getStringFromWasm0(arg2, arg3));
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_get_0000000000000030: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_0000000000000031: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_unchecked_0000000000000032: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_height_0000000000000033: function(arg0) {
            const ret = arg0.height;
            return ret;
        },
        __wbg_instanceof_OffscreenCanvasRenderingContext2d_0000000000000034: function(arg0) {
            let result;
            try {
                result = arg0 instanceof OffscreenCanvasRenderingContext2D;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_WebGl2RenderingContext_0000000000000035: function(arg0) {
            let result;
            try {
                result = arg0 instanceof WebGL2RenderingContext;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_isContextLost_0000000000000036: function(arg0) {
            const ret = arg0.isContextLost();
            return ret;
        },
        __wbg_length_0000000000000037: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_lineTo_0000000000000038: function(arg0, arg1, arg2) {
            arg0.lineTo(arg1, arg2);
        },
        __wbg_linkProgram_0000000000000039: function(arg0, arg1) {
            arg0.linkProgram(arg1);
        },
        __wbg_loseContext_000000000000003a: function(arg0) {
            arg0.loseContext();
        },
        __wbg_measureText_000000000000003b: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.measureText(getStringFromWasm0(arg1, arg2));
            return ret;
        }, arguments); },
        __wbg_moveTo_000000000000003c: function(arg0, arg1, arg2) {
            arg0.moveTo(arg1, arg2);
        },
        __wbg_new_000000000000003d: function() { return handleError(function (arg0, arg1) {
            const ret = new OffscreenCanvas(arg0 >>> 0, arg1 >>> 0);
            return ret;
        }, arguments); },
        __wbg_new_000000000000003e: function() {
            const ret = new Array();
            return ret;
        },
        __wbg_new_000000000000003f: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_new_from_slice_0000000000000040: function(arg0, arg1) {
            const ret = new Float64Array(getArrayF64FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_with_path_string_0000000000000041: function() { return handleError(function (arg0, arg1) {
            const ret = new Path2D(getStringFromWasm0(arg0, arg1));
            return ret;
        }, arguments); },
        __wbg_new_with_u8_clamped_array_and_sh_0000000000000042: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            const ret = new ImageData(getClampedArrayU8FromWasm0(arg0, arg1), arg2 >>> 0, arg3 >>> 0);
            return ret;
        }, arguments); },
        __wbg_now_0000000000000043: function() {
            const ret = Date.now();
            return ret;
        },
        __wbg_pixelStorei_0000000000000044: function(arg0, arg1, arg2) {
            arg0.pixelStorei(arg1 >>> 0, arg2);
        },
        __wbg_push_0000000000000045: function(arg0, arg1) {
            const ret = arg0.push(arg1);
            return ret;
        },
        __wbg_putImageData_0000000000000046: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            arg0.putImageData(arg1, arg2, arg3);
        }, arguments); },
        __wbg_rect_0000000000000047: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.rect(arg1, arg2, arg3, arg4);
        },
        __wbg_restore_0000000000000048: function(arg0) {
            arg0.restore();
        },
        __wbg_save_0000000000000049: function(arg0) {
            arg0.save();
        },
        __wbg_scale_000000000000004a: function() { return handleError(function (arg0, arg1, arg2) {
            arg0.scale(arg1, arg2);
        }, arguments); },
        __wbg_scissor_000000000000004b: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.scissor(arg1, arg2, arg3, arg4);
        },
        __wbg_setTransform_000000000000004c: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
            arg0.setTransform(arg1, arg2, arg3, arg4, arg5, arg6);
        }, arguments); },
        __wbg_set_000000000000004d: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_set_fillStyle_000000000000004e: function(arg0, arg1, arg2) {
            arg0.fillStyle = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_font_000000000000004f: function(arg0, arg1, arg2) {
            arg0.font = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_globalAlpha_0000000000000050: function(arg0, arg1) {
            arg0.globalAlpha = arg1;
        },
        __wbg_set_height_0000000000000051: function(arg0, arg1) {
            arg0.height = arg1 >>> 0;
        },
        __wbg_set_imageSmoothingEnabled_0000000000000052: function(arg0, arg1) {
            arg0.imageSmoothingEnabled = arg1 !== 0;
        },
        __wbg_set_textAlign_0000000000000053: function(arg0, arg1, arg2) {
            arg0.textAlign = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_textBaseline_0000000000000054: function(arg0, arg1, arg2) {
            arg0.textBaseline = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_width_0000000000000055: function(arg0, arg1) {
            arg0.width = arg1 >>> 0;
        },
        __wbg_shaderSource_0000000000000056: function(arg0, arg1, arg2, arg3) {
            arg0.shaderSource(arg1, getStringFromWasm0(arg2, arg3));
        },
        __wbg_texImage2D_0000000000000057: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8, arg9, arg10) {
            arg0.texImage2D(arg1 >>> 0, arg2, arg3, arg4, arg5, arg6, arg7 >>> 0, arg8 >>> 0, arg9 === 0 ? undefined : getArrayU8FromWasm0(arg9, arg10));
        }, arguments); },
        __wbg_texParameteri_0000000000000058: function(arg0, arg1, arg2, arg3) {
            arg0.texParameteri(arg1 >>> 0, arg2 >>> 0, arg3);
        },
        __wbg_texSubImage2D_0000000000000059: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8, arg9, arg10) {
            arg0.texSubImage2D(arg1 >>> 0, arg2, arg3, arg4, arg5, arg6, arg7 >>> 0, arg8 >>> 0, arg9 === 0 ? undefined : getArrayU8FromWasm0(arg9, arg10));
        }, arguments); },
        __wbg_translate_000000000000005a: function() { return handleError(function (arg0, arg1, arg2) {
            arg0.translate(arg1, arg2);
        }, arguments); },
        __wbg_uniform1i_000000000000005b: function(arg0, arg1, arg2) {
            arg0.uniform1i(arg1, arg2);
        },
        __wbg_uniform2f_000000000000005c: function(arg0, arg1, arg2, arg3) {
            arg0.uniform2f(arg1, arg2, arg3);
        },
        __wbg_uniform4f_000000000000005d: function(arg0, arg1, arg2, arg3, arg4, arg5) {
            arg0.uniform4f(arg1, arg2, arg3, arg4, arg5);
        },
        __wbg_useProgram_000000000000005e: function(arg0, arg1) {
            arg0.useProgram(arg1);
        },
        __wbg_vertexAttribPointer_000000000000005f: function(arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
            arg0.vertexAttribPointer(arg1 >>> 0, arg2, arg3 >>> 0, arg4 !== 0, arg5, arg6);
        },
        __wbg_viewport_0000000000000060: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.viewport(arg1, arg2, arg3, arg4);
        },
        __wbg_width_0000000000000061: function(arg0) {
            const ret = arg0.width;
            return ret;
        },
        __wbg_width_0000000000000062: function(arg0) {
            const ret = arg0.width;
            return ret;
        },
        __wbindgen_generic_0000000000000063: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000064: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(F32)) -> NamedExternref("Float32Array")`.
            const ret = getArrayF32FromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_0000000000000065: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(U8)) -> NamedExternref("Uint8Array")`.
            const ret = getArrayU8FromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_0000000000000066: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./muara_wasm_bg.js": import0,
    };
}

const ChartEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_chartengine_free(ptr, 1));
const LiveFeedEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_livefeedengine_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

function getClampedArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ClampedArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

let cachedUint8ClampedArrayMemory0 = null;
function getUint8ClampedArrayMemory0() {
    if (cachedUint8ClampedArrayMemory0 === null || cachedUint8ClampedArrayMemory0.byteLength === 0) {
        cachedUint8ClampedArrayMemory0 = new Uint8ClampedArray(wasm.memory.buffer);
    }
    return cachedUint8ClampedArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedFloat32ArrayMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    cachedUint8ClampedArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('muara_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
