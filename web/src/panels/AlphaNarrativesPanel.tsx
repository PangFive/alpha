import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { alphaApi, alphaStream, ensureAlphaStream, fmtPct, fmtUsd, timeAgo, type NarrativeToken, type NarrativesResponse } from '../lib/alpha';
import type { NarrativesPanelState } from '../workspace/model';
import { patchPanel } from '../workspace/store';
import './alpha-panels.css';

const CHAINS = [
  { id: 'all', label: 'All chains' },
  { id: 'solana', label: 'Solana' },
  { id: 'bsc', label: 'BNB' },
  { id: 'base', label: 'Base' },
  { id: 'ethereum', label: 'Ethereum' },
] as const;

function TokenAvatar(props: { src?: string | null; symbol: string; size?: number }) {
  const [failed, setFailed] = createSignal(false);
  const sz = () => `${props.size ?? 18}px`;
  return (
    <span class="na-chip" style={{ width: sz(), height: sz(), 'flex-shrink': 0 }}>
      <Show when={props.src && !failed()} fallback={props.symbol.slice(0, 2).toUpperCase()}>
        <img src={props.src!} alt={props.symbol} loading="lazy" referrerpolicy="no-referrer" onError={() => setFailed(true)} />
      </Show>
    </span>
  );
}

function Sparkline(props: { data: number[]; positive: boolean; height?: number }) {
  const h = () => props.height ?? 56;
  const w = 240;
  const path = createMemo(() => {
    const arr = props.data?.length >= 2 ? props.data : [1, 1.02, 0.99, 1.03, 1.01, 1.04];
    const min = Math.min(...arr);
    const max = Math.max(...arr);
    const span = max - min || 1;
    const pts = arr.map((v, i) => {
      const x = (i / (arr.length - 1)) * w;
      const y = h() - 6 - ((v - min) / span) * (h() - 12);
      return [x, y] as const;
    });
    const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const area = `${line} L${w},${h()} L0,${h()} Z`;
    return { line, area };
  });
  const stroke = () => (props.positive ? '#22c55e' : '#ef4444');
  return (
    <svg viewBox={`0 0 ${w} ${h()}`} style={{ width: '100%', height: `${h()}px`, display: 'block' }} preserveAspectRatio="none">
      <path d={path().area} fill={stroke()} fill-opacity="0.14" />
      <path d={path().line} fill="none" stroke={stroke()} stroke-width="1.6" />
    </svg>
  );
}

