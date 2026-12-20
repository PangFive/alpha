import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { alphaApi, alphaStream, ensureAlphaStream, fmtPct, fmtUsd, scoreToZone, timeAgo, zoneColor, type DailyScorePoint, type MarketIndexResponse } from '../lib/alpha';
import type { MarketPanelState } from '../workspace/model';
import './alpha-panels.css';

const ZONES = [
  { name: 'Dead', min: 0, max: 20, color: '#52525b' },
  { name: 'Cold', min: 20, max: 40, color: '#38bdf8' },
  { name: 'Warm', min: 40, max: 60, color: '#eab308' },
  { name: 'Hot', min: 60, max: 80, color: '#f43f5e' },
  { name: 'Euphoria', min: 80, max: 100, color: '#a855f7' },
] as const;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)] as const;
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const [x1, y1] = polar(cx, cy, r, startDeg);
  const [x2, y2] = polar(cx, cy, r, endDeg);
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function TrenchGauge(props: { score: number; zone: string }) {
  const cx = 160;
  const cy = 140;
  const r = 104;
  const clamped = () => Math.max(0, Math.min(100, props.score));
  // Map 0..100 -> 180deg..360deg (left to right top semicircle)
  const scoreDeg = () => 180 + (clamped() / 100) * 180;
  const needle = createMemo(() => {
    const [nx, ny] = polar(cx, cy, r - 6, scoreDeg());
    const [bx, by] = polar(cx, cy, r - 24, scoreDeg());
    return { nx, ny, bx, by };
  });
  const color = () => zoneColor(props.zone);

  return (
    <svg viewBox="0 0 320 170" style={{ width: '100%', 'max-width': '340px', margin: '0 auto', display: 'block' }}>
      <For each={ZONES}>
        {(z) => {
          const a1 = 180 + (z.min / 100) * 180 + 1.5;
          const a2 = 180 + (z.max / 100) * 180 - 1.5;
          const active = () => z.name.toLowerCase() === props.zone.toLowerCase();
          return (
            <path
              d={arcPath(cx, cy, r, a1, a2)}
              fill="none"
              stroke={z.color}
              stroke-width={active() ? 14 : 9}
              stroke-opacity={active() ? 1 : 0.35}
              stroke-linecap="butt"
            />
          );
        }}
      </For>
      <line x1={needle().bx} y1={needle().by} x2={needle().nx} y2={needle().ny} stroke="#fafafa" stroke-width="3" stroke-linecap="round" />
      <text x="28" y="152" fill="#71717a" font-size="10">0</text>
      <text x="280" y="152" fill="#71717a" font-size="10">100</text>
      <text x="16" y="114" fill="#71717a" font-size="10">Dead</text>
      <text x="48" y="52" fill="#38bdf8" font-size="10" font-weight="600">Cold</text>
      <text x="148" y="24" fill="#eab308" font-size="10">Warm</text>
      <text x="246" y="52" fill="#f43f5e" font-size="10">Hot</text>
      <text x="264" y="114" fill="#a855f7" font-size="10">Euphoria</text>
      <text x={cx} y="122" text-anchor="middle" fill="#fafafa" font-size="42" font-weight="700" font-family="ui-monospace, monospace">
        {clamped()}
      </text>
      <text x={cx} y="146" text-anchor="middle" fill={color()} font-size="13" font-weight="600">
        ■ {props.zone}
      </text>
    </svg>
  );
}

