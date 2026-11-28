/** Government emblem mark used on the login screen and portal header. */
export function Emblem({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary-600 text-on-primary shadow-xs"
      style={{ width: size, height: size }}
      aria-label="State emblem placeholder"
      role="img"
    >
      <svg viewBox="0 0 40 40" width={size * 0.7} height={size * 0.7} aria-hidden>
        <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i * Math.PI * 2) / 24;
          const r = (n: number) => Math.round(n * 100) / 100;
          return (
            <line
              key={i}
              x1={r(20 + Math.cos(a) * 6)}
              y1={r(20 + Math.sin(a) * 6)}
              x2={r(20 + Math.cos(a) * 15)}
              y2={r(20 + Math.sin(a) * 15)}
              stroke="currentColor"
              strokeWidth="1"
            />
          );
        })}
        <circle cx="20" cy="20" r="4" fill="currentColor" />
      </svg>
    </span>
  );
}
