/* tslint:disable */
/* eslint-disable */

/**
 * A rule in words: its title, and each row in the order given. Only read, not
 * judged as an alert ([`validate`] does that).
 */
export function describe_rule(rule: string): string;

/**
 * Closed bars to give [`evaluate`] and [`preview`].
 */
export function eval_bars(): number;

/**
 * Whether the rule fires on the newest of the bars (`fired`), with that bar's
 * open time and close. Telling a bar once is the caller's. Of more than
 * [`EVAL_BARS`] bars the newest are weighed (`bars` says how many); `judgeable` is
 * false, with the `blind` rows, when a line it reads holds no value over them.
 */
export function evaluate(rule: string, bars: Float64Array | number[]): string;

/**
 * The look back: the open times of every bar of these the rule would have fired on
 * (the newest [`EVAL_BARS`] of them, as [`evaluate`]), and `judgeable` as it has it.
 */
export function preview(rule: string, bars: Float64Array | number[]): string;

/**
 * One price tick of a price alert: whether it `fired`, and the `state` to keep
 * for the next. `now` is epoch milliseconds.
 */
export function price_step(alert: string, state: string, price: number, now: number): string;

/**
 * What a row can be made of ([`muara_core::rules::catalog`]): the `sources`
 * with their inputs and token templates, the `ops` with the forms their third
 * word takes. A `{name}` in a `token` is where the input of that name goes.
 */
export function rule_catalog(): string;

/**
 * Whether a rule reads and makes a good alert: then its key (equal rules have
 * one), its title and the rule written the one way, which reads again as itself.
 *
 * Refused besides what does not read: a total with no reset (CVD) weighed against a
 * level, an average, a channel or a percent; and, when the rule says the `timeframe`
 * it is read at, a line that holds no value in [`EVAL_BARS`] bars of it.
 */
export function validate(rule: string): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly describe_rule: (a: number, b: number) => [number, number];
    readonly eval_bars: () => number;
    readonly evaluate: (a: number, b: number, c: number, d: number) => [number, number];
    readonly preview: (a: number, b: number, c: number, d: number) => [number, number];
    readonly price_step: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly rule_catalog: () => [number, number];
    readonly validate: (a: number, b: number) => [number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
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
