/** Client for DexFlow Alpha & Open-Source Entity Intelligence (/api/alpha/*). */
import { createSignal } from 'solid-js';

export interface EntityLabel {
  address: string;
  name: string;
  entity: string;
  category: string;
  chain: string;
  source: string;
  risk: string;
  tags: string[];
}

export interface LabelStats {
  curatedCount: number;
  remoteCount: number;
  customCount: number;
  totalCount: number;
  lastSyncedAt: number;
  sources: string[];
}

// ── Narratives ───────────────────────────────────────────────────────────────

export interface NarrativeToken {
  id: string;
  symbol: string;
  name: string;
  chain: string;
  address: string;
  priceUsd: number;
  change24h: number;
  change1h: number;
  marketCap: number;
  volume24h: number;
  liquidityUsd: number;
  pairUrl: string;
  imageUrl?: string | null;
  sparkline: number[];
  narrativeTag: string;
  trackedCount: number;
  callerCount: number;
  ageDays: number;
  peakMultiple: number;
  drawdownFromPeakPct: number;
  crossedAtWib?: string | null;
}

export interface RecapTokenRef {
  symbol: string;
  change24h: number;
  marketCap: number;
  volume24h: number;
}

export interface NarrativeBullet {
  index: number;
  theme: string;
  summary: string;
  tokens: RecapTokenRef[];
}

export interface NarrativeRecapBlock {
  id: string;
  session: string;
  label: string;
  windowWib: string;
  updatedAtWib: string;
  headline: string;
  bullets: NarrativeBullet[];
  passedFilterCount: number;
}

export interface HourlyTokenChip {
  symbol: string;
  imageUrl?: string | null;
  chain: string;
  change24h: number;
}

export interface HourlyBucket {
  hourLabel: string;
  isNow: boolean;
  newCount: number;
  archived: boolean;
  tokens: HourlyTokenChip[];
}

export interface FeedCounts {
  all: number;
  recaps: number;
  trackedBuys: number;
  consensus: number;
}

export interface TopCaller {
  rank: number;
  handle: string;
  winRate: number;
  bestCall: string;
  multiple: string;
  calls7d: number;
}

export interface NarrativesResponse {
  updatedAt: number;
  headline: string;
  subheadline: string;
  llmPowered: boolean;
  recaps: NarrativeRecapBlock[];
  hourly: HourlyBucket[];
  runningNow: NarrativeToken[];
  crossedOneMillion: NarrativeToken[];
  feedCounts: FeedCounts;
  topCallers: TopCaller[];
}

// ── Ping & Watch ─────────────────────────────────────────────────────────────

export interface WatchedWallet {
  id: string;
  address: string;
  label: string;
  chain: string;
  category: string;
  addedAt: number;
  notes?: string | null;
}

export interface PingEvent {
  id: string;
  timestamp: number;
  kind: string;
  chain: string;
  title: string;
  subtitle: string;
  tokenSymbol: string;
  tokenAddress?: string | null;
  usdValue: number;
  marketCap?: number | null;
  side: string;
  walletCount: number;
  wallets: string[];
  txHash?: string | null;
  read: boolean;
}

export interface PingFeedResponse {
  unreadCount: number;
  totalCount: number;
  events: PingEvent[];
  wallets: WatchedWallet[];
  updatedAt: number;
}

// ── Market / Trench Index ────────────────────────────────────────────────────

export interface HistoryComparison {
  avg90d: number;
  delta90d: number;
  avg1y: number;
  delta1y: number;
}

export interface IndexDriver {
  id: string;
  label: string;
  weightPct: number;
  score: number;
  rawDisplay: string;
}

export interface DailyScorePoint {
  date: string;
  score: number;
  zone: string;
}

export interface PeakPoint {
  score: number;
  date: string;
}

export interface MarketKpis {
  dexVolume24h: number;
  dexVolumeChange24h: number;
  launchpadVolume24h: number;
  botFees24h: number;
  newLaunches24h: number;
  chainsTracked: number;
}

export interface ChainVolumeRow {
  chain: string;
  volume24h: number;
  sharePct: number;
  change24h: number;
}

export interface MindshareRow {
  sector: string;
  sharePct: number;
  change24hPct: number;
  volume24h: number;
  topTokens: string[];
  sentiment: string;
}

