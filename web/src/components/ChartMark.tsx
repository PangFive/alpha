/**
 * Subtle DexFlow watermark at the bottom-left of a live chart pane.
 */
export function ChartMark(props: { x: number; y: number; paused: boolean }) {
  return (
    <div
      class="chart-mark"
      style={{ left: `${props.x}px`, top: `${props.y}px`, opacity: '0.45', 'pointer-events': 'none' }}
      aria-hidden="true"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="color-mix(in oklab, var(--primary) 14%, var(--bg))" stroke="var(--primary)" stroke-width="1.4" />
        <path d="M6.5 15.5L10.5 11.5L13.5 14L17.5 8.5" stroke="var(--bull)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="17.5" cy="8.5" r="1.6" fill="var(--primary)" />
      </svg>
    </div>
  );
}
