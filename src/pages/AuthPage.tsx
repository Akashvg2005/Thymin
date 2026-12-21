import { useState, type FormEvent } from 'react';
import { HeartHandshake, ShieldCheck, Sparkles, Activity } from 'lucide-react';
import { Logo } from '../components/Logo';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { CrisisBanner } from '../components/CrisisBanner';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

export function AuthPage() {
  const { signUp, logIn, resetPassword, isFirebase } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [crisisOpen, setCrisisOpen] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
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
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword() {
    setError('');
    setNotice('');
    try {
      await resetPassword(email);
      setNotice('If an account exists for that email, a reset link has been sent.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send reset email.',
      );
    }
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="pt-safe px-safe mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
        <Logo size={32} />
        <button
          type="button"
          onClick={() => setCrisisOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-support-bg px-3.5 py-2 text-sm font-semibold text-support hover:opacity-90"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          Support
        </button>
      </header>

      <main className="mx-auto grid max-w-5xl items-start gap-10 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:pt-12">
        <section className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 rounded-full bg-soft px-3.5 py-1 text-xs font-semibold text-accent-text">
            Physical &amp; mental strength, together
          </p>
          <h1 className="mt-5 font-display text-4xl font-medium leading-[1.12] text-ink sm:text-5xl">
            Move with how you actually feel today.
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
            Check in on mood, energy, and stress in 20 seconds. MindMotion adapts
            a calm session of body work, mind practice, or both—with zero streak
            shaming and rest days that count.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <Activity className="h-5 w-5 text-accent-text" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-semibold text-ink">Equal weight</h2>
              <p className="mt-1 text-xs text-muted">
                Strength, mobility, breathing, and reflection share the same stage.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <Sparkles className="h-5 w-5 text-accent-text" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-semibold text-ink">Honest AI coach</h2>
              <p className="mt-1 text-xs text-muted">
                Every Gemini suggestion includes one plain reason and can be overridden.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-semibold text-ink">Privacy first</h2>
              <p className="mt-1 text-xs text-muted">
                Notes stay off by default for AI. Export or delete your data anytime.
              </p>
            </div>
          </div>

          <div className="mt-8">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
              Choose your atmosphere
            </p>
            <ThemeSwitcher value={theme} onChange={setTheme} compact />
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8">
            <div
              role="tablist"
              aria-label="Account mode"
              className="mb-6 grid grid-cols-2 rounded-full bg-soft p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`rounded-full py-2 text-sm font-semibold transition ${
                  mode === 'signup'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-full py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Log in
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="rounded-xl bg-soft px-3.5 py-2.5 text-sm text-accent-text"
                >
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-accent px-5 py-3 text-sm font-semibold text-on-accent transition hover:opacity-90 disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait…'
                  : mode === 'signup'
                    ? 'Start gently'
                    : 'Welcome back'}
              </button>

              {mode === 'login' && isFirebase && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => void handleResetPassword()}
                    className="text-xs font-medium text-accent-text hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </form>

            <p className="mt-5 rounded-2xl bg-bg p-3 text-xs text-muted">
              {isFirebase ? (
                <>Connected to Firebase Auth &amp; Cloud Firestore.</>
              ) : (
                <>
                  <strong>Local preview mode:</strong> no Firebase keys are set,
                  so your account and wellbeing data stay privately in this
                  browser. Add <code>.env</code> keys anytime to connect
                  Firebase and Gemini Cloud Functions.
                </>
              )}
            </p>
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
