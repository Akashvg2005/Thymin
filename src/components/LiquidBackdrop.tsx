/**
 * Decorative full-screen backdrop: two slow-morphing liquid light blobs and a
 * faint film-grain texture. Purely visual, hidden from assistive tech, and
 * non-interactive. Motion is disabled by the global reduced-motion rules.
 */
export function LiquidBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <span className="liquid-blob liquid-blob--a" />
      <span className="liquid-blob liquid-blob--b" />
      <span className="grain-layer" />
    </div>
  );
}
