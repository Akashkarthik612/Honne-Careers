// Shared brand icon for headers, sign-in and agent avatars.
export function HonneMark({ width = 22, height = 20 }) {
  return <img src="/favicon.svg?v=2" width={width} height={height} alt="" aria-hidden="true" style={{ objectFit: 'contain', display: 'block' }} />;
}

// Mark in its rounded tile, as it sits beside the wordmark.
export function HonneTile({ size = 30 }) {
  return <HonneMark width={size} height={size} />;
}

export function Wordmark({ size = 19 }) {
  return (
    <span className="hc-disp" style={{ fontWeight: 800, fontSize: size, letterSpacing: '-0.03em' }}>
      Honne <span style={{ fontWeight: 600, color: 'var(--hc-ink-muted)' }}>Careers</span>
    </span>
  );
}
