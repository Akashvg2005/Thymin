import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowRight,
  Camera,
  Check,
  Eye,
  EyeOff,
  HeartHandshake,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { GoogleIcon } from '../components/GoogleIcon';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { CrisisBanner } from '../components/CrisisBanner';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const VALUE_PILLS = [
  { icon: Camera, label: 'On-device form camera' },
  { icon: Activity, label: 'Equal body & mind' },
  { icon: Sparkles, label: 'Honest AI coach' },
  { icon: ShieldCheck, label: 'Privacy by default' },
];

function getPasswordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d|[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ['Too short', 'Okay start', 'Good', 'Strong', 'Very strong'];
  return { score: Math.min(4, score), label: labels[score] };
}

export function AuthPage() {
  const {
    signUp,
    logIn,
    signInWithGoogle,
    resetPassword,
    isFirebase,
    pendingRegisterPrompt,
    clearPendingRegisterPrompt,
  } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [errorTick, setErrorTick] = useState(0);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [crisisOpen, setCrisisOpen] = useState(false);

  const emailValid = useMemo(
    () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    [email],
  );
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  // If Google login detected an unregistered account, switch cleanly to Register
  useEffect(() => {
    if (!pendingRegisterPrompt) return;
    setMode('signup');
    if (pendingRegisterPrompt.email) {
      setEmail(pendingRegisterPrompt.email);
    }
    setNotice(pendingRegisterPrompt.message);
    setError('');
    clearPendingRegisterPrompt();
  }, [pendingRegisterPrompt, clearPendingRegisterPrompt]);

  function switchMode(next: 'signup' | 'login') {
    if (next === mode) return;
    setMode(next);
    setError('');
    setNotice('');
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(5);
      } catch {
        // Ignore
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!emailValid) {
      setError('Please enter a valid email address.');
      setErrorTick((t) => t + 1);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setErrorTick((t) => t + 1);
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password);
      } else {
        await logIn(email, password);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not complete sign-in.',
      );
      setErrorTick((t) => t + 1);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword() {
    setError('');
    setNotice('');
    try {
      await resetPassword(email);
      setNotice(
        'If an account exists for that email, a reset link has been sent.',
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send reset email.',
      );
      setErrorTick((t) => t + 1);
    }
  }

  async function handleGoogleAuth() {
    setError('');
    setNotice('');
    setGoogleSubmitting(true);
    try {
      const result = await signInWithGoogle(mode);
      if (result.needsRegistration) {
        setMode('signup');
        if (result.email) {
          setEmail(result.email);
        }
        setNotice(
          result.email
            ? `No Thymin account exists for ${result.email} yet. Please register here to get started.`
            : 'No Thymin account exists for this Google account yet. Please register here to get started.',
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not sign in with Google.',
      );
      setErrorTick((t) => t + 1);
    } finally {
      setGoogleSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg text-ink">
      {/* Ambient theme-adaptive orbs */}
      <div
        aria-hidden="true"
        className="animate-float-slow pointer-events-none absolute -left-24 -top-20 h-72 w-72 rounded-full blur-3xl sm:h-96 sm:w-96"
        style={{ background: 'var(--glow-a)' }}
      />
      <div
        aria-hidden="true"
        className="animate-float-slower pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full blur-3xl sm:h-[26rem] sm:w-[26rem]"
        style={{ background: 'var(--glow-b)' }}
      />

      <header className="pt-safe px-safe relative z-10 mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
        <Logo size={30} />
        <button
          type="button"
          onClick={() => setCrisisOpen(true)}
          className="tap-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-support-bg/95 px-3.5 py-2 text-sm font-semibold text-support backdrop-blur-sm hover:opacity-90"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden={true} />
          <span>Support</span>
        </button>
      </header>

      <main className="px-safe pb-safe relative z-10 mx-auto grid max-w-5xl items-center gap-7 px-4 pb-10 pt-2 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:pb-16 lg:pt-8">
        {/* Hero — compact on phone so the interactive Auth card appears right away */}
        <section className="animate-enter lg:col-span-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-line/70 bg-surface/80 px-3.5 py-1 text-xs font-semibold text-accent-text backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Physical &amp; mental strength, together
          </p>
          <h1 className="mt-3.5 font-display text-[2rem] font-medium leading-[1.1] text-ink sm:text-5xl">
            Move with how you actually feel today.
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted sm:mt-4 sm:text-lg">
            A calm 20-second check-in adapts body movement, mind practice, or
            both—zero streaks, zero guilt, rest days count.
          </p>

          {/* Horizontally swipeable chips on mobile, clean grid on desktop */}
          <div className="no-scrollbar -mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
            {VALUE_PILLS.map((pill) => {
              const Icon = pill.icon;
              return (
                <div
                  key={pill.label}
                  className="flex shrink-0 items-center gap-2 rounded-2xl border border-line/80 bg-surface/85 px-3.5 py-2.5 backdrop-blur-xs sm:flex-col sm:items-start sm:p-4"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-soft text-accent-text">
                    <Icon className="h-4 w-4" aria-hidden={true} />
                  </span>
                  <span className="text-xs font-semibold text-ink sm:mt-1 sm:text-sm">
                    {pill.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-6 hidden lg:block">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
              Choose your atmosphere
            </p>
            <ThemeSwitcher value={theme} onChange={setTheme} compact />
          </div>
        </section>

        {/* Interactive Login / Register card */}
        <section className="animate-enter-delay-1 lg:col-span-6 lg:pl-4">
          <div className="glass-dock relative overflow-hidden rounded-[2rem] p-5 sm:p-8">
            {/* Sliding pill mode toggle */}
            <div
              role="tablist"
              aria-label="Account mode"
              className="relative mb-6 grid grid-cols-2 rounded-full bg-soft/90 p-1"
            >
              <div
                aria-hidden="true"
                className="spring-slide pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-sm"
                style={{
                  transform:
                    mode === 'signup' ? 'translateX(0%)' : 'translateX(100%)',
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`relative z-10 min-h-11 rounded-full text-sm font-semibold transition-colors ${
                  mode === 'signup' ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`relative z-10 min-h-11 rounded-full text-sm font-semibold transition-colors ${
                  mode === 'login' ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                Log in
              </button>
            </div>

            <div key={mode} className="animate-enter">
              <div className="mb-5">
                <h2 className="font-display text-2xl font-medium text-ink">
                  {mode === 'signup'
                    ? 'Begin your quiet space'
                    : 'Welcome back'}
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  {mode === 'signup'
                    ? 'Takes under a minute. Your mood & notes stay private.'
                    : 'Pick up calmly right where you left off.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Email field with live valid check */}
                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    Email address
                  </label>
                  <div className="relative flex items-center">
                    <Mail
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="you@example.com"
                      className="min-h-12 w-full rounded-2xl border border-line bg-bg/90 pl-10 pr-10 text-base text-ink transition placeholder:text-muted/65 focus:border-accent focus:bg-surface focus:outline-none sm:text-sm"
                    />
                    {emailValid && (
                      <span
                        aria-label="Valid email"
                        className="animate-tab-pop absolute right-3 flex h-6 w-6 items-center justify-center rounded-full bg-soft text-accent-text"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                      </span>
                    )}
                  </div>
                </div>

                {/* Password field with show/hide toggle */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="text-xs font-semibold uppercase tracking-wide text-muted"
                    >
                      Password
                    </label>
                    {mode === 'login' && isFirebase && (
                      <button
                        type="button"
                        onClick={() => void handleResetPassword()}
                        className="text-xs font-semibold text-accent-text hover:underline"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <Lock
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={
                        mode === 'signup' ? 'new-password' : 'current-password'
                      }
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="At least 6 characters"
                      className="min-h-12 w-full rounded-2xl border border-line bg-bg/90 pl-10 pr-12 text-base text-ink transition placeholder:text-muted/65 focus:border-accent focus:bg-surface focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="tap-press absolute right-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-soft hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {/* Interactive strength meter on Create account */}
                  {mode === 'signup' && password.length > 0 && (
                    <div className="mt-2.5 space-y-1.5" aria-live="polite">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((bar) => (
                          <span
                            key={bar}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              strength.score >= bar
                                ? strength.score <= 1
                                  ? 'bg-support'
                                  : 'bg-accent'
                                : 'bg-line/70'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] font-medium text-muted">
                        Password strength:{' '}
                        <span className="text-ink">{strength.label}</span>
                      </p>
                    </div>
                  )}
                </div>

                {error && (
                  <div
                    key={errorTick}
                    role="alert"
                    className="animate-shake rounded-2xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger"
                  >
                    {error}
                  </div>
                )}

                {notice && (
                  <div
                    role="status"
                    className="animate-enter rounded-2xl bg-soft px-4 py-3 text-sm font-medium text-accent-text"
                  >
                    {notice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || googleSubmitting}
                  className="tap-press group flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-on-accent shadow-sm hover:opacity-95 disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Please wait…</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === 'signup' ? 'Start gently' : 'Continue to Thymin'}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-line/80" aria-hidden="true" />
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  or
                </span>
                <span className="h-px flex-1 bg-line/80" aria-hidden="true" />
              </div>

              <button
                type="button"
                disabled={submitting || googleSubmitting}
                onClick={() => void handleGoogleAuth()}
                className="tap-press flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink shadow-xs hover:bg-soft disabled:opacity-65"
              >
                {googleSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <GoogleIcon className="h-4 w-4" />
                )}
                <span>Continue with Google</span>
              </button>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 border-t border-line/70 pt-4 text-[11px] text-muted">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
              <span>
                {isFirebase
                  ? 'Secured by Firebase Auth & per-user Cloud Firestore rules.'
                  : 'Local preview mode — data stays privately on this device.'}
              </span>
            </div>
          </div>

          {/* Compact mobile theme switcher directly under the auth card */}
          <div className="mt-5 lg:hidden">
            <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted">
              Try a theme
            </p>
            <div className="flex justify-center">
              <ThemeSwitcher value={theme} onChange={setTheme} compact />
            </div>
          </div>
        </section>
      </main>

      <CrisisBanner
        open={crisisOpen}
        onClose={() => setCrisisOpen(false)}
        countryCode="IN"
      />
    </div>
  );
}
