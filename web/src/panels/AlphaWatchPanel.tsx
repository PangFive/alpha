import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import {
  alphaApi,
  alphaStream,
  ensureAlphaStream,
  fmtPct,
  fmtUsd,
  shortAddr,
  timeAgo,
  txExplorerUrl,
  type LeaderboardTrader,
  type PingFeedResponse,
} from '../lib/alpha';
import type { WatchPanelState } from '../workspace/model';
import './alpha-panels.css';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'my_wallet', label: 'My wallets' },
  { id: 'tracked', label: 'Tracked' },
  { id: 'consensus', label: 'Consensus' },
  { id: 'x', label: 'News / X' },
  { id: 'other', label: 'Other' },
] as const;

export function AlphaWatchPanel(props: { panel?: WatchPanelState; initialTab?: 'pings' | 'highlights' | 'watch' }) {
  ensureAlphaStream();
  const [data, setData] = createSignal<PingFeedResponse | null>(alphaStream.pings());
  const [loading, setLoading] = createSignal(!alphaStream.pings());
  const [tab, setTab] = createSignal<'pings' | 'highlights' | 'watch'>(props.initialTab ?? 'pings');
  const [filter, setFilter] = createSignal<string>('all');
  const [unreadOnly, setUnreadOnly] = createSignal(false);
  const [address, setAddress] = createSignal('');
  const [label, setLabel] = createSignal('');
  const [chain, setChain] = createSignal('hyperliquid');
  const [category, setCategory] = createSignal('tracked');
  const [submitting, setSubmitting] = createSignal(false);
  const [whales, setWhales] = createSignal<LeaderboardTrader[]>([]);

  const load = async () => {
    try {
      const res = await alphaApi.pings();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  void load();
  void alphaApi.leaderboard().then((r) => setWhales(r.items)).catch(() => {});

  // Instant real-time updates pushed from Rust SSE /api/alpha/stream
  createEffect(() => {
    const pushed = alphaStream.pings();
    if (pushed) {
      setData(pushed);
      setLoading(false);
    }
  });

  const filteredEvents = createMemo(() => {
    let list = data()?.events ?? [];
    if (tab() === 'highlights') list = list.filter((e) => e.kind === 'consensus' || e.usdValue >= 50_000);
    if (filter() !== 'all') {
      list = list.filter((e) => {
        const k = (e.kind || '').toLowerCase();
        if (filter() === 'consensus') return k.includes('consensus');
        if (filter() === 'tracked') return k.includes('whale') || k.includes('tracked') || k.includes('buy') || k.includes('fill');
        if (filter() === 'my_wallet') return k.includes('my') || k.includes('wallet');
        if (filter() === 'x') return k === 'x' || k.includes('social') || k.includes('news');
        return !k.includes('consensus') && !k.includes('whale') && k !== 'x';
      });
    }
    if (unreadOnly()) list = list.filter((e) => !e.read);
    return list;
  });

  const markAllRead = async () => {
    await alphaApi.markAllPingsRead();
    await load();
  };

  const markRead = async (id: string) => {
    await alphaApi.markPingRead(id);
    await load();
  };

  const addWallet = async (e: Event) => {
    e.preventDefault();
    const addr = address().trim();
    if (!addr) return;
    setSubmitting(true);
    try {
      await alphaApi.addWallet({ address: addr, label: label().trim(), chain: chain(), category: category() });
      setAddress('');
      setLabel('');
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const quickWatchWhale = async (tr: LeaderboardTrader) => {
    await alphaApi.addWallet({
      address: tr.address,
      label: tr.displayName,
      chain: 'hyperliquid',
      category: 'whale_perp',
      notes: `HL Leaderboard · $${(tr.accountValue / 1e6).toFixed(1)}M equity`,
    });
    await load();
  };

  const removeWallet = async (id: string) => {
    await alphaApi.removeWallet(id);
    await load();
  };

  const kindBadge = (kind: string, side: string) => {
    const k = (kind || '').toLowerCase();
    if (k.includes('consensus')) return { text: 'Consensus', cls: 'info' };
    if (k === 'x') return { text: 'NEWS', cls: 'warn' };
    if (side === 'sell' || side === 'short') return { text: side.toUpperCase(), cls: 'bear' };
    return { text: side ? side.toUpperCase() : 'WHALE', cls: 'bull' };
  };

  return (
    <div class="na-page">
      <div class="na-container" style={{ 'max-width': '1160px' }}>
        <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'flex-end', gap: '12px', 'flex-wrap': 'wrap' }}>
          <div>
            <div class="na-eyebrow" style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
              <span>PING · {data()?.unreadCount ?? 0} UNREAD</span>
              <span style={{ color: alphaStream.connected() ? '#4ade80' : '#71717a' }}>
                ● {alphaStream.connected() ? 'LIVE STREAM' : 'CONNECTING…'}
              </span>
            </div>
            <h1 class="na-h1">{data()?.unreadCount ?? 0} new pings.</h1>
            <div class="na-sub">Real-time Hyperliquid fills, EVM ERC-20 transfers, Bitcoin UTXOs, on-chain surges & live RSS news.</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button class="na-btn" onClick={() => void markAllRead()}>✓ Mark all read</button>
            <button class="na-btn" onClick={() => void load()}>{loading() ? 'Refreshing…' : 'Refresh'}</button>
          </div>
        </div>

        <div class="na-tabs">
          <button class="na-tab" classList={{ on: tab() === 'pings' }} onClick={() => setTab('pings')}>Pings</button>
          <button class="na-tab" classList={{ on: tab() === 'highlights' }} onClick={() => setTab('highlights')}>Highlights</button>
          <button class="na-tab" classList={{ on: tab() === 'watch' }} onClick={() => setTab('watch')}>
            Watch ({data()?.wallets.length ?? 0})
          </button>
        </div>

        <Show when={tab() !== 'watch'}>
          <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', gap: '10px', 'flex-wrap': 'wrap' }}>
            <div class="na-pills">
              <For each={FILTERS}>
                {(f) => (
                  <button class="na-pill" classList={{ on: filter() === f.id }} onClick={() => setFilter(f.id)}>
                    {f.label}
                  </button>
                )}
              </For>
            </div>
            <label style={{ display: 'inline-flex', 'align-items': 'center', gap: '6px', 'font-size': '11.5px', color: '#a1a1aa', cursor: 'pointer' }}>
              <input type="checkbox" checked={unreadOnly()} onChange={(e) => setUnreadOnly(e.currentTarget.checked)} />
              Unread only
            </label>
          </div>

          <div>
            <div style={{ display: 'flex', 'justify-content': 'space-between', padding: '0 12px 8px', 'font-size': '11px', color: '#71717a' }}>
              <span>Live Feed</span>
              <span class="na-num">{filteredEvents().length}</span>
            </div>
            <div class="na-card" style={{ padding: 0, overflow: 'hidden' }}>
              <For
                each={filteredEvents()}
                fallback={<div style={{ padding: '28px', 'text-align': 'center', color: '#71717a' }}>{loading() ? 'Streaming live wallets & news…' : 'No pings match this filter.'}</div>}
              >
                {(ev) => {
                  const b = kindBadge(ev.kind, ev.side);
                  const url = txExplorerUrl(ev.chain, ev.txHash);
                  return (
                    <div class="na-ping-row" classList={{ unread: !ev.read }} onClick={() => !ev.read && void markRead(ev.id)}>
                      <span class="na-num na-muted" style={{ 'font-size': '11px' }}>{timeAgo(ev.timestamp)}</span>
                      <span class={`na-badge ${b.cls}`} style={{ 'justify-content': 'center' }}>{b.text}</span>
                      <div style={{ 'min-width': 0, overflow: 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' }}>
                        <Show when={url} fallback={<span style={{ color: '#fafafa', 'font-weight': 500 }}>{ev.title}</span>}>
                          <a href={url!} target="_blank" rel="noopener" style={{ color: '#fafafa', 'font-weight': 500, 'text-decoration': 'none' }} onClick={(e) => e.stopPropagation()}>
                            {ev.title} ↗
                          </a>
                        </Show>
                        <Show when={ev.subtitle}>
                          <span class="na-muted"> · {ev.subtitle}</span>
                        </Show>
                        <Show when={ev.marketCap}>
                          <span class="na-muted na-num"> · MC {fmtUsd(ev.marketCap)}</span>
                        </Show>
                      </div>
                      <div style={{ display: 'flex', 'align-items': 'center', gap: '10px', 'white-space': 'nowrap' }}>
                        <Show when={ev.usdValue > 0}>
                          <span class="na-num" style={{ color: '#e4e4e7', 'font-weight': 600 }}>{fmtUsd(ev.usdValue)}</span>
                        </Show>
                        <span class="na-badge" style={{ color: '#fafafa', 'font-weight': 700 }}>${ev.tokenSymbol}</span>
                      </div>
                    </div>
                  );
                }}
              </For>
            </div>
          </div>
        </Show>

        <Show when={tab() === 'watch'}>
          <form onSubmit={addWallet} class="na-card" style={{ display: 'flex', gap: '8px', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
            <input
              class="na-input"
              style={{ flex: '2 1 260px' }}
              placeholder="Paste 0x or BTC wallet address (auto-labeled via Arkham-alt Entity Intel)…"
              value={address()}
              onInput={(e) => setAddress(e.currentTarget.value)}
            />
            <input
              class="na-input"
              style={{ flex: '1 1 150px' }}
              placeholder="Custom label (optional)"
              value={label()}
              onInput={(e) => setLabel(e.currentTarget.value)}
            />
            <select class="na-input" prop:value={chain()} onChange={(e) => setChain(e.currentTarget.value)}>
              <option value="hyperliquid">Hyperliquid</option>
              <option value="ethereum">Ethereum</option>
              <option value="arbitrum">Arbitrum</option>
              <option value="base">Base</option>
              <option value="optimism">Optimism</option>
              <option value="bitcoin">Bitcoin</option>
            </select>
            <select class="na-input" prop:value={category()} onChange={(e) => setCategory(e.currentTarget.value)}>
              <option value="tracked">Tracked</option>
              <option value="my_wallet">My Wallet</option>
              <option value="whale">Whale</option>
              <option value="fund">Fund / MM</option>
            </select>
            <button class="na-btn primary" type="submit" disabled={submitting()}>
              {submitting() ? 'Adding…' : '+ Watch wallet'}
            </button>
          </form>

          <div class="na-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table class="na-table">
              <thead>
                <tr><th>Label</th><th>Address</th><th>Chain</th><th>Category</th><th>Added</th><th /></tr>
              </thead>
              <tbody>
                <For each={data()?.wallets ?? []}>
                  {(w) => (
                    <tr>
                      <td style={{ 'font-weight': 600, color: '#fafafa' }}>{w.label || 'Unnamed Wallet'}</td>
                      <td class="na-num na-muted">{shortAddr(w.address)}</td>
                      <td><span class="na-badge">{w.chain}</span></td>
                      <td><span class="na-badge info">{w.category}</span></td>
                      <td class="na-num na-muted">{timeAgo(w.addedAt)} ago</td>
                      <td style={{ 'text-align': 'right' }}>
                        <button class="na-btn danger" onClick={() => void removeWallet(w.id)}>Remove</button>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>

          <Show when={whales().length > 0}>
            <div class="na-card" style={{ padding: '14px 16px' }}>
              <div class="na-card-title" style={{ 'margin-bottom': '10px' }}>
                <span>Live Hyperliquid Mainnet Leaderboard Whales</span>
                <span class="na-muted" style={{ 'font-size': '11px', 'font-weight': 400 }}>1-click add to live Ping stream</span>
              </div>
              <table class="na-table">
                <thead>
                  <tr><th>Trader</th><th>Address</th><th>Equity</th><th>7d ROI</th><th>7d PnL</th><th /></tr>
                </thead>
                <tbody>
                  <For each={whales().slice(0, 10)}>
                    {(tr) => {
                      const already = () => (data()?.wallets ?? []).some((w) => w.address.toLowerCase() === tr.address.toLowerCase());
                      return (
                        <tr>
                          <td style={{ 'font-weight': 600, color: '#fafafa' }}>{tr.displayName}</td>
                          <td class="na-num na-muted">{shortAddr(tr.address)}</td>
                          <td class="na-num">{fmtUsd(tr.accountValue)}</td>
                          <td class="na-num" classList={{ 'na-bull': tr.roiWeek >= 0, 'na-bear': tr.roiWeek < 0 }}>{fmtPct(tr.roiWeek * 100)}</td>
                          <td class="na-num" classList={{ 'na-bull': tr.pnlWeek >= 0, 'na-bear': tr.pnlWeek < 0 }}>{fmtUsd(tr.pnlWeek)}</td>
                          <td style={{ 'text-align': 'right' }}>
                            <button class="na-btn" disabled={already()} onClick={() => void quickWatchWhale(tr)}>
                              {already() ? 'Watching' : '+ Watch'}
                            </button>
                          </td>
                        </tr>
                      );
                    }}
                  </For>
                </tbody>
              </table>
            </div>
          </Show>
        </Show>
      </div>
    </div>
  );
}
