import { useState, type ComponentType, type PointerEvent } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

export interface BottomNavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  end?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  to: string;
}

function getActiveIndex(pathname: string, items: BottomNavItem[]): number {
  const exact = items.findIndex((i) => i.end && pathname === i.to);
  if (exact >= 0) return exact;
  const prefix = items.findIndex((i) => !i.end && pathname.startsWith(i.to));
  if (prefix >= 0) return prefix;
  return 0;
}

/**
 * Transparent liquid-glass blur bottom navigation bar across mobile & desktop:
 * - Translucent frosted backdrop blur letting the dynamic background shine through
 * - Spring-animated sliding liquid pill indicator
 * - Radial touch ripples on tap + icon pop + subtle haptics
 * - Safe-area inset positioning above phone gesture bars
 */
export function BottomNav({ items }: { items: BottomNavItem[] }) {
  const { pathname } = useLocation();
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const activeIndex = getActiveIndex(pathname, items);

  function spawnRipple(e: PointerEvent<HTMLAnchorElement>, to: string) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(6);
      } catch {
        // Ignore unsupported vibration policies
      }
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-4), { id, x, y, to }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 540);
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
    >
      <nav
        aria-label="Primary navigation"
        className="glass-nav pointer-events-auto relative mx-auto max-w-md overflow-hidden rounded-[2rem] p-1.5 sm:max-w-lg"
      >
        {/* Sliding spring liquid-glass pill */}
        <div
          aria-hidden="true"
          className="spring-slide pointer-events-none absolute inset-y-1.5 left-1.5 right-1.5"
        >
          <div
            className="spring-slide glass-nav-pill h-full rounded-[1.5rem]"
            style={{
              width: `${100 / items.length}%`,
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />
        </div>

        <ul
          className="relative grid"
          style={{
            gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
          }}
        >
          {items.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIndex;
            const itemRipples = ripples.filter((r) => r.to === item.to);

            return (
              <li key={item.to} className="relative">
                <NavLink
                  to={item.to}
                  end={item.end}
                  aria-current={isActive ? 'page' : undefined}
                  onPointerDown={(e) => spawnRipple(e, item.to)}
                  className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[1.5rem] px-1 py-1.5 transition-all duration-200 active:scale-95 ${
                    isActive
                      ? 'text-accent-text'
                      : 'text-muted hover:text-ink active:text-ink'
                  }`}
                >
                  {itemRipples.map((r) => (
                    <span
                      key={r.id}
                      aria-hidden="true"
                      className="touch-ripple-dot"
                      style={{ left: r.x, top: r.y }}
                    />
                  ))}

                  <span
                    className={`relative flex h-6 w-6 items-center justify-center ${
                      isActive ? 'animate-tab-pop' : 'transition-transform duration-150'
                    }`}
                  >
                    <Icon
                      className={`h-[21px] w-[21px] ${
                        isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'
                      }`}
                      aria-hidden={true}
                    />
                  </span>

                  <span
                    className={`relative text-[10.5px] leading-tight tracking-tight transition-all duration-200 ${
                      isActive ? 'font-bold opacity-100' : 'font-medium opacity-85'
                    }`}
                  >
                    {item.label}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-1 w-1 rounded-full bg-accent transition-all duration-200 ${
                      isActive ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    }`}
                  />
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