function Last30Chart(props: { points: DailyScorePoint[]; avg90d: number }) {
  const w = 640;
  const h = 190;
  const padL = 28;
  const padR = 16;
  const padT = 16;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const coords = createMemo(() => {
    const pts = props.points ?? [];
    if (pts.length === 0) return [];
    return pts.map((p, i) => {
      const x = padL + (i / Math.max(1, pts.length - 1)) * plotW;
      const y = padT + (1 - Math.max(0, Math.min(100, p.score)) / 100) * plotH;
      return { ...p, x, y, color: zoneColor(p.zone || scoreToZone(p.score)) };
    });
  });

  const avgY = () => padT + (1 - Math.max(0, Math.min(100, props.avg90d)) / 100) * plotH;
  const lastPt = () => coords()[coords().length - 1];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: '190px', display: 'block' }}>
      {[0, 20, 40, 60, 80, 100].map((v) => {
        const y = padT + (1 - v / 100) * plotH;
        return (
          <>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1a1d24" stroke-width="1" />
            <text x={padL - 6} y={y + 3} text-anchor="end" fill="#52525b" font-size="9.5" font-family="ui-monospace, monospace">
              {v}
            </text>
          </>
        );
      })}
      <line x1={padL} y1={avgY()} x2={w - padR} y2={avgY()} stroke="#52525b" stroke-dasharray="4 4" stroke-width="1" />
      <text x={padL + 4} y={avgY() - 4} fill="#71717a" font-size="9.5">90d avg {props.avg90d}</text>

      <For each={coords().slice(1)}>
        {(pt, idx) => {
          const prev = coords()[idx()]!;
          return <line x1={prev.x} y1={prev.y} x2={pt.x} y2={pt.y} stroke={pt.color} stroke-width="2" />;
        }}
      </For>

      <Show when={lastPt()}>
        {(lp) => (
          <>
            <circle cx={lp().x} cy={lp().y} r="3.5" fill={lp().color} stroke="#08090a" stroke-width="1.5" />
            <text x={lp().x - 4} y={lp().y - 8} text-anchor="end" fill={lp().color} font-size="10.5" font-weight="700">
              {lp().score}
            </text>
          </>
        )}
      </Show>

      <For each={coords().filter((_, i) => i === 0 || i === Math.floor(coords().length / 2) || i === coords().length - 1)}>
        {(pt) => (
          <text x={pt.x} y={h - 5} text-anchor="middle" fill="#71717a" font-size="9.5">
            {pt.date}
          </text>
        )}
      </For>
    </svg>
  );
}

