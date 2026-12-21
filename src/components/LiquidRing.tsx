import { useId } from 'react';

interface LiquidRingProps {
  /** Current value, e.g. a 1-5 check-in score. */
  value: number;
  /** Maximum value the ring represents. */
  max?: number;
  /** Accessible name, e.g. "Mood". */
  label: string;
  /** Pixel size of the square gauge. */
  size?: number;
}

/**
 * Circular gauge whose fill rises like liquid with an animated wave.
 * Purely presentational: the value is exposed as an accessible image label.
 */
export function LiquidRing({ value, max = 5, label, size = 64 }: LiquidRingProps) {
  const clipId = `liquid-clip-${useId().replace(/:/g, '')}`;
  const pct = Math.min(1, Math.max(0, value / max));
  // The circle spans y=6..94; push the liquid group down by the unfilled share.
  const offset = (1 - pct) * 100;

  return (
    <div
      role="img"
      aria-label={`${label}: ${value} of ${max}`}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <circle cx="50" cy="50" r="44" />
          </clipPath>
        </defs>

        <circle cx="50" cy="50" r="44" fill="var(--soft)" />

        <g clipPath={`url(#${clipId})`}>
          <g
            style={{
              transform: `translateY(${offset}px)`,
              transition: 'transform 900ms var(--ease-smooth)',
            }}
          >
            <g className="liquid-wave">
              {/* Two wave periods wide so the translate loop is seamless */}
              <path
                d="M-100 12 Q-75 2 -50 12 T0 12 T50 12 T100 12 T150 12 T200 12 V130 H-100 Z"
                fill="var(--accent)"
                opacity="0.55"
              />
              <path
                d="M-100 18 Q-75 8 -50 18 T0 18 T50 18 T100 18 T150 18 T200 18 V130 H-100 Z"
                fill="var(--accent)"
              />
            </g>
          </g>
        </g>

        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="var(--line)"
          strokeWidth="2"
        />
      </svg>

      {/* Number sits on a surface disc so contrast holds at any fill level */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="flex h-[60%] w-[60%] items-center justify-center rounded-full bg-surface font-display text-base font-medium text-ink shadow-xs">
          {value}
        </span>
      </span>
    </div>
  );
}
