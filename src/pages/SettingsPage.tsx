import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Download, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { GoogleIcon } from '../components/GoogleIcon';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { UiStyleSwitcher } from '../components/UiStyleSwitcher';
import { COUNTRIES } from '../data/helplines';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import type {
  ActivityLevel,
  Equipment,
  MentalGoal,
  PhysicalGoal,
  PracticePreference,
} from '../types/domain';

const ACTIVITY_OPTIONS: { id: ActivityLevel; label: string }[] = [
  { id: 'starting', label: 'Just starting' },
  { id: 'light', label: 'Lightly active' },
  { id: 'moderate', label: 'Moderately active' },
  { id: 'experienced', label: 'Experienced' },
];

const PHYSICAL_GOALS: PhysicalGoal[] = [
  'Strength',
  'Endurance',
  'Flexibility',
  'Mobility',
  'Healthy habits',
];

const MENTAL_GOALS: MentalGoal[] = [
  'Calm',
  'Focus',
  'Better sleep',
  'Confidence',
  'Mood lift',
];

const PRACTICE_OPTIONS: PracticePreference[] = [
  'Breathing',
  'Mindfulness',
  'Journaling',
];

const EQUIPMENT_OPTIONS: Equipment[] = [
  'None',
  'Mat',
  'Dumbbells',
  'Resistance band',
  'Chair',
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export function SettingsPage() {
  const {
    user,
    logOut,
    linkGoogleAccount,
    unlinkGoogleAccount,
  } = useAuth();
  const {
    profile,
    saveProfile,
    updateThemeAndPersist,
    updateUiStyleAndPersist,
    updateConsent,
    buildExport,
    deleteAccountAndData,
  } = useData();
  const { uiStyle } = useTheme();

  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activityLevel ?? 'light',
  );
  const [physicalGoals, setPhysicalGoals] = useState<PhysicalGoal[]>(
    profile?.physicalGoals ?? ['Healthy habits'],
  );
  const [mentalGoals, setMentalGoals] = useState<MentalGoal[]>(
    profile?.mentalGoals ?? ['Calm'],
  );
  const [practicePreferences, setPracticePreferences] = useState<
    PracticePreference[]
  >(profile?.practicePreferences ?? ['Breathing']);
  const [sessionMinutes, setSessionMinutes] = useState(
    profile?.sessionMinutes ?? 15,
  );
  const [equipment, setEquipment] = useState<Equipment[]>(
    profile?.equipment ?? ['None'],
  );
  const [countryCode, setCountryCode] = useState(profile?.countryCode ?? 'IN');
  const [savedNote, setSavedNote] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [linkStatus, setLinkStatus] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linking, setLinking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const googleLinked = Boolean(user?.providerIds.includes('google.com'));
  const hasPassword = Boolean(user?.providerIds.includes('password'));

  async function handleToggleGoogleLink() {
    setLinkError('');
    setLinkStatus('');
    setLinking(true);
    try {
      if (googleLinked) {
        await unlinkGoogleAccount();
        setLinkStatus('Google account unlinked.');
      } else {
        await linkGoogleAccount();
        setLinkStatus('Google account linked successfully.');
      }
    } catch (err) {
      setLinkError(
        err instanceof Error ? err.message : 'Could not update Google link.',
      );
    } finally {
      setLinking(false);
    }
  }

  if (!profile) return null;

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    await saveProfile({
      firstName: firstName.trim() || profile?.firstName || 'Friend',
      activityLevel,
      physicalGoals: physicalGoals.length ? physicalGoals : ['Healthy habits'],
      mentalGoals: mentalGoals.length ? mentalGoals : ['Calm'],
      practicePreferences: practicePreferences.length
        ? practicePreferences
        : ['Breathing'],
      sessionMinutes,
      equipment: equipment.length ? equipment : ['None'],
      countryCode,
    });
    setSavedNote('Preferences saved.');
    window.setTimeout(() => setSavedNote(''), 2500);
  }

  async function handleConfirmDelete() {
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteAccountAndData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('requires-recent-login')) {
        setDeleteError(
          'For your security, please log out and log back in before deleting your account.',
        );
      } else {
        setDeleteError(
          msg || 'Could not delete your account right now. Please try again.',
        );
      }
    } finally {
      setDeleting(false);
    }
  }

  function handleExport() {
    const payload = buildExport();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thymin-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Settings &amp; privacy
        </h1>
        <p className="mt-1 text-sm text-muted">
          Signed in as {user?.email} ({user?.mode === 'firebase' ? 'cloud' : 'local preview'})
        </p>
      </div>

      <section className="glass-card space-y-5 rounded-3xl p-6">
        <div>
          <h2 className="font-display text-xl font-medium text-ink">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-muted">
            Switch between Liquid Glass and Classic surfaces, plus your WCAG AA
            color theme. Preferences follow your profile across devices.
          </p>
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Interface style
          </h3>
          <UiStyleSwitcher
            value={profile.uiStyle ?? uiStyle}
            onChange={(style) => void updateUiStyleAndPersist(style)}
          />
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Color theme
          </h3>
          <ThemeSwitcher
            value={profile.theme}
            onChange={(t) => void updateThemeAndPersist(t)}
          />
        </div>
      </section>

      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-3xl border border-line bg-surface p-6"
      >
        <h2 className="font-display text-xl font-medium text-ink">Profile</h2>

        <div>
          <label
            htmlFor="set-name"
            className="mb-1 block text-sm font-medium text-ink"
          >
            First name
          </label>
          <input
            id="set-name"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink"
          />
        </div>

        <div>
          <label
            htmlFor="set-activity"
            className="mb-1 block text-sm font-medium text-ink"
          >
            Activity level
          </label>
          <select
            id="set-activity"
            value={activityLevel}
            onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink sm:w-64"
          >
            {ACTIVITY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">
            Physical goals
          </legend>
          <div className="flex flex-wrap gap-2">
            {PHYSICAL_GOALS.map((goal) => {
              const active = physicalGoals.includes(goal);
              return (
                <button
                  key={goal}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setPhysicalGoals((prev) => toggleItem(prev, goal))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-line bg-bg text-ink'
                  }`}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">
            Mental strength goals
          </legend>
          <div className="flex flex-wrap gap-2">
            {MENTAL_GOALS.map((goal) => {
              const active = mentalGoals.includes(goal);
              return (
                <button
                  key={goal}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setMentalGoals((prev) => toggleItem(prev, goal))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-line bg-bg text-ink'
                  }`}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">
            Mind practices you enjoy
          </legend>
          <div className="flex flex-wrap gap-2">
            {PRACTICE_OPTIONS.map((p) => {
              const active = practicePreferences.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setPracticePreferences((prev) => toggleItem(prev, p))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-line bg-bg text-ink'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="set-minutes"
            className="mb-1 flex justify-between text-sm font-medium text-ink"
          >
            <span>Preferred session length</span>
            <span className="text-accent-text">{sessionMinutes} min</span>
          </label>
          <input
            id="set-minutes"
            type="range"
            min={5}
            max={35}
            step={5}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">
            Equipment
          </legend>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((eq) => {
              const active = equipment.includes(eq);
              return (
                <button
                  key={eq}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setEquipment((prev) =>
                      prev.includes(eq)
                        ? prev.filter((i) => i !== eq)
                        : [...prev, eq],
                    )
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-line bg-bg text-ink'
                  }`}
                >
                  {eq}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="set-country"
            className="mb-1 block text-sm font-medium text-ink"
          >
            Region for crisis helplines
          </label>
          <select
            id="set-country"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink sm:w-64"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90"
          >
            Save profile
          </button>
          {savedNote && (
            <span role="status" className="text-xs font-medium text-accent-text">
              {savedNote}
            </span>
          )}
        </div>
      </form>

      <section className="space-y-3 rounded-3xl border border-line bg-surface p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
          <h2 className="font-display text-xl font-medium text-ink">
            Consent controls
          </h2>
        </div>
        <p className="text-xs text-muted">
          Turning a category off stops collection immediately.
        </p>

        {[
          {
            key: 'wellbeingData' as const,
            title: 'Store daily check-ins',
            desc: 'Mood, energy, and stress scores saved under your account.',
          },
          {
            key: 'journalNotes' as const,
            title: 'Store journal notes',
            desc: 'Private reflections and optional check-in notes.',
          },
          {
            key: 'coachPersonalization' as const,
            title: 'Coach personalization',
            desc: 'Allow check-ins to adapt daily plans via Gemini Cloud Function.',
          },
          {
            key: 'shareNotesWithCoach' as const,
            title: 'Let the coach read my notes',
            desc: 'Off by default. Written notes never reach the AI model unless enabled.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-start justify-between gap-4 rounded-2xl bg-bg p-4"
          >
            <div>
              <div className="text-sm font-semibold text-ink">{item.title}</div>
              <div className="text-xs text-muted">{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={profile.consent[item.key]}
              onChange={(e) =>
                void updateConsent({ [item.key]: e.target.checked })
              }
              className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
            />
          </label>
        ))}
      </section>

      <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
        <h2 className="font-display text-xl font-medium text-ink">
          Linked accounts
        </h2>
        <p className="text-xs text-muted">
          Link your Google account so you can sign in with either email or
          Google on any device.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bg p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface">
              <GoogleIcon className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-ink">Google</div>
              <div className="text-xs text-muted">
                {googleLinked
                  ? 'Linked to your Thymin account'
                  : 'Not linked yet'}
              </div>
            </div>
          </div>

          {user?.mode === 'firebase' ? (
            <button
              type="button"
              disabled={linking || (googleLinked && !hasPassword)}
              onClick={() => void handleToggleGoogleLink()}
              className="tap-press min-h-11 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-soft disabled:opacity-55"
            >
              {linking
                ? 'Please wait…'
                : googleLinked
                  ? hasPassword
                    ? 'Unlink Google'
                    : 'Primary sign-in'
                  : 'Link Google account'}
            </button>
          ) : (
            <span className="rounded-full bg-soft px-3 py-1 text-[11px] font-semibold text-muted">
              Cloud mode only
            </span>
          )}
        </div>

        {linkStatus && (
          <p role="status" className="text-xs font-medium text-accent-text">
            {linkStatus}
          </p>
        )}
        {linkError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {linkError}
          </p>
        )}
      </section>

      <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
        <h2 className="font-display text-xl font-medium text-ink">
          Safety &amp; resources
        </h2>
        <Link
          to="/support"
          className="inline-flex min-h-11 items-center rounded-full border border-line bg-bg px-4 py-2 text-sm font-semibold text-accent-text hover:bg-soft"
        >
          Crisis helplines, AI honesty &amp; privacy summary
        </Link>
      </section>

      <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
        <h2 className="font-display text-xl font-medium text-ink">
          Your data &amp; account
        </h2>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export data (JSON)
          </button>

          <button
            type="button"
            onClick={() => void logOut()}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>

        <div className="rounded-2xl border border-line bg-danger-bg/60 p-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-danger hover:underline"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete account and all wellbeing data
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-danger">
                This permanently removes your profile, check-ins, sessions, and
                journal entries from this app. Export your JSON first if you want
                a copy.
              </p>
              {deleteError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {deleteError}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="rounded-full bg-danger px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {deleting ? 'Deleting…' : 'Confirm permanent deletion'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    setDeleteError('');
                  }}
                  className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
