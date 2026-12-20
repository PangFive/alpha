/** DexFlow mark and wordmark for the top navigation bar. */
export function Brand() {
  return (
    <div class="brand">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="color-mix(in oklab, var(--primary) 18%, var(--bg))" stroke="var(--primary)" stroke-width="1.5" />
        <path d="M6.5 15.5L10.5 11.5L13.5 14L17.5 8.5" stroke="var(--bull)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="17.5" cy="8.5" r="1.7" fill="var(--primary)" />
      </svg>
      <span class="brand-name" aria-hidden="true">
        <b>Dex</b>Flow
      </span>
    </div>
  );
}