export function AlphaMarketPanel(_props: { panel?: MarketPanelState }) {
  ensureAlphaStream();
  const [data, setData] = createSignal<MarketIndexResponse | null>(alphaStream.market());
  const [loading, setLoading] = createSignal(!alphaStream.market());
  const [error, setError] = createSignal<string | null>(null);
  const [tab, setTab] = createSignal<'overview' | 'fundamentals' | 'chains' | 'mindshare'>('overview');
  const [hotAlert, setHotAlert] = createSignal(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await alphaApi.market();
      setData(res);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  void load();
  createEffect(() => {
    const pushed = alphaStream.market();
    if (pushed) {
      setData(pushed);
      setLoading(false);
    }
  });

  return (
    <div class="na-page">
      <div class="na-container">
        <Show when={error()}>{(err) => <div style={{ color: '#f87171' }}>{err()}</div>}</Show>
        <Show
          when={data()}
          fallback={<div style={{ padding: '48px 0', 'text-align': 'center', color: '#71717a' }}>{loading() ? 'Calculating live Trench Index from DefiLlama & GeckoTerminal…' : 'No market data.'}</div>}
        >
          {(d) => (
            <>
              <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'flex-end', gap: '12px', 'flex-wrap': 'wrap' }}>
                <div>
                  <div class="na-eyebrow">MARKET · {d().kpis.chainsTracked} CHAINS · 24 H</div>
                  <h1 class="na-h1">
                    <span style={{ width: '10px', height: '10px', 'border-radius': '2px', background: zoneColor(d().zone), display: 'inline-block' }} />
                    Trenches are {d().zone} at {d().score}
                  </h1>
                </div>
                <div style={{ display: 'flex', 'align-items': 'center', gap: '10px' }}>
                  <span class="na-muted" style={{ 'font-size': '11.5px' }}>Updated {timeAgo(d().updatedAt)} ago</span>
                  <button class="na-btn" onClick={() => void load()}>{loading() ? 'Refreshing…' : 'Refresh'}</button>
                  <button class="na-btn" classList={{ primary: hotAlert() }} onClick={() => setHotAlert((v) => !v)}>
                    {hotAlert() ? 'Alert armed: Hot (≥60)' : 'Ping me when it turns Hot'}
                  </button>
                </div>
              </div>

              <div class="na-tabs">
                <button class="na-tab" classList={{ on: tab() === 'overview' }} onClick={() => setTab('overview')}>Overview</button>
                <button class="na-tab" classList={{ on: tab() === 'fundamentals' }} onClick={() => setTab('fundamentals')}>Fundamentals</button>
                <button class="na-tab" classList={{ on: tab() === 'chains' }} onClick={() => setTab('chains')}>Chains</button>
                <button class="na-tab" classList={{ on: tab() === 'mindshare' }} onClick={() => setTab('mindshare')}>Mindshare</button>
              </div>

              <Show when={tab() === 'overview'}>
                <div class="na-mkt-top">
                  {/* ── Left: Trench Index Gauge + History + What moves it ── */}
                  <div class="na-card" style={{ display: 'flex', 'flex-direction': 'column', gap: '16px' }}>
                    <div class="na-card-title">
                      <div>
                        <div>Trench index</div>
                        <div class="na-muted" style={{ 'font-size': '11px', 'font-weight': 400 }}>How hot on-chain & memecoin trading is, 0 to 100</div>
                      </div>
                      <span class="na-badge" classList={{ bull: d().deltaVsYesterday >= 0, bear: d().deltaVsYesterday < 0 }}>
                        {d().deltaVsYesterday >= 0 ? '▲' : '▼'} {Math.abs(d().deltaVsYesterday)} vs yday
                      </span>
                    </div>

                    <TrenchGauge score={d().score} zone={d().zone} />

                    <div style={{ 'border-top': '1px solid #1a1d24', 'padding-top': '12px', display: 'flex', 'flex-direction': 'column', gap: '8px' }}>
                      <div style={{ 'font-size': '11.5px', 'font-weight': 600, color: '#a1a1aa' }}>Against its history</div>
                      <div style={{ display: 'grid', 'grid-template-columns': '36px 1fr 90px', 'align-items': 'center', gap: '8px', 'font-size': '11px' }}>
                        <span class="na-muted">90 d</span>
                        <div style={{ height: '4px', background: '#1e2129', 'border-radius': '2px', position: 'relative' }}>
                          <div style={{ position: 'absolute', left: `${d().score}%`, top: '-3px', width: '6px', height: '10px', background: '#fafafa', 'border-radius': '1px' }} />
                        </div>
                        <span class="na-num" style={{ 'text-align': 'right' }}>
                          avg {d().historyComparison.avg90d}{' '}
                          <span classList={{ 'na-bull': d().historyComparison.delta90d >= 0, 'na-bear': d().historyComparison.delta90d < 0 }}>
                            {d().historyComparison.delta90d >= 0 ? '+' : ''}{d().historyComparison.delta90d}
                          </span>
                        </span>
                      </div>
                      <div style={{ display: 'grid', 'grid-template-columns': '36px 1fr 90px', 'align-items': 'center', gap: '8px', 'font-size': '11px' }}>
                        <span class="na-muted">1 y</span>
                        <div style={{ height: '4px', background: '#1e2129', 'border-radius': '2px', position: 'relative' }}>
                          <div style={{ position: 'absolute', left: `${d().score}%`, top: '-3px', width: '6px', height: '10px', background: '#fafafa', 'border-radius': '1px' }} />
                        </div>
                        <span class="na-num" style={{ 'text-align': 'right' }}>
                          avg {d().historyComparison.avg1y}{' '}
                          <span classList={{ 'na-bull': d().historyComparison.delta1y >= 0, 'na-bear': d().historyComparison.delta1y < 0 }}>
                            {d().historyComparison.delta1y >= 0 ? '+' : ''}{d().historyComparison.delta1y}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div style={{ 'border-top': '1px solid #1a1d24', 'padding-top': '12px', display: 'flex', 'flex-direction': 'column', gap: '9px' }}>
                      <div style={{ 'font-size': '11.5px', 'font-weight': 600, color: '#a1a1aa' }}>What moves it</div>
                      <For each={d().drivers}>
                        {(dr) => (
                          <div style={{ display: 'grid', 'grid-template-columns': '130px 32px 1fr 28px', 'align-items': 'center', gap: '8px', 'font-size': '11.5px' }}>
                            <span title={dr.rawDisplay}>{dr.label}</span>
                            <span class="na-num na-muted" style={{ 'font-size': '10.5px' }}>{dr.weightPct}%</span>
                            <div style={{ height: '5px', background: '#1a1d24', 'border-radius': '3px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${Math.min(100, dr.score)}%`, background: zoneColor(scoreToZone(dr.score)) }} />
                            </div>
                            <span class="na-num" style={{ 'text-align': 'right', 'font-weight': 600 }}>{dr.score}</span>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>

                  {/* ── Right: Last 30 days + 12 months heatmap ── */}
                  <div style={{ display: 'flex', 'flex-direction': 'column', gap: '16px', 'min-width': 0 }}>
                    <div class="na-card">
                      <div class="na-card-title" style={{ 'margin-bottom': '8px' }}>
                        <div>
                          <div>Last 30 days</div>
                          <div class="na-muted" style={{ 'font-size': '11px', 'font-weight': 400 }}>The index each day, coloured by zone</div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', 'font-size': '10.5px' }}>
                          <For each={ZONES}>
                            {(z) => (
                              <span style={{ display: 'inline-flex', 'align-items': 'center', gap: '4px', color: '#a1a1aa' }}>
                                <span style={{ width: '7px', height: '7px', 'border-radius': '1px', background: z.color }} />
                                {z.name}
                              </span>
                            )}
                          </For>
                        </div>
                      </div>
                      <Last30Chart points={d().last30Days} avg90d={d().historyComparison.avg90d} />
                    </div>

                    <div class="na-card">
                      <div class="na-card-title" style={{ 'margin-bottom': '8px' }}>
                        <span>12 months</span>
                        <span class="na-num na-muted" style={{ 'font-size': '11px', 'font-weight': 400 }}>
                          peak {d().peak12m.score} · {d().peak12m.date}
                        </span>
                      </div>
                      <div class="na-cal-grid">
                        <For each={d().calendar12Months}>
                          {(pt) => (
                            <div
                              class="na-cal-cell"
                              style={{ background: zoneColor(pt.zone || scoreToZone(pt.score)), opacity: pt.score < 15 ? 0.55 : 0.92 }}
                              title={`${pt.date}: ${pt.score} (${pt.zone})`}
                            />
                          )}
                        </For>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="na-kpi-grid">
                  <div class="na-card">
                    <div class="na-muted" style={{ 'font-size': '11.5px' }}>DEX volume</div>
                    <div class="na-muted" style={{ 'font-size': '10.5px' }}>{d().kpis.chainsTracked} chains, last 24h</div>
                    <div style={{ display: 'flex', 'align-items': 'baseline', gap: '10px', 'margin-top': '10px' }}>
                      <span class="na-num" style={{ 'font-size': '22px', 'font-weight': 700, color: '#fafafa' }}>{fmtUsd(d().kpis.dexVolume24h)}</span>
                      <span class="na-num" classList={{ 'na-bull': d().kpis.dexVolumeChange24h >= 0, 'na-bear': d().kpis.dexVolumeChange24h < 0 }}>
                        {fmtPct(d().kpis.dexVolumeChange24h)}
                      </span>
                    </div>
                  </div>
                  <div class="na-card">
                    <div class="na-muted" style={{ 'font-size': '11.5px' }}>Launchpad volume</div>
                    <div class="na-muted" style={{ 'font-size': '10.5px' }}>Trading on launch curves</div>
                    <div class="na-num" style={{ 'font-size': '22px', 'font-weight': 700, color: '#fafafa', 'margin-top': '10px' }}>
                      {fmtUsd(d().kpis.launchpadVolume24h)}
                    </div>
                  </div>
                  <div class="na-card">
                    <div class="na-muted" style={{ 'font-size': '11.5px' }}>New launches</div>
                    <div class="na-muted" style={{ 'font-size': '10.5px' }}>New pools & launches (24h)</div>
                    <div class="na-num" style={{ 'font-size': '22px', 'font-weight': 700, color: '#fafafa', 'margin-top': '10px' }}>
                      {d().kpis.newLaunches24h.toLocaleString()}
                    </div>
                  </div>
                </div>
              </Show>

              <Show when={tab() === 'fundamentals'}>
                <div class="na-card">
                  <div class="na-card-title" style={{ 'margin-bottom': '12px' }}>Index Drivers & Raw Fundamentals</div>
                  <table class="na-table">
                    <thead>
                      <tr><th>Driver</th><th>Weight</th><th>Raw Metric</th><th>Score</th></tr>
                    </thead>
                    <tbody>
                      <For each={d().drivers}>
                        {(dr) => (
                          <tr>
                            <td style={{ 'font-weight': 600, color: '#fafafa' }}>{dr.label}</td>
                            <td class="na-num na-muted">{dr.weightPct}%</td>
                            <td class="na-num">{dr.rawDisplay}</td>
                            <td class="na-num" style={{ 'font-weight': 700, color: zoneColor(scoreToZone(dr.score)) }}>{dr.score} / 100</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
              </Show>

              <Show when={tab() === 'chains'}>
                <div class="na-card">
                  <div class="na-card-title" style={{ 'margin-bottom': '12px' }}>DEX Volume Breakdown by Chain (24h)</div>
                  <table class="na-table">
                    <thead>
                      <tr><th>Chain</th><th>24h Volume</th><th>Share</th><th>24h Change</th></tr>
                    </thead>
                    <tbody>
                      <For each={d().chainsBreakdown}>
                        {(c) => (
                          <tr>
                            <td style={{ 'font-weight': 600, color: '#fafafa' }}>{c.chain}</td>
                            <td class="na-num">{fmtUsd(c.volume24h)}</td>
                            <td class="na-num na-muted">{c.sharePct.toFixed(1)}%</td>
                            <td class="na-num" classList={{ 'na-bull': c.change24h >= 0, 'na-bear': c.change24h < 0 }}>{fmtPct(c.change24h)}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
              </Show>

              <Show when={tab() === 'mindshare'}>
                <div class="na-card">
                  <div class="na-card-title" style={{ 'margin-bottom': '12px' }}>Sector Mindshare & Narrative Flows</div>
                  <table class="na-table">
                    <thead>
                      <tr><th>Sector</th><th>Share</th><th>24h Vol</th><th>24h Δ</th><th>Top Tokens</th><th>Sentiment</th></tr>
                    </thead>
                    <tbody>
                      <For each={d().mindshare}>
                        {(m) => (
                          <tr>
                            <td style={{ 'font-weight': 600, color: '#fafafa' }}>{m.sector}</td>
                            <td class="na-num">{m.sharePct.toFixed(1)}%</td>
                            <td class="na-num">{fmtUsd(m.volume24h)}</td>
                            <td class="na-num" classList={{ 'na-bull': m.change24hPct >= 0, 'na-bear': m.change24hPct < 0 }}>{fmtPct(m.change24hPct)}</td>
                            <td>{m.topTokens.map((t) => `$${t}`).join(' · ')}</td>
                            <td><span class="na-badge" classList={{ bull: m.sentiment === 'bullish', bear: m.sentiment === 'bearish' }}>{m.sentiment}</span></td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
              </Show>
            </>
          )}
        </Show>
      </div>
    </div>
  );
}