export function AlphaNarrativesPanel(props: { panel?: NarrativesPanelState }) {
  ensureAlphaStream();
  const [data, setData] = createSignal<NarrativesResponse | null>(alphaStream.narratives());
  const [loading, setLoading] = createSignal(!alphaStream.narratives());
  const [error, setError] = createSignal<string | null>(null);
  const [localChain, setLocalChain] = createSignal('all');
  const [selectedSession, setSelectedSession] = createSignal<string>('24h');
  const [crossedSort, setCrossedSort] = createSignal<'newest' | 'biggest'>('newest');

  const chain = () => props.panel?.chain || localChain();

  const load = async (targetChain = chain()) => {
    setLoading(true);
    try {
      const res = await alphaApi.narratives(targetChain);
      setData(res);
      if (res.recaps.length > 0 && !res.recaps.some((r) => r.session === selectedSession())) {
        setSelectedSession(res.recaps[0]!.session);
      }
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  void load();
  createEffect(() => {
    const pushed = alphaStream.narratives();
    if (pushed && chain() === 'all') {
      setData(pushed);
      setLoading(false);
    }
  });

  const selectChain = (c: string) => {
    if (props.panel) patchPanel(props.panel.id, { chain: c } as Partial<NarrativesPanelState>);
    else setLocalChain(c);
    void load(c);
  };

  const activeRecap = createMemo(() => {
    const list = data()?.recaps ?? [];
    return list.find((r) => r.session === selectedSession()) ?? list[0] ?? null;
  });

  const crossedSorted = createMemo(() => {
    const list = [...(data()?.crossedOneMillion ?? [])];
    if (crossedSort() === 'biggest') list.sort((a, b) => b.peakMultiple - a.peakMultiple);
    return list;
  });

  const featuredRun = createMemo<NarrativeToken | null>(() => data()?.runningNow?.[0] ?? null);
  const otherRuns = createMemo<NarrativeToken[]>(() => (data()?.runningNow ?? []).slice(1, 5));

  return (
    <div class="na-page">
      <Show when={error()}>{(err) => <div style={{ padding: '12px 20px', color: '#f87171' }}>{err()}</div>}</Show>
      <Show
        when={data()}
        fallback={<div style={{ padding: '48px 24px', 'text-align': 'center', color: '#71717a' }}>{loading() ? 'Loading live narratives from DexScreener & GeckoTerminal…' : 'No narrative data.'}</div>}
      >
        {(d) => (
          <div class="na-narr-grid">
            {/* ── Left Rail: Recaps + Hour by hour + In the feed ── */}
            <aside>
              <div class="na-side-sec">
                <div class="na-side-hd">
                  <span>Recaps</span>
                  <span class="na-muted" style={{ 'font-weight': 400, 'font-size': '10.5px' }}>by session, WIB</span>
                </div>
                <For each={d().recaps}>
                  {(r) => (
                    <div
                      class="na-session-row"
                      classList={{ on: activeRecap()?.id === r.id }}
                      onClick={() => setSelectedSession(r.session)}
                    >
                      <span style={{ display: 'flex', 'align-items': 'center', gap: '6px' }}>
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            'border-radius': '2px',
                            background: r.session === '24h' ? '#fafafa' : r.session === 'asia' ? '#38bdf8' : r.session === 'europe' ? '#f59e0b' : '#f43f5e',
                          }}
                        />
                        <strong style={{ 'font-weight': 600 }}>{r.label}</strong>
                      </span>
                      <span class="na-num na-muted" style={{ 'font-size': '10.5px' }}>{r.windowWib}</span>
                    </div>
                  )}
                </For>
              </div>

              <div class="na-side-sec">
                <div class="na-side-hd">
                  <span>Hour by hour</span>
                  <span class="na-muted" style={{ 'font-weight': 400, 'font-size': '10.5px' }}>WIB</span>
                </div>
                <For each={d().hourly}>
                  {(h) => (
                    <div class="na-hour-row" classList={{ now: h.isNow }}>
                      <span class="na-num na-muted" style={{ width: '36px', 'flex-shrink': 0 }}>{h.hourLabel}</span>
                      <div style={{ display: 'flex', gap: '3px', flex: 1, 'min-width': 0, overflow: 'hidden' }}>
                        <For each={h.tokens.slice(0, 4)}>
                          {(tok) => (
                            <span title={`${tok.symbol} (${fmtPct(tok.change24h)})`}>
                              <TokenAvatar src={tok.imageUrl} symbol={tok.symbol} size={18} />
                            </span>
                          )}
                        </For>
                      </div>
                      <span class="na-num" style={{ 'font-size': '10.5px', color: h.isNow ? '#4ade80' : '#71717a' }}>
                        {h.isNow ? 'now' : `${h.newCount} new`}
                      </span>
                    </div>
                  )}
                </For>
              </div>

              <div class="na-side-sec">
                <div class="na-side-hd">
                  <span>In the feed</span>
                  <span class="na-muted" style={{ 'font-weight': 400, 'font-size': '10.5px' }}>last 24 h</span>
                </div>
                <div class="na-session-row on"><span>All posts</span><span class="na-num">{d().feedCounts.all}</span></div>
                <div class="na-session-row"><span>Recaps</span><span class="na-num">{d().feedCounts.recaps}</span></div>
                <div class="na-session-row"><span>Tracked buys</span><span class="na-num">{d().feedCounts.trackedBuys}</span></div>
                <div class="na-session-row"><span>Consensus</span><span class="na-num">{d().feedCounts.consensus}</span></div>
              </div>
            </aside>

            {/* ── Center Stage: Headline + Recap Card + Crossed $1M ── */}
            <section style={{ display: 'flex', 'flex-direction': 'column', gap: '16px', 'min-width': 0 }}>
              <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'flex-start', gap: '12px', 'flex-wrap': 'wrap' }}>
                <div>
                  <div class="na-eyebrow">
                    NARRATIVES · {chain().toUpperCase()} · UPDATED {timeAgo(d().updatedAt).toUpperCase()} AGO
                  </div>
                  <h1 class="na-h1" style={{ 'font-size': '23px' }}>{d().headline}</h1>
                  <div class="na-sub">{d().subheadline}</div>
                </div>
                <button class="na-btn" onClick={() => void load()}>{loading() ? 'Refreshing…' : 'Refresh'}</button>
              </div>

              <div class="na-pills">
                <span class="na-muted" style={{ 'font-size': '11px', 'margin-right': '4px' }}>Recap on</span>
                <For each={CHAINS}>
                  {(c) => (
                    <button class="na-pill" classList={{ on: chain() === c.id }} onClick={() => selectChain(c.id)}>
                      {c.label}
                    </button>
                  )}
                </For>
              </div>

              <Show when={activeRecap()}>
                {(recap) => (
                  <div class="na-recap-card">
                    <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', 'font-size': '11.5px' }}>
                      <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
                        <strong style={{ color: '#fafafa' }}>DexFlow Alpha</strong>
                        <span class="na-badge info">Recap</span>
                        <span class="na-muted na-num">{recap().label} · {recap().updatedAtWib}</span>
                      </div>
                      <span class="na-muted" style={{ 'font-size': '11px' }}>{recap().passedFilterCount} coins passed filter</span>
                    </div>

                    <div style={{ 'font-size': '14px', 'font-weight': 600, color: '#fafafa' }}>
                      {recap().label} recap · <span class="na-muted" style={{ 'font-weight': 400 }}>{recap().windowWib}</span>
                    </div>

                    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '10px' }}>
                      <For each={recap().bullets}>
                        {(b) => (
                          <div class="na-bullet">
                            <span class="na-bullet-idx">{b.index}</span>
                            <div>
                              <strong style={{ color: '#fafafa' }}>{b.theme}:</strong> {b.summary}{' '}
                              <For each={b.tokens.slice(0, 4)}>
                                {(t) => (
                                  <span
                                    class="na-badge"
                                    classList={{ bull: t.change24h >= 0, bear: t.change24h < 0 }}
                                    style={{ 'margin-left': '4px' }}
                                  >
                                    ${t.symbol} {fmtPct(t.change24h)}
                                  </span>
                                )}
                              </For>
                            </div>
                          </div>
                        )}
                      </For>
                    </div>

                    <div class="na-token-strip">
                      <For each={recap().bullets.flatMap((b) => b.tokens).slice(0, 6)}>
                        {(t) => (
                          <div class="na-mini-tok">
                            <div style={{ display: 'flex', 'justify-content': 'space-between', 'font-weight': 600, 'font-size': '11.5px' }}>
                              <span>${t.symbol}</span>
                              <span class="na-muted na-num" style={{ 'font-size': '10px' }}>{fmtUsd(t.marketCap)}</span>
                            </div>
                            <div class="na-num" classList={{ 'na-bull': t.change24h >= 0, 'na-bear': t.change24h < 0 }} style={{ 'font-size': '11.5px', 'font-weight': 600 }}>
                              {fmtPct(t.change24h)}
                            </div>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                )}
              </Show>

              {/* ── Crossed $1M Today ── */}
              <div class="na-card" style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', 'margin-bottom': '10px', gap: '8px', 'flex-wrap': 'wrap' }}>
                  <div>
                    <div style={{ 'font-size': '14px', 'font-weight': 700, color: '#fafafa' }}>
                      {crossedSorted().length} tokens crossed $1M today
                    </div>
                    <div class="na-muted" style={{ 'font-size': '11px' }}>Live DexScreener & GeckoTerminal pairs above $1M MC</div>
                  </div>
                  <div class="na-pills">
                    <button class="na-pill" classList={{ on: crossedSort() === 'newest' }} onClick={() => setCrossedSort('newest')}>Newest</button>
                    <button class="na-pill" classList={{ on: crossedSort() === 'biggest' }} onClick={() => setCrossedSort('biggest')}>Biggest run</button>
                  </div>
                </div>

                <div style={{ overflow: 'auto' }}>
                  <table class="na-table">
                    <thead>
                      <tr>
                        <th>Token</th>
                        <th>Crossed (WIB)</th>
                        <th>Crossing to peak</th>
                        <th>Now vs peak</th>
                        <th>Age</th>
                      </tr>
                    </thead>
                    <tbody>
                      <For each={crossedSorted().slice(0, 14)}>
                        {(t) => (
                          <tr>
                            <td>
                              <a href={t.pairUrl} target="_blank" rel="noopener" style={{ display: 'flex', 'align-items': 'center', gap: '8px', color: 'inherit', 'text-decoration': 'none' }}>
                                <TokenAvatar src={t.imageUrl} symbol={t.symbol} size={20} />
                                <div>
                                  <div style={{ 'font-weight': 600, color: '#fafafa' }}>${t.symbol}</div>
                                  <div class="na-muted" style={{ 'font-size': '10.5px' }}>{t.narrativeTag} · {t.chain}</div>
                                </div>
                              </a>
                            </td>
                            <td class="na-num na-muted">{t.crossedAtWib || 'Live'}</td>
                            <td class="na-num">
                              <div style={{ color: '#fafafa', 'font-weight': 600 }}>{t.peakMultiple.toFixed(1)}×</div>
                              <div class="na-muted" style={{ 'font-size': '10.5px' }}>{fmtUsd(t.marketCap)}</div>
                            </td>
                            <td class="na-num" classList={{ 'na-bull': t.drawdownFromPeakPct >= -5, 'na-bear': t.drawdownFromPeakPct < -5 }}>
                              {t.drawdownFromPeakPct.toFixed(1)}%
                            </td>
                            <td class="na-num na-muted">{t.ageDays}d</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* ── Right Rail: Running now + Best calls ── */}
            <aside style={{ display: 'flex', 'flex-direction': 'column', gap: '16px' }}>
              <div>
                <div class="na-side-hd" style={{ 'margin-bottom': '6px' }}>
                  <span>Running now</span>
                  <span class="na-muted" style={{ 'font-weight': 400, 'font-size': '10.5px' }}>6h · live</span>
                </div>
                <div class="na-muted" style={{ 'font-size': '11px', 'margin-bottom': '10px' }}>
                  Coins tracked wallets & DexScreener momentum pointed at in the last 6 hours.
                </div>

                <Show when={featuredRun()}>
                  {(top) => (
                    <a href={top().pairUrl} target="_blank" rel="noopener" class="na-run-card" style={{ 'margin-bottom': '8px' }}>
                      <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'flex-start' }}>
                        <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
                          <TokenAvatar src={top().imageUrl} symbol={top().symbol} size={26} />
                          <div>
                            <div style={{ 'font-weight': 700, color: '#fafafa', 'font-size': '13px' }}>${top().symbol}</div>
                            <div class="na-muted" style={{ 'font-size': '10.5px' }}>{top().name} · {top().chain}</div>
                          </div>
                        </div>
                        <div style={{ 'text-align': 'right' }}>
                          <div class="na-num" classList={{ 'na-bull': top().change24h >= 0, 'na-bear': top().change24h < 0 }} style={{ 'font-size': '15px', 'font-weight': 700 }}>
                            {fmtPct(top().change24h)}
                          </div>
                          <div class="na-num na-muted" style={{ 'font-size': '10.5px' }}>{fmtUsd(top().marketCap)}</div>
                        </div>
                      </div>
                      <Sparkline data={top().sparkline} positive={top().change24h >= 0} height={64} />
                      <div style={{ display: 'flex', 'justify-content': 'space-between', 'font-size': '10.5px' }} class="na-muted">
                        <span>24h ago</span>
                        <span>{top().trackedCount} tracked</span>
                        <span>now</span>
                      </div>
                    </a>
                  )}
                </Show>

                <div class="na-run-grid">
                  <For each={otherRuns()}>
                    {(t) => (
                      <a href={t.pairUrl} target="_blank" rel="noopener" class="na-run-card">
                        <div style={{ display: 'flex', 'align-items': 'center', gap: '6px' }}>
                          <TokenAvatar src={t.imageUrl} symbol={t.symbol} size={18} />
                          <div style={{ 'min-width': 0 }}>
                            <div style={{ 'font-weight': 700, color: '#fafafa', 'font-size': '11.5px', overflow: 'hidden', 'text-overflow': 'ellipsis' }}>${t.symbol}</div>
                            <div class="na-muted" style={{ 'font-size': '10px' }}>{t.chain}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'baseline' }}>
                          <span class="na-num" classList={{ 'na-bull': t.change24h >= 0, 'na-bear': t.change24h < 0 }} style={{ 'font-weight': 700, 'font-size': '12.5px' }}>
                            {fmtPct(t.change24h)}
                          </span>
                          <span class="na-num na-muted" style={{ 'font-size': '10px' }}>{fmtUsd(t.marketCap)}</span>
                        </div>
                        <Sparkline data={t.sparkline} positive={t.change24h >= 0} height={28} />
                      </a>
                    )}
                  </For>
                </div>
              </div>

              <div class="na-card" style={{ padding: '12px' }}>
                <div class="na-side-hd" style={{ 'margin-bottom': '10px' }}>
                  <span>Hyperliquid top traders</span>
                  <span class="na-muted" style={{ 'font-weight': 400, 'font-size': '10.5px' }}>7d · live</span>
                </div>
                <For each={d().topCallers}>
                  {(c) => (
                    <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', padding: '6px 0', 'border-bottom': '1px solid #151820', 'font-size': '11.5px' }}>
                      <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
                        <span class="na-num na-muted" style={{ width: '14px' }}>{c.rank}</span>
                        <div>
                          <div style={{ color: '#fafafa', 'font-weight': 600 }}>{c.handle}</div>
                          <div class="na-muted" style={{ 'font-size': '10.5px' }}>${c.winRate}M equity · ${c.calls7d}M vol</div>
                        </div>
                      </div>
                      <div style={{ 'text-align': 'right' }}>
                        <div class="na-num na-bull" style={{ 'font-weight': 700 }}>{c.multiple}</div>
                        <div class="na-muted" style={{ 'font-size': '10.5px' }}>{c.bestCall} PnL</div>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </aside>
          </div>
        )}
      </Show>
    </div>
  );
}