export interface MarketIndexResponse {
  score: number;
  zone: string;
  deltaVsYesterday: number;
  updatedAt: number;
  historyComparison: HistoryComparison;
  drivers: IndexDriver[];
  last30Days: DailyScorePoint[];
  calendar12Months: DailyScorePoint[];
  peak12m: PeakPoint;
  kpis: MarketKpis;
  chainsBreakdown: ChainVolumeRow[];
  mindshare: MindshareRow[];
}

// ── Tracer ───────────────────────────────────────────────────────────────────

export interface TraceNode {
  id: string;
  address: string;
  shortAddress: string;
  label: string;
  category: string;
  chain: string;
  hop: number;
  balanceNative: number;
  balanceUsd: number;
  totalReceivedUsd: number;
  totalSentUsd: number;
  txCount: number;
}

export interface TraceEdge {
  id: string;
  source: string;
  target: string;
  amountUsd: number;
  amountNative: number;
  assetSymbol: string;
  txCount: number;
  latestTxHash?: string | null;
  latestTimestamp?: number | null;
}

export interface TraceDestination {
  label: string;
  category: string;
  address: string;
  amountUsd: number;
  pct: number;
}

export interface TraceSummary {
  toMixersUsd: number;
  toExchangesUsd: number;
  toBridgesUsd: number;
  stillHeldUsd: number;
  destinations: TraceDestination[];
}

export interface TraceGraphResponse {
  id: string;
  title: string;
  rootAddress: string;
  chain: string;
  isLive: boolean;
  generatedAt: number;
  totalTracedUsd: number;
  nodes: TraceNode[];
  edges: TraceEdge[];
  summary: TraceSummary;
}

// ── Sources & Settings ───────────────────────────────────────────────────────

export interface SignalSource {
  id: string;
  name: string;
  kind: string;
  handleOrUrl: string;
  enabled: boolean;
  weight: number;
  notes?: string | null;
  addedAt: number;
}

export interface AlphaSettings {
  heliusApiKey: string;
  llmApiKey: string;
  llmBaseUrl: string;
  llmModel: string;
  pingMinUsd: number;
  soundEnabled: boolean;
}

export interface SourcesResponse {
  sources: SignalSource[];
  settings: AlphaSettings;
}

