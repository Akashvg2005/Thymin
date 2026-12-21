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
      {uiStyle === 'liquid' && <LiquidBackdrop routePath={pathname} />}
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

          <div className="flex items-center gap-2">
            <NavLink
              to="/support"
              className="btn-glass hidden min-h-10 items-center rounded-full px-3.5 text-xs font-semibold text-muted hover:text-ink sm:inline-flex"
            >
              Safety &amp; Privacy
            </NavLink>
            <button
              type="button"
              onClick={openCrisis}
              className="tap-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-support-bg px-3.5 py-2 text-sm font-semibold text-support hover:opacity-90"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden={true} />
              <span>Support</span>
            </button>
          </div>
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
