import { createSignal, For, Show } from 'solid-js';
import { alphaApi, timeAgo, type AlphaSettings, type SignalSource } from '../lib/alpha';
import type { SourcesPanelState } from '../workspace/model';
import './alpha-panels.css';

export function AlphaSourcesPanel(_props: { panel?: SourcesPanelState }) {
  const [sources, setSources] = createSignal<SignalSource[]>([]);
  const [settings, setSettings] = createSignal<AlphaSettings>({ heliusApiKey: '', llmApiKey: '', llmBaseUrl: '', llmModel: '', pingMinUsd: 10000, soundEnabled: true });
  const [name, setName] = createSignal('');
  const [kind, setKind] = createSignal('x_account');
  const [handle, setHandle] = createSignal('');
  const [weight, setWeight] = createSignal(75);
  const [savedMsg, setSavedMsg] = createSignal('');

  const load = async () => {
    const res = await alphaApi.sources();
    setSources(res.sources);
    setSettings(res.settings);
  };
  void load();

  const addSource = async (e: Event) => {
    e.preventDefault();
    if (!name().trim() || !handle().trim()) return;
    await alphaApi.addSource({ name: name().trim(), kind: kind(), handleOrUrl: handle().trim(), weight: weight() });
    setName('');
    setHandle('');
    await load();
  };

  const toggle = async (id: string) => {
    await alphaApi.toggleSource(id);
    await load();
  };

  const del = async (id: string) => {
    await alphaApi.deleteSource(id);
    await load();
  };

  const saveSettings = async (e: Event) => {
    e.preventDefault();
    const saved = await alphaApi.updateSettings(settings());
    setSettings(saved);
    setSavedMsg('Saved');
    setTimeout(() => setSavedMsg(''), 2000);
  };

  return (
    <div class="na-page">
      <div class="na-container" style={{ 'max-width': '1040px' }}>
        <div>
          <div class="na-eyebrow">SOURCES · SIGNAL FEED & SETTINGS</div>
          <h1 class="na-h1" style={{ 'font-size': '24px' }}>Alpha Sources</h1>
          <div class="na-sub">Configure X accounts, Telegram channels, smart wallet lists, and ping thresholds.</div>
        </div>

        <form onSubmit={addSource} class="na-card" style={{ display: 'flex', gap: '8px', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
          <input class="na-input" style={{ flex: '1 1 180px' }} placeholder="Source name" value={name()} onInput={(e) => setName(e.currentTarget.value)} />
          <select class="na-input" prop:value={kind()} onChange={(e) => setKind(e.currentTarget.value)}>
            <option value="x_account">X Account</option>
            <option value="telegram">Telegram</option>
            <option value="smart_list">Smart List</option>
            <option value="rss">RSS</option>
          </select>
          <input class="na-input" style={{ flex: '2 1 220px' }} placeholder="@handle or URL" value={handle()} onInput={(e) => setHandle(e.currentTarget.value)} />
          <input class="na-input na-num" style={{ width: '74px' }} type="number" min="1" max="100" value={weight()} onInput={(e) => setWeight(Number(e.currentTarget.value) || 50)} />
          <button class="na-btn primary" type="submit">+ Add source</button>
        </form>

        <div class="na-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table class="na-table">
            <thead><tr><th>Name</th><th>Kind</th><th>Handle / URL</th><th>Weight</th><th>Added</th><th /></tr></thead>
            <tbody>
              <For each={sources()}>
                {(s) => (
                  <tr>
                    <td style={{ 'font-weight': 600, color: s.enabled ? '#fafafa' : '#71717a' }}>{s.name}</td>
                    <td><span class="na-badge">{s.kind}</span></td>
                    <td class="na-num na-muted">{s.handleOrUrl}</td>
                    <td class="na-num">{s.weight}</td>
                    <td class="na-num na-muted">{timeAgo(s.addedAt)} ago</td>
                    <td style={{ 'text-align': 'right', display: 'flex', gap: '6px', 'justify-content': 'flex-end' }}>
                      <button class="na-btn" onClick={() => void toggle(s.id)}>{s.enabled ? 'Enabled' : 'Paused'}</button>
                      <button class="na-btn danger" onClick={() => void del(s.id)}>Delete</button>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>

        <form onSubmit={saveSettings} class="na-card" style={{ display: 'flex', 'flex-direction': 'column', gap: '12px' }}>
          <div class="na-card-title">
            <span>Ping & AI Recap Settings</span>
            <Show when={savedMsg()}><span class="na-badge bull">{savedMsg()}</span></Show>
          </div>
          <div style={{ display: 'grid', 'grid-template-columns': 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
            <label style={{ display: 'flex', 'flex-direction': 'column', gap: '4px', 'font-size': '11.5px', color: '#a1a1aa' }}>
              Min Ping Size (USD)
              <input class="na-input na-num" type="number" value={settings().pingMinUsd} onInput={(e) => setSettings({ ...settings(), pingMinUsd: Number(e.currentTarget.value) || 0 })} />
            </label>
            <label style={{ display: 'flex', 'flex-direction': 'column', gap: '4px', 'font-size': '11.5px', color: '#a1a1aa' }}>
              Optional LLM Model (for AI narrative recaps)
              <input class="na-input" placeholder="e.g. gpt-4o-mini" value={settings().llmModel} onInput={(e) => setSettings({ ...settings(), llmModel: e.currentTarget.value })} />
            </label>
            <label style={{ display: 'flex', 'flex-direction': 'column', gap: '4px', 'font-size': '11.5px', color: '#a1a1aa' }}>
              Optional LLM Base URL
              <input class="na-input" placeholder="https://api.openai.com/v1" value={settings().llmBaseUrl} onInput={(e) => setSettings({ ...settings(), llmBaseUrl: e.currentTarget.value })} />
            </label>
            <label style={{ display: 'flex', 'flex-direction': 'column', gap: '4px', 'font-size': '11.5px', color: '#a1a1aa' }}>
              Optional LLM API Key
              <input class="na-input" type="password" placeholder="sk-…" value={settings().llmApiKey} onInput={(e) => setSettings({ ...settings(), llmApiKey: e.currentTarget.value })} />
            </label>
          </div>
          <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center' }}>
            <label style={{ display: 'inline-flex', 'align-items': 'center', gap: '6px', color: '#a1a1aa', cursor: 'pointer' }}>
              <input type="checkbox" checked={settings().soundEnabled} onChange={(e) => setSettings({ ...settings(), soundEnabled: e.currentTarget.checked })} />
              Play sound on high-value pings
            </label>
            <button class="na-btn primary" type="submit">Save settings</button>
          </div>
        </form>
      </div>
    </div>
  );
}
