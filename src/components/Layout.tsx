import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  HeartHandshake,
  Home,
  Settings,
  Sparkles,
} from 'lucide-react';
import { Logo } from './Logo';
import { CrisisBanner } from './CrisisBanner';
import { useData } from '../contexts/DataContext';

const NAV_ITEMS = [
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

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="pt-safe sticky top-0 z-30 border-b border-line bg-bg/92 backdrop-blur-md">
        <div className="px-safe mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
          <NavLink
            to="/"
            className="rounded-xl focus-visible:outline-2"
            aria-label="MindMotion Home"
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
                    `inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-soft text-ink'
                        : 'text-muted hover:bg-soft/60 hover:text-ink'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openCrisis}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-support-bg px-3.5 py-2 text-sm font-semibold text-support transition active:scale-[0.98] hover:opacity-90"
          >
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            <span>Support</span>
          </button>
        </div>
      </header>

      <main
        id="main-content"
        className="px-safe pb-nav-safe mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8"
      >
        <Outlet />
      </main>

      <footer className="hidden border-t border-line/70 py-6 md:block">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 text-xs text-muted">
          <span>
            MindMotion builds physical &amp; mental strength together. It does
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

      <nav
        aria-label="Mobile navigation"
        className="pb-safe px-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition active:scale-95 ${
                      isActive ? 'text-accent-text' : 'text-muted'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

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
