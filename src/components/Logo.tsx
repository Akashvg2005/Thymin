export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 128 128"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="128" height="128" rx="34" fill="var(--accent)" />
        <path
          d="M26 74c12-26 28-26 38-10s26 16 38-10"
          stroke="var(--on-accent)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M26 52c12 26 28 26 38 10s26-16 38 10"
          stroke="var(--on-accent)"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.7"
        />
        <circle cx="64" cy="64" r="7" fill="var(--on-accent)" />
      </svg>
      <span className="font-display text-xl font-medium tracking-tight text-ink">
        MindMotion
      </span>
    </span>
  );
}
