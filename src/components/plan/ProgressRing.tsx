"use client";

interface ProgressRingProps {
  pct: number;
  size?: number;
  label?: string;
  sublabel?: string;
}

/** Circular progress indicator (SVG). pct is 0–100. */
export default function ProgressRing({
  pct,
  size = 128,
  label,
  sublabel,
}: ProgressRingProps) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      role="img"
      aria-label={`${label ?? `${clamped}%`}${sublabel ? ` ${sublabel}` : ""}`}
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--color-border)"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--color-primary-strong)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display tnum text-4xl font-bold leading-none text-text-main">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="mt-1.5 max-w-[5.5rem] text-center text-xs leading-tight text-text-muted">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
