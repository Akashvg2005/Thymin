/**
 * Dynamic full-screen liquid backdrop: morphing translucent light blobs that
 * subtly shift palette across routes and themes, plus a faint film-grain layer.
 * Hidden from assistive tech and disabled under prefers-reduced-motion.
 */
export function LiquidBackdrop({ routePath = '/' }: { routePath?: string }) {
  const routeShift =
    routePath.startsWith('/mind')
      ? 'hue-rotate(10deg)'
      : routePath.startsWith('/progress')
        ? 'hue-rotate(-8deg)'
        : routePath.startsWith('/form-coach')
          ? 'hue-rotate(14deg)'
          : routePath.startsWith('/journal')
            ? 'hue-rotate(-5deg)'
            : 'none';

  return (
    <div
      aria-hidden="true"
      className="liquid-backdrop-shift pointer-events-none fixed inset-0 z-0 overflow-hidden transition-[filter] duration-700"
      style={{ filter: routeShift !== 'none' ? routeShift : undefined }}
    >
      <span className="liquid-blob liquid-blob--a" />
      <span className="liquid-blob liquid-blob--b" />
      <span className="liquid-blob liquid-blob--c" />
      <span className="grain-layer" />
    </div>
  );
}
