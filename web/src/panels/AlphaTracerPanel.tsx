import { createMemo, createSignal, For, Show } from 'solid-js';
import { alphaApi, fmtUsd, shortAddr, timeAgo, type EntityLabel, type LabelStats, type TraceGraphResponse, type TraceNode } from '../lib/alpha';
import type { TracerPanelState } from '../workspace/model';
import './alpha-panels.css';

const PRESETS = [
  { label: 'Vitalik (ETH)', address: '0xd8da6bf26964af9d7eed9e03e53415d37aa96045', chain: 'ethereum' },
  { label: 'Wintermute (ETH)', address: '0xdbf5e9c5206d0db70a90108bf936da60221dc080', chain: 'ethereum' },
  { label: 'Binance Hot 14', address: '0x28c6c06298d514db089934071355e5743bf21d60', chain: 'ethereum' },
  { label: 'Hyperliquid Bridge', address: '0x2df1c51e09aecf9cacb7bc98cb1742757f163df7', chain: 'arbitrum' },
  { label: 'Binance Cold (BTC)', address: '34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo', chain: 'bitcoin' },
];

function categoryStroke(cat: string, hop: number): string {
  if (hop === 0) return '#22c55e';
  switch ((cat || '').toLowerCase()) {
    case 'mixer':
    case 'exploiter':
      return '#ef4444';
    case 'cex':
    case 'exchange':
      return '#f59e0b';
    case 'bridge':
      return '#a855f7';
    case 'dex':
    case 'defi':
      return '#38bdf8';
    default:
      return '#2d313d';
  }
}

