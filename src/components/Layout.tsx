import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  HeartHandshake,
  Home,
  Settings,
  Sparkles,
} from 'lucide-react';
import { BottomNav, type BottomNavItem } from './BottomNav';
import { Logo } from './Logo';
import { CrisisBanner } from './CrisisBanner';
import { LiquidBackdrop } from './LiquidBackdrop';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';

const NAV_ITEMS: BottomNavItem[] = [
  { to: '/', label: 'Today', icon: Home, end: true },
  { to: '/mind', label: 'Mind', icon: Sparkles },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/progress', label: 'Weekly', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Layout() {
  const {
    profile,
    activePlan,
    crisisOpen,
    openCrisis,
    closeCrisis,
    saveProfile,
  } = useData();
  const { pathname } = useLocation();
  const { uiStyle } = useTheme();

  return (
    <div className="relative isolate min-h-dvh bg-bg text-ink">
      {uiStyle === 'liquid' && <LiquidBackdrop />}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="glass-header pt-safe sticky top-0 z-30">
        <div className="px-safe mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
          <NavLink
            to="/"
            className="tap-press rounded-xl focus-visible:outline-2"
            aria-label="Thymin Home"
          >
            <Logo size={30} />
          </NavLink>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `tap-press inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-soft text-ink shadow-xs'
                        : 'text-muted hover:bg-soft/60 hover:text-ink'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden={true} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openCrisis}
            className="tap-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-support-bg px-3.5 py-2 text-sm font-semibold text-support hover:opacity-90"
          >
            <HeartHandshake className="h-4 w-4" aria-hidden={true} />
            <span>Support</span>
          </button>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 px-safe pb-nav-safe mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8"
      >
        <div key={pathname} className="animate-enter">
          <Outlet />
        </div>
      </main>

      <footer className="relative z-10 hidden border-t border-line/70 py-6 md:block">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 text-xs text-muted">
          <span>
            Thymin builds physical &amp; mental strength together. It does
            not diagnose, treat, or replace professional care.
          </span>
          <NavLink
            to="/support"
            className="font-medium text-accent-text hover:underline"
          >
            Safety, Privacy &amp; Crisis Resources
          </NavLink>
        </div>
      </footer>

      <BottomNav items={NAV_ITEMS} />

      <CrisisBanner
        open={crisisOpen}
        onClose={closeCrisis}
        countryCode={profile?.countryCode ?? 'IN'}
        onCountryChange={(code) => {
          if (profile) void saveProfile({ countryCode: code });
        }}
        triggeredByNote={activePlan?.plan.safetyFlag === 'crisis'}
      />
    </div>
  );
}