export interface LeaderboardTrader {
  address: string;
  displayName: string;
  accountValue: number;
  roiDay: number;
  roiWeek: number;
  roiMonth: number;
  pnlWeek: number;
  volWeek: number;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/alpha${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const alphaApi = {
  narratives: (chain = 'all') => req<NarrativesResponse>(`/narratives?chain=${encodeURIComponent(chain)}`),
  leaderboard: () => req<{ items: LeaderboardTrader[] }>('/leaderboard'),
  market: () => req<MarketIndexResponse>('/market'),
  pings: () => req<PingFeedResponse>('/pings'),
  markAllPingsRead: () => req<{ ok: boolean }>('/pings/read-all', { method: 'POST' }),
  markPingRead: (id: string) => req<{ ok: boolean }>(`/pings/${encodeURIComponent(id)}/read`, { method: 'POST' }),
  addWallet: (body: { address: string; label?: string; chain?: string; category?: string; notes?: string }) =>
    req<WatchedWallet>('/wallets', { method: 'POST', body: JSON.stringify(body) }),
  removeWallet: (id: string) => req<{ ok: boolean }>(`/wallets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  trace: (address: string, chain = 'ethereum', hops = 2) =>
    req<TraceGraphResponse>(`/trace?address=${encodeURIComponent(address)}&chain=${encodeURIComponent(chain)}&hops=${hops}`),
  expandTrace: (address: string, hop: number, chain = 'ethereum') =>
    req<{ nodes: TraceNode[]; edges: TraceEdge[] }>(`/trace/expand?address=${encodeURIComponent(address)}&hop=${hop}&chain=${encodeURIComponent(chain)}`),
  labelStats: () => req<LabelStats>('/labels/stats'),
  searchLabels: (q: string, limit = 60) => req<{ items: EntityLabel[]; count: number }>(`/labels/search?q=${encodeURIComponent(q)}&limit=${limit}`),
  lookupLabel: (address: string, chain = 'ethereum') => req<{ found: boolean; label: EntityLabel | null }>(`/labels/lookup/${encodeURIComponent(address)}?chain=${encodeURIComponent(chain)}`),
  upsertLabel: (body: { address: string; name: string; entity?: string; category?: string; chain?: string; tags?: string[] }) =>
    req<EntityLabel>('/labels', { method: 'POST', body: JSON.stringify(body) }),
  syncLabels: () => req<{ ok: boolean; status: string }>('/labels/sync', { method: 'POST' }),
  sources: () => req<SourcesResponse>('/sources'),
  addSource: (body: { name: string; kind: string; handleOrUrl: string; weight?: number; notes?: string }) =>
    req<SignalSource>('/sources', { method: 'POST', body: JSON.stringify(body) }),
  toggleSource: (id: string) => req<{ ok: boolean }>(`/sources/${encodeURIComponent(id)}/toggle`, { method: 'POST' }),
  deleteSource: (id: string) => req<{ ok: boolean }>(`/sources/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  updateSettings: (body: AlphaSettings) => req<AlphaSettings>('/settings', { method: 'PUT', body: JSON.stringify(body) }),
};

export function fmtUsd(v: number | undefined | null): string {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '$0';
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (abs > 0 && abs < 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(0)}`;
}

export function fmtPct(v: number | undefined | null): string {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '0%';
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
}

export function shortAddr(a: string): string {
  if (!a || a.length < 14) return a;
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function timeAgo(tsMs: number): string {
  if (!tsMs) return '';
  const diff = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function zoneColor(zone: string): string {
  switch ((zone || '').toLowerCase()) {
    case 'dead':
      return '#52525b';
    case 'cold':
      return '#38bdf8';
    case 'warm':
      return '#eab308';
    case 'hot':
      return '#f43f5e';
    case 'euphoria':
      return '#a855f7';
    default:
      return '#38bdf8';
  }
}

export function scoreToZone(score: number): string {
  if (score < 20) return 'Dead';
  if (score < 40) return 'Cold';
  if (score < 60) return 'Warm';
  if (score < 80) return 'Hot';
  return 'Euphoria';
}

export function txExplorerUrl(chain: string, hash?: string | null): string | null {
  if (!hash) return null;
  if (hash.startsWith('http://') || hash.startsWith('https://')) return hash;
  switch ((chain || '').toLowerCase()) {
    case 'ethereum':
      return `https://etherscan.io/tx/${hash}`;
    case 'arbitrum':
      return `https://arbiscan.io/tx/${hash}`;
    case 'base':
      return `https://basescan.org/tx/${hash}`;
    case 'optimism':
      return `https://optimistic.etherscan.io/tx/${hash}`;
    case 'bitcoin':
      return `https://mempool.space/tx/${hash}`;
    case 'hyperliquid':
      return `https://app.hyperliquid.xyz/explorer/tx/${hash}`;
    default:
      return null;
  }
}

// ── Real-Time SSE Hub (/api/alpha/stream) ────────────────────────────────────

const [streamConnected, setStreamConnected] = createSignal(false);
const [livePings, setLivePings] = createSignal<PingFeedResponse | null>(null);
const [liveNarratives, setLiveNarratives] = createSignal<NarrativesResponse | null>(null);
const [liveMarket, setLiveMarket] = createSignal<MarketIndexResponse | null>(null);
const [lastNewPing, setLastNewPing] = createSignal<PingEvent | null>(null);

let es: EventSource | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export function ensureAlphaStream(): void {
  if (es || typeof window === 'undefined' || typeof EventSource === 'undefined') return;
  const connect = () => {
    try {
      es = new EventSource('/api/alpha/stream');
      es.addEventListener('connected', () => setStreamConnected(true));
      es.addEventListener('pings', (ev) => {
        try {
          setLivePings(JSON.parse((ev as MessageEvent).data) as PingFeedResponse);
        } catch {
          // ignore malformed
        }
      });
      es.addEventListener('ping_new', (ev) => {
        try {
          const arr = JSON.parse((ev as MessageEvent).data) as PingEvent[];
          if (arr.length > 0) setLastNewPing(arr[0]!);
        } catch {
          // ignore
        }
      });
      es.addEventListener('narratives', (ev) => {
        try {
          setLiveNarratives(JSON.parse((ev as MessageEvent).data) as NarrativesResponse);
        } catch {
          // ignore
        }
      });
      es.addEventListener('market', (ev) => {
        try {
          setLiveMarket(JSON.parse((ev as MessageEvent).data) as MarketIndexResponse);
        } catch {
          // ignore
        }
      });
      es.onerror = () => {
        setStreamConnected(false);
        es?.close();
        es = null;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connect, 4000);
      };
    } catch {
      setStreamConnected(false);
    }
  };
  connect();
}

export const alphaStream = {
  connected: streamConnected,
  pings: livePings,
  narratives: liveNarratives,
  market: liveMarket,
  lastNewPing,
};