export function AlphaTracerPanel(_props: { panel?: TracerPanelState }) {
  const [mode, setMode] = createSignal<'canvas' | 'report' | 'intel'>('canvas');
  const [address, setAddress] = createSignal(PRESETS[0]!.address);
  const [chain, setChain] = createSignal(PRESETS[0]!.chain);
  const [hops, setHops] = createSignal(2);
  const [graph, setGraph] = createSignal<TraceGraphResponse | null>(null);
  const [tracing, setTracing] = createSignal(false);
  const [traceErr, setTraceErr] = createSignal<string | null>(null);
  const [expandNote, setExpandNote] = createSignal<string | null>(null);
  const [selectedNode, setSelectedNode] = createSignal<TraceNode | null>(null);
  const [copiedAddr, setCopiedAddr] = createSignal<string | null>(null);
  let copyTimer: number | undefined;

  const copyAddress = (addr: string, e?: MouseEvent) => {
    e?.stopPropagation();
    const clean = (addr || '').trim();
    if (!clean) return;
    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = clean;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(clean).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    setCopiedAddr(clean);
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      if (copiedAddr() === clean) setCopiedAddr(null);
    }, 1600);
  };

  // Canvas pan/zoom + flow dots
  const [zoom, setZoom] = createSignal(0.85);
  const [pan, setPan] = createSignal({ x: 60, y: 60 });
  const [flowDots, setFlowDots] = createSignal(true);
  let stageRef: HTMLDivElement | undefined;
  let dragging = false;
  let dragStart = { x: 0, y: 0, px: 0, py: 0 };

  // Entity Intel (Arkham-alternative) state
  const [stats, setStats] = createSignal<LabelStats | null>(null);
  const [searchQ, setSearchQ] = createSignal('');
  const [results, setResults] = createSignal<EntityLabel[]>([]);
  const [lookupResult, setLookupResult] = createSignal<EntityLabel | null>(null);
  const [syncing, setSyncing] = createSignal(false);
  const [tagAddr, setTagAddr] = createSignal('');
  const [tagName, setTagName] = createSignal('');
  const [tagCat, setTagCat] = createSignal('whale');
  const [tagChain, setTagChain] = createSignal('ethereum');

  const loadIntel = async (q = searchQ()) => {
    try {
      const [st, res] = await Promise.all([alphaApi.labelStats(), alphaApi.searchLabels(q, 60)]);
      setStats(st);
      setResults(res.items);
    } catch {
      // ignore
    }
  };

  const runTrace = async (addr = address(), ch = chain(), h = hops()) => {
    const clean = addr.trim();
    if (!clean) return;
    setTracing(true);
    setTraceErr(null);
    setSelectedNode(null);
    try {
      const res = await alphaApi.trace(clean, ch, h);
      setGraph(res);
      const resolvedChain = (res.chain || '').toLowerCase();
      if (['ethereum', 'arbitrum', 'base', 'optimism', 'bitcoin'].includes(resolvedChain)) {
        setChain(resolvedChain);
      }
      setPan({ x: 60, y: 50 });
      setZoom(0.85);
    } catch (e) {
      setTraceErr(e instanceof Error ? e.message : String(e));
    } finally {
      setTracing(false);
    }
  };

  void loadIntel('');
  void runTrace(PRESETS[0]!.address, PRESETS[0]!.chain, 2);

  const expandNode = async (node: TraceNode) => {
    const g = graph();
    if (!g) return;
    setTracing(true);
    setExpandNote(null);
    try {
      // Backend adds +1 to current_hop, so pass node.hop directly
      const extra = await alphaApi.expandTrace(node.address, node.hop, (node.chain || chain()).toLowerCase());
      const nodeMap = new Map(g.nodes.map((n) => [n.id, n]));
      let addedNodes = 0;
      for (const n of extra.nodes) {
        if (!nodeMap.has(n.id)) {
          nodeMap.set(n.id, n);
          addedNodes += 1;
        }
      }
      const edgeMap = new Map(g.edges.map((e) => [e.id, e]));
      let addedEdges = 0;
      for (const e of extra.edges) {
        if (!edgeMap.has(e.id)) {
          edgeMap.set(e.id, e);
          addedEdges += 1;
        }
      }
      setGraph({ ...g, nodes: Array.from(nodeMap.values()), edges: Array.from(edgeMap.values()) });
      if (addedNodes === 0 && addedEdges === 0) {
        setExpandNote('No further external outflows (terminal / already mapped).');
      } else if (addedNodes === 0 && addedEdges > 0) {
        setExpandNote(`Hop ${node.hop + 1}: +${addedEdges} loop edge${addedEdges > 1 ? 's' : ''} back to existing wallet${addedEdges > 1 ? 's' : ''} in graph.`);
      } else {
        setExpandNote(`Hop ${node.hop + 1}: +${addedNodes} address${addedNodes > 1 ? 'es' : ''}, +${addedEdges} flow${addedEdges > 1 ? 's' : ''}.`);
      }
    } catch (e) {
      setExpandNote(e instanceof Error ? e.message : 'Expand failed');
    } finally {
      setTracing(false);
    }
  };

  // Left-to-right hierarchical DAG coordinates by hop
  const layout = createMemo(() => {
    const g = graph();
    if (!g) return { nodes: [] as (TraceNode & { x: number; y: number })[], pos: new Map<string, { x: number; y: number }>() };
    const byHop = new Map<number, TraceNode[]>();
    for (const n of g.nodes) {
      const arr = byHop.get(n.hop) ?? [];
      arr.push(n);
      byHop.set(n.hop, arr);
    }
    const colW = 340;
    const rowH = 96;
    const pos = new Map<string, { x: number; y: number }>();
    const positioned: (TraceNode & { x: number; y: number })[] = [];
    const maxRows = Math.max(1, ...Array.from(byHop.values()).map((a) => a.length));
    const totalH = maxRows * rowH;
    for (const [hop, list] of Array.from(byHop.entries()).sort((a, b) => a[0] - b[0])) {
      const startY = Math.max(20, (totalH - list.length * rowH) / 2);
      list.forEach((n, idx) => {
        const x = hop * colW;
        const y = startY + idx * rowH;
        pos.set(n.id, { x, y });
        positioned.push({ ...n, x, y });
      });
    }
    return { nodes: positioned, pos };
  });

  const onPointerDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('g[data-node], .na-tracer-drawer, .na-tracer-controls, button, input, select, label, a')) return;
    dragging = true;
    dragStart = { x: e.clientX, y: e.clientY, px: pan().x, py: pan().y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    setPan({ x: dragStart.px + (e.clientX - dragStart.x), y: dragStart.py + (e.clientY - dragStart.y) });
  };
  const onPointerUp = () => {
    dragging = false;
  };
  const zoomAt = (targetZoom: number, cx: number, cy: number) => {
    const oldZ = zoom();
    const newZ = Math.max(0.25, Math.min(3, targetZoom));
    if (newZ === oldZ) return;
    const ratio = newZ / oldZ;
    const cur = pan();
    setPan({
      x: cx - (cx - cur.x) * ratio,
      y: cy - (cy - cur.y) * ratio,
    });
    setZoom(newZ);
  };
  const zoomByCenter = (delta: number) => {
    const rect = stageRef?.getBoundingClientRect();
    const cx = rect ? rect.width / 2 : 400;
    const cy = rect ? rect.height / 2 : 300;
    zoomAt(zoom() + delta, cx, cy);
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const rect = (stageRef ?? (e.currentTarget as HTMLElement)).getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const step = Math.max(-180, Math.min(180, e.deltaY));
    const factor = Math.exp(-step * 0.0012);
    zoomAt(zoom() * factor, mx, my);
  };

  const runLiveLookup = async () => {
    const q = searchQ().trim();
    if (!q) return;
    const res = await alphaApi.lookupLabel(q, chain());
    setLookupResult(res.label);
    await loadIntel(q);
  };

  const saveCustomTag = async (e: Event) => {
    e.preventDefault();
    if (!tagAddr().trim() || !tagName().trim()) return;
    await alphaApi.upsertLabel({
      address: tagAddr().trim(),
      name: tagName().trim(),
      category: tagCat(),
      chain: tagChain(),
      tags: [tagCat(), 'custom'],
    });
    setTagAddr('');
    setTagName('');
    await loadIntel(searchQ());
  };

  const triggerSync = async () => {
    setSyncing(true);
    try {
      await alphaApi.syncLabels();
      setTimeout(() => void loadIntel(searchQ()), 2500);
    } finally {
      setTimeout(() => setSyncing(false), 2500);
    }
  };

  return (
    <div class="na-tracer-shell">
      {/* ── Top Control Bar ── */}
      <div class="na-tracer-bar">
        <input
          class="na-input"
          style={{ flex: '1 1 300px', 'max-width': '440px' }}
          placeholder="Paste 0x / BTC address or BTC TXID to trace fund flows…"
          value={address()}
          onInput={(e) => {
            const v = e.currentTarget.value;
            setAddress(v);
            const t = v.trim();
            if (/^(bc1|1|3)[a-zA-Z0-9]{20,}$/.test(t) || /^[0-9a-fA-F]{64}$/.test(t)) {
              setChain('bitcoin');
            }
          }}
          onKeyDown={(e) => e.key === 'Enter' && void runTrace()}
        />
        <select class="na-input" prop:value={chain()} onChange={(e) => setChain(e.currentTarget.value)}>
          <option value="ethereum">Ethereum</option>
          <option value="arbitrum">Arbitrum</option>
          <option value="base">Base</option>
          <option value="optimism">Optimism</option>
          <option value="bitcoin">Bitcoin</option>
        </select>
        <select class="na-input" prop:value={String(hops())} onChange={(e) => setHops(Number(e.currentTarget.value))}>
          <option value="1">1 hop</option>
          <option value="2">2 hops</option>
          <option value="3">3 hops</option>
        </select>
        <button class="na-btn primary" onClick={() => void runTrace()} disabled={tracing()}>
          {tracing() ? 'Tracing…' : 'Trace'}
        </button>

        <div class="na-pills" style={{ 'margin-left': '4px' }}>
          <For each={PRESETS}>
            {(p) => (
              <button
                class="na-pill"
                style={{ padding: '3px 7px', 'font-size': '10.5px' }}
                onClick={() => {
                  setAddress(p.address);
                  setChain(p.chain);
                  setMode('canvas');
                  void runTrace(p.address, p.chain, hops());
                }}
              >
                {p.label}
              </button>
            )}
          </For>
        </div>

        <span style={{ flex: 1 }} />
        <div class="na-pills">
          <button class="na-pill" classList={{ on: mode() === 'canvas' }} onClick={() => setMode('canvas')}>Canvas</button>
          <button class="na-pill" classList={{ on: mode() === 'report' }} onClick={() => setMode('report')}>Report</button>
          <button class="na-pill" classList={{ on: mode() === 'intel' }} onClick={() => setMode('intel')}>
            Entity Intel ({stats()?.totalCount.toLocaleString() ?? '…'})
          </button>
        </div>
      </div>

      <Show when={traceErr()}>{(err) => <div style={{ padding: '8px 14px', color: '#f87171', background: '#160d0e' }}>{err()}</div>}</Show>

      {/* ── Mode 1: Interactive Pan/Zoom Fund Flow Canvas ── */}
      <Show when={mode() === 'canvas'}>
        <div
          ref={stageRef}
          class="na-tracer-stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onWheel={onWheel}
        >
          <svg width="100%" height="100%" style={{ display: 'block' }}>
            <defs>
              <marker id="na-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#475569" />
              </marker>
              <marker id="na-arrow-loop" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#f59e0b" />
              </marker>
            </defs>
            <g transform={`translate(${pan().x}, ${pan().y}) scale(${zoom()})`}>
              {/* Edges */}
              <For each={graph()?.edges ?? []}>
                {(edge) => {
                  const geom = createMemo(() => {
                    const pos = layout().pos;
                    const s = pos.get(edge.source);
                    const t = pos.get(edge.target);
                    if (!s || !t) return null;
                    const isSameCol = s.x === t.x;
                    const isBack = s.x > t.x;
                    const isLoop = isSameCol || isBack;

                    if (isSameCol) {
                      const isSelf = edge.source === edge.target;
                      const x1 = s.x + 210;
                      const y1 = isSelf ? s.y + 18 : s.y + 32;
                      const x2 = t.x + 210;
                      const y2 = isSelf ? t.y + 46 : t.y + 32;
                      const bow = isSelf ? 64 : Math.min(92, 52 + Math.abs(y2 - y1) * 0.14);
                      const cx = x1 + bow;
                      const d = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
                      const lx = x1 + bow * 0.75;
                      const ly = (y1 + y2) / 2;
                      return { isLoop, d, lx, ly };
                    }

                    if (isBack) {
                      const x1 = s.x + 56;
                      const y1 = s.y + 64;
                      const x2 = t.x + 154;
                      const y2 = t.y + 64;
                      const loopDrop = Math.max(y1, y2) + 46;
                      const d = `M ${x1} ${y1} C ${x1} ${loopDrop}, ${x2} ${loopDrop}, ${x2} ${y2}`;
                      const lx = (x1 + x2) / 2;
                      const ly = 0.125 * (y1 + y2) + 0.75 * loopDrop;
                      return { isLoop, d, lx, ly };
                    }

                    const x1 = s.x + 210;
                    const y1 = s.y + 32;
                    const x2 = t.x;
                    const y2 = t.y + 32;
                    const mx = (x1 + x2) / 2;
                    const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
                    const lx = mx;
                    const ly = (y1 + y2) / 2 - 4;
                    return { isLoop, d, lx, ly };
                  });
                  return (
                    <Show when={geom()}>
                      {(g) => (
                        <g>
                          <path
                            d={g().d}
                            fill="none"
                            stroke={g().isLoop ? '#f59e0b' : '#2e3340'}
                            stroke-width="1.5"
                            stroke-dasharray={g().isLoop ? '4 3' : undefined}
                            marker-end={g().isLoop ? 'url(#na-arrow-loop)' : 'url(#na-arrow)'}
                          />
                          <Show when={flowDots()}>
                            <path d={g().d} fill="none" stroke={g().isLoop ? '#fbbf24' : '#94a3b8'} stroke-width="2" stroke-linecap="round" class="na-flow-dots" />
                          </Show>
                          <rect x={g().lx - 38} y={g().ly - 9} width="76" height="16" rx="3" fill="#0d0f14" stroke={g().isLoop ? '#f59e0b' : '#232732'} />
                          <text x={g().lx} y={g().ly + 2} text-anchor="middle" fill={g().isLoop ? '#fde68a' : '#e4e4e7'} font-size="9.5" font-family="ui-monospace, monospace">
                            {g().isLoop ? '↺ ' : ''}{edge.amountUsd > 0 ? fmtUsd(edge.amountUsd) : `${edge.amountNative.toFixed(2)} ${edge.assetSymbol}`}
                          </text>
                        </g>
                      )}
                    </Show>
                  );
                }}
              </For>

              {/* Nodes */}
              <For each={layout().nodes}>
                {(n) => {
                  const stroke = categoryStroke(n.category, n.hop);
                  const isSel = () => selectedNode()?.id === n.id;
                  const isCopied = () => copiedAddr() === n.address;
                  return (
                    <g
                      data-node="1"
                      transform={`translate(${n.x}, ${n.y})`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => { setSelectedNode(n); setExpandNote(null); }}
                    >
                      <rect
                        width="210"
                        height="64"
                        rx="5"
                        fill={isSel() ? '#151922' : '#0d0f13'}
                        stroke={isSel() ? '#fafafa' : stroke}
                        stroke-width={isSel() || n.hop === 0 ? 1.8 : 1.1}
                      />
                      <rect x="0" y="0" width="4" height="64" rx="2" fill={stroke} />
                      <text x="12" y="19" fill="#fafafa" font-size="11" font-weight="600">
                        {(() => {
                          const raw = n.hop === 0 && !n.label.startsWith('Start') ? `Start · ${n.label}` : n.label;
                          return raw.length > 20 ? `${raw.slice(0, 19)}…` : raw;
                        })()}
                      </text>
                      <text x="12" y="35" fill="#71717a" font-size="9.5" font-family="ui-monospace, monospace">
                        {n.shortAddress || shortAddr(n.address)}
                      </text>
                      <g
                        class="na-node-copy"
                        transform="translate(154, 24)"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => copyAddress(n.address, e)}
                      >
                        <title>Copy {n.address}</title>
                        <rect
                          width="48"
                          height="16"
                          rx="3"
                          fill={isCopied() ? 'rgba(34, 197, 94, 0.16)' : '#161922'}
                          stroke={isCopied() ? '#22c55e' : '#2a2f3d'}
                          stroke-width="1"
                        />
                        <text
                          x="24"
                          y="11"
                          text-anchor="middle"
                          fill={isCopied() ? '#4ade80' : '#a1a1aa'}
                          font-size="8.5"
                          font-weight="600"
                          font-family="ui-monospace, monospace"
                        >
                          {isCopied() ? '✓ Copied' : 'Copy'}
                        </text>
                      </g>
                      <text x="12" y="52" fill="#a1a1aa" font-size="9.5" font-family="ui-monospace, monospace">
                        {n.balanceUsd > 0 ? `bal ${fmtUsd(n.balanceUsd)}` : `${n.txCount} txs`} · {n.chain}
                      </text>
                      <text x="200" y="19" text-anchor="end" fill={stroke} font-size="9" font-weight="600">
                        {n.category.toUpperCase()}
                      </text>
                    </g>
                  );
                }}
              </For>
            </g>
          </svg>

          {/* Bottom-left zoom & flow-dots controls */}
          <div class="na-tracer-controls" onPointerDown={(e) => e.stopPropagation()}>
            <button class="na-btn" style={{ padding: '2px 7px' }} onClick={() => zoomByCenter(-0.15)}>−</button>
            <span class="na-num" style={{ 'min-width': '38px', 'text-align': 'center' }}>{Math.round(zoom() * 100)}%</span>
            <button class="na-btn" style={{ padding: '2px 7px' }} onClick={() => zoomByCenter(0.15)}>+</button>
            <button class="na-btn" style={{ padding: '2px 7px' }} onClick={() => { setPan({ x: 60, y: 50 }); setZoom(0.85); }}>Fit</button>
            <label style={{ display: 'inline-flex', 'align-items': 'center', gap: '5px', 'margin-left': '6px', color: '#a1a1aa', cursor: 'pointer' }}>
              Flow dots
              <input type="checkbox" checked={flowDots()} onChange={(e) => setFlowDots(e.currentTarget.checked)} />
            </label>
          </div>

          {/* Right floating inspector drawer when a node is selected */}
          <Show when={selectedNode()}>
            {(n) => (
              <div class="na-tracer-drawer" onPointerDown={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', 'margin-bottom': '8px' }}>
                  <span class="na-badge info">Hop {n().hop} · {n().category}</span>
                  <button class="na-btn" style={{ padding: '2px 6px' }} onClick={() => setSelectedNode(null)}>✕</button>
                </div>
                <div style={{ 'font-size': '14px', 'font-weight': 700, color: '#fafafa' }}>{n().label}</div>
                <div class="na-addr-box" onClick={(e) => copyAddress(n().address, e)} title="Click to copy full wallet address">
                  <span class="na-num" style={{ 'font-size': '10.5px', 'word-break': 'break-all', color: '#a1a1aa', flex: 1, 'user-select': 'text' }}>
                    {n().address}
                  </span>
                  <button
                    type="button"
                    class="na-btn"
                    classList={{ copied: copiedAddr() === n().address }}
                    style={{ padding: '2px 7px', 'font-size': '10.5px', 'flex-shrink': 0 }}
                    onClick={(e) => copyAddress(n().address, e)}
                  >
                    {copiedAddr() === n().address ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <div style={{ display: 'grid', 'grid-template-columns': '1fr 1fr', gap: '8px', margin: '12px 0' }}>
                  <div class="na-mini-tok"><span class="na-muted" style={{ 'font-size': '10px' }}>Received</span><span class="na-num">{fmtUsd(n().totalReceivedUsd)}</span></div>
                  <div class="na-mini-tok"><span class="na-muted" style={{ 'font-size': '10px' }}>Sent</span><span class="na-num">{fmtUsd(n().totalSentUsd)}</span></div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button class="na-btn primary" style={{ flex: 1, 'justify-content': 'center' }} onClick={() => void expandNode(n())} disabled={tracing()}>
                    {tracing() ? 'Expanding…' : `Trace outflows → Hop ${n().hop + 1}`}
                  </button>
                  <button
                    class="na-btn"
                    onClick={() => {
                      setTagAddr(n().address);
                      const nc = (n().chain || chain()).toLowerCase();
                      setTagChain(['ethereum', 'arbitrum', 'base', 'bitcoin'].includes(nc) ? nc : 'ethereum');
                      setMode('intel');
                    }}
                  >
                    Tag
                  </button>
                </div>
                <Show when={expandNote()}>
                  <div style={{ 'margin-top': '8px', 'font-size': '11px', color: '#fbbf24', 'line-height': 1.4 }}>
                    {expandNote()}
                  </div>
                </Show>
              </div>
            )}
          </Show>
        </div>
      </Show>

      {/* ── Mode 2: Report View (Where the money went) ── */}
      <Show when={mode() === 'report'}>
        <div class="na-page">
          <div class="na-container">
            <Show when={graph()}>
              {(g) => (
                <>
                  <div>
                    <div class="na-eyebrow">TRACER REPORT · {g().chain.toUpperCase()}</div>
                    <h1 class="na-h1" style={{ 'font-size': '22px' }}>{g().title}</h1>
                    <div class="na-sub na-num" style={{ display: 'flex', 'align-items': 'center', gap: '8px', 'flex-wrap': 'wrap' }}>
                      <span>{g().rootAddress}</span>
                      <button
                        type="button"
                        class="na-copy-inline"
                        classList={{ copied: copiedAddr() === g().rootAddress }}
                        onClick={(e) => copyAddress(g().rootAddress, e)}
                      >
                        {copiedAddr() === g().rootAddress ? '✓ Copied' : 'Copy'}
                      </button>
                      <span>· Total traced {fmtUsd(g().totalTracedUsd)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'grid', 'grid-template-columns': 'repeat(4, minmax(0, 1fr))', gap: '12px' }}>
                    <div class="na-card"><div class="na-muted">To Mixers</div><div class="na-num na-bear" style={{ 'font-size': '20px', 'font-weight': 700, 'margin-top': '6px' }}>{fmtUsd(g().summary.toMixersUsd)}</div></div>
                    <div class="na-card"><div class="na-muted">To Exchanges (CEX)</div><div class="na-num" style={{ 'font-size': '20px', 'font-weight': 700, color: '#f59e0b', 'margin-top': '6px' }}>{fmtUsd(g().summary.toExchangesUsd)}</div></div>
                    <div class="na-card"><div class="na-muted">To Bridges</div><div class="na-num" style={{ 'font-size': '20px', 'font-weight': 700, color: '#c084fc', 'margin-top': '6px' }}>{fmtUsd(g().summary.toBridgesUsd)}</div></div>
                    <div class="na-card"><div class="na-muted">Still Held</div><div class="na-num na-bull" style={{ 'font-size': '20px', 'font-weight': 700, 'margin-top': '6px' }}>{fmtUsd(g().summary.stillHeldUsd)}</div></div>
                  </div>
                  <div class="na-card">
                    <div class="na-card-title" style={{ 'margin-bottom': '10px' }}>Where the money went</div>
                    <table class="na-table">
                      <thead><tr><th>Entity / Label</th><th>Category</th><th>Address</th><th>Amount</th><th>Share</th></tr></thead>
                      <tbody>
                        <For each={g().summary.destinations}>
                          {(d) => (
                            <tr>
                              <td style={{ 'font-weight': 600, color: '#fafafa' }}>{d.label}</td>
                              <td><span class="na-badge">{d.category}</span></td>
                              <td class="na-num">
                                <button
                                  type="button"
                                  class="na-copy-inline"
                                  classList={{ copied: copiedAddr() === d.address }}
                                  title={`Copy ${d.address}`}
                                  onClick={(e) => copyAddress(d.address, e)}
                                >
                                  <span>{shortAddr(d.address)}</span>
                                  <span class="na-copy-tag">{copiedAddr() === d.address ? '✓' : 'Copy'}</span>
                                </button>
                              </td>
                              <td class="na-num">{fmtUsd(d.amountUsd)}</td>
                              <td class="na-num na-muted">{d.pct.toFixed(1)}%</td>
                            </tr>
                          )}
                        </For>
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Show>
          </div>
        </div>
      </Show>

      {/* ── Mode 3: Open-Source Entity Intelligence (Arkham Alternative) ── */}
      <Show when={mode() === 'intel'}>
        <div class="na-page">
          <div class="na-container">
            <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'flex-end', gap: '12px', 'flex-wrap': 'wrap' }}>
              <div>
                <div class="na-eyebrow">ENTITY INTELLIGENCE · OPEN-SOURCE ARKHAM ALTERNATIVE</div>
                <h1 class="na-h1" style={{ 'font-size': '22px' }}>{stats()?.totalCount.toLocaleString() ?? 0} labeled entities</h1>
                <div class="na-sub">
                  Curated institutional registry ({stats()?.curatedCount ?? 0}) + GitHub Etherscan/Arbiscan/Basescan/Optimism ({stats()?.remoteCount.toLocaleString() ?? 0}) + Blockscout v2 live lookup + Custom ({stats()?.customCount ?? 0}).
                </div>
              </div>
              <button class="na-btn" onClick={() => void triggerSync()} disabled={syncing()}>
                {syncing() ? 'Syncing GitHub datasets…' : 'Sync Open Datasets'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', 'flex-wrap': 'wrap' }}>
              <input
                class="na-input"
                style={{ flex: 1 }}
                placeholder="Search entity (Wintermute, Binance, Tornado, Vitalik) or paste 0x / BTC address…"
                value={searchQ()}
                onInput={(e) => { setSearchQ(e.currentTarget.value); void loadIntel(e.currentTarget.value); }}
              />
              <button class="na-btn primary" onClick={() => void runLiveLookup()}>Live Lookup (Blockscout / ENS / BTC)</button>
            </div>

            <Show when={lookupResult()}>
              {(r) => (
                <div class="na-card" style={{ 'border-color': '#38bdf8' }}>
                  <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center' }}>
                    <div>
                      <div style={{ 'font-weight': 700, color: '#fafafa', 'font-size': '14px' }}>{r().name}</div>
                      <div class="na-num na-muted" style={{ 'font-size': '11px' }}>{r().address} · {r().source}</div>
                    </div>
                    <span class="na-badge info">{r().category}</span>
                  </div>
                </div>
              )}
            </Show>

            <form onSubmit={saveCustomTag} class="na-card" style={{ display: 'flex', gap: '8px', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
              <input class="na-input" style={{ flex: '2 1 240px' }} placeholder="0x / BTC address" value={tagAddr()} onInput={(e) => setTagAddr(e.currentTarget.value)} />
              <input class="na-input" style={{ flex: '1 1 160px' }} placeholder="Custom entity label" value={tagName()} onInput={(e) => setTagName(e.currentTarget.value)} />
              <select class="na-input" prop:value={tagCat()} onChange={(e) => setTagCat(e.currentTarget.value)}>
                <option value="whale">Whale</option>
                <option value="cex">CEX</option>
                <option value="fund">Fund / MM</option>
                <option value="bridge">Bridge</option>
                <option value="mixer">Mixer</option>
                <option value="exploiter">Exploiter</option>
              </select>
              <select class="na-input" prop:value={tagChain()} onChange={(e) => setTagChain(e.currentTarget.value)}>
                <option value="ethereum">Ethereum</option>
                <option value="arbitrum">Arbitrum</option>
                <option value="base">Base</option>
                <option value="bitcoin">Bitcoin</option>
              </select>
              <button class="na-btn primary" type="submit">Save Custom Tag</button>
            </form>

            <div class="na-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table class="na-table">
                <thead><tr><th>Entity / Name</th><th>Category</th><th>Chain</th><th>Address</th><th>Source</th><th /></tr></thead>
                <tbody>
                  <For each={results()}>
                    {(item) => (
                      <tr>
                        <td style={{ 'font-weight': 600, color: '#fafafa' }}>{item.name}</td>
                        <td><span class="na-badge" classList={{ bear: item.risk === 'high', warn: item.category === 'cex', info: item.category === 'fund' }}>{item.category}</span></td>
                        <td class="na-muted">{item.chain}</td>
                        <td class="na-num">
                          <button
                            type="button"
                            class="na-copy-inline"
                            classList={{ copied: copiedAddr() === item.address }}
                            title={`Copy ${item.address}`}
                            onClick={(e) => copyAddress(item.address, e)}
                          >
                            <span>{shortAddr(item.address)}</span>
                            <span class="na-copy-tag">{copiedAddr() === item.address ? '✓' : 'Copy'}</span>
                          </button>
                        </td>
                        <td class="na-muted" style={{ 'font-size': '11px' }}>{item.source}</td>
                        <td style={{ 'text-align': 'right' }}>
                          <button
                            class="na-btn"
                            onClick={() => {
                              const ic = (item.chain || 'ethereum').toLowerCase();
                              const validChain = ['ethereum', 'arbitrum', 'base', 'optimism', 'bitcoin'].includes(ic) ? ic : 'ethereum';
                              setAddress(item.address);
                              setChain(validChain);
                              setMode('canvas');
                              void runTrace(item.address, validChain, hops());
                            }}
                          >
                            Trace →
                          </button>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}
