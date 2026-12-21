import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/Logo';
import { LiquidBackdrop } from '../components/LiquidBackdrop';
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

const ACTIVITY_OPTIONS: { id: ActivityLevel; label: string; desc: string }[] = [
  { id: 'starting', label: 'Just starting', desc: 'Gentle steps, zero pressure' },
  { id: 'light', label: 'Lightly active', desc: 'A couple of walks or stretches a week' },
  { id: 'moderate', label: 'Moderately active', desc: 'Steady routine most weeks' },
  { id: 'experienced', label: 'Experienced', desc: 'Want recovery & mental readiness tracked too' },
];

const PHYSICAL_GOALS: PhysicalGoal[] = [
  'Strength',
  'Endurance',
  'Flexibility',
  'Mobility',
  'Healthy habits',
];

const EQUIPMENT_OPTIONS: Equipment[] = [
  'None',
  'Mat',
  'Dumbbells',
  'Resistance band',
  'Chair',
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

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export function OnboardingPage() {
  const { user } = useAuth();
  const { profile, saveProfile, updateThemeAndPersist, updateUiStyleAndPersist } =
    useData();
  const { uiStyle } = useTheme();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState(
    profile?.firstName || user?.displayName?.split(' ')[0] || '',
  );
  const [ageConfirmed, setAgeConfirmed] = useState(profile?.ageConfirmed ?? false);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activityLevel ?? 'light',
  );
  const [physicalGoals, setPhysicalGoals] = useState<PhysicalGoal[]>(
    profile?.physicalGoals ?? ['Healthy habits'],
  );
  const [sessionMinutes, setSessionMinutes] = useState(profile?.sessionMinutes ?? 15);
  const [equipment, setEquipment] = useState<Equipment[]>(
    profile?.equipment ?? ['None'],
  );
  const [mentalGoals, setMentalGoals] = useState<MentalGoal[]>(
    profile?.mentalGoals ?? ['Calm'],
  );
  const [practicePreferences, setPracticePreferences] = useState<PracticePreference[]>(
    profile?.practicePreferences ?? ['Breathing', 'Mindfulness'],
  );
  const [countryCode, setCountryCode] = useState(profile?.countryCode ?? 'IN');
  const [wellbeingData, setWellbeingData] = useState(
    profile?.consent.wellbeingData ?? true,
  );
  const [journalNotes, setJournalNotes] = useState(
    profile?.consent.journalNotes ?? true,
  );
  const [coachPersonalization, setCoachPersonalization] = useState(
    profile?.consent.coachPersonalization ?? true,
  );
  const [shareNotesWithCoach, setShareNotesWithCoach] = useState(
    profile?.consent.shareNotesWithCoach ?? false,
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const TOTAL_STEPS = 5;

  async function finishOnboarding() {
    if (!firstName.trim()) {
      setStep(1);
      setError('Please share the first name you would like us to use.');
      return;
    }
    setSaving(true);
    try {
      await saveProfile({
        firstName: firstName.trim(),
        ageConfirmed,
        activityLevel,
        physicalGoals: physicalGoals.length ? physicalGoals : ['Healthy habits'],
        equipment: equipment.length ? equipment : ['None'],
        sessionMinutes,
        mentalGoals: mentalGoals.length ? mentalGoals : ['Calm'],
        practicePreferences: practicePreferences.length
          ? practicePreferences
          : ['Breathing'],
        countryCode,
        consent: {
          wellbeingData,
          journalNotes,
          coachPersonalization,
          shareNotesWithCoach,
          updatedAt: new Date().toISOString(),
        },
        onboardingComplete: true,
      });
      navigate('/check-in');
    } finally {
      setSaving(false);
    }
  }

  function handleNext() {
    setError('');
    if (step === 1) {
      if (!firstName.trim()) {
        setError('Please enter your first name to continue.');
        return;
      }
      if (!ageConfirmed) {
        setError('Thymin is designed for ages 16+ (or with a guardian’s consent).');
        return;
      }
    }
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      void finishOnboarding();
    }
  }

  return (
    <div className="relative isolate pt-safe pb-safe px-safe min-h-dvh bg-bg px-4 py-6 text-ink sm:px-6 sm:py-8">
      {uiStyle === 'liquid' && <LiquidBackdrop />}
      <div className="relative z-10 mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Logo size={28} />
          <span className="text-xs font-medium text-muted">
            Step {step + 1} of {TOTAL_STEPS}
          </span>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-soft">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
          />
        </div>

        <div
          key={step}
          className="glass-card animate-enter mt-6 rounded-3xl p-5 sm:mt-8 sm:p-9"
        >
          {step === 0 && (
            <div>
              <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
                Strong body. Steady mind. One quiet space.
              </h1>
              <p className="mt-4 text-base text-muted">
                This short setup takes about two minutes. Every step is skippable
                except your first name—and you can change anything later in Settings.
              </p>
              <div className="mt-6 space-y-5">
                <div>
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Pick a theme that feels easy on your eyes
                  </p>
                  <ThemeSwitcher
                    value={profile?.theme ?? 'calm'}
                    onChange={(t) => void updateThemeAndPersist(t)}
                  />
                </div>
                <div>
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Pick your interface style
                  </p>
                  <UiStyleSwitcher
                    value={profile?.uiStyle ?? uiStyle}
                    onChange={(s) => void updateUiStyleAndPersist(s)}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-medium text-ink">
                  About you
                </h1>
                <p className="mt-1 text-sm text-muted">
                  So your daily check-in feels personal and appropriately paced.
                </p>
              </div>

              <div>
                <label
                  htmlFor="ob-name"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  First name <span className="text-accent-text">*</span>
                </label>
                <input
                  id="ob-name"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="How should we greet you?"
                  className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-base text-ink"
                />
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">
                  Current activity level (optional)
                </legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {ACTIVITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActivityLevel(opt.id)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        activityLevel === opt.id
                          ? 'border-accent bg-soft'
                          : 'border-line bg-bg hover:border-accent/60'
                      }`}
                    >
                      <div className="text-sm font-semibold text-ink">
                        {opt.label}
                      </div>
                      <div className="mt-0.5 text-xs text-muted">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="flex items-start gap-3 rounded-2xl bg-bg p-4 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => setAgeConfirmed(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--accent)]"
                />
                <span>
                  I confirm I am at least 16 years old (or using Thymin with
                  a parent or guardian’s consent).
                </span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-medium text-ink">
                  Physical strength
                </h1>
                <p className="mt-1 text-sm text-muted">
                  Choose the movement goals and tools that fit your real life.
                </p>
              </div>

              <fieldset>
                <legend className="mb-2.5 text-sm font-medium text-ink">
                  What would you like to build?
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
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                          active
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-line bg-bg text-ink hover:border-accent/60'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {goal}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="ob-minutes"
                  className="mb-2 flex items-center justify-between text-sm font-medium text-ink"
                >
                  <span>Typical session length</span>
                  <span className="font-semibold text-accent-text">
                    {sessionMinutes} minutes
                  </span>
                </label>
                <input
                  id="ob-minutes"
                  type="range"
                  min={5}
                  max={35}
                  step={5}
                  value={sessionMinutes}
                  onChange={(e) => setSessionMinutes(Number(e.target.value))}
                  className="w-full accent-[var(--accent)]"
                />
                <div className="mt-1 flex justify-between text-xs text-muted">
                  <span>5 min</span>
                  <span>15 min</span>
                  <span>35 min</span>
                </div>
              </div>

              <fieldset>
                <legend className="mb-2.5 text-sm font-medium text-ink">
                  Equipment available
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
                          setEquipment((prev) => toggleItem(prev, eq))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                          active
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-line bg-bg text-ink hover:border-accent/60'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {eq}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-medium text-ink">
                  Mental strength
                </h1>
                <p className="mt-1 text-sm text-muted">
                  Mental practice gets equal weight alongside movement here.
                </p>
              </div>

              <fieldset>
                <legend className="mb-2.5 text-sm font-medium text-ink">
                  What would you like to feel more of?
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
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                          active
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-line bg-bg text-ink hover:border-accent/60'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {goal}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2.5 text-sm font-medium text-ink">
                  Practices you enjoy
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
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                          active
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-line bg-bg text-ink hover:border-accent/60'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {p}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="ob-country"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Region for local crisis helplines
                </label>
                <select
                  id="ob-country"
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
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-soft text-accent-text">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-display text-3xl font-medium text-ink">
                    Your privacy &amp; consent
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Mood, stress, and journal notes are sensitive wellbeing data.
                    You decide what is saved and what the AI coach can see.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
                  <input
                    type="checkbox"
                    checked={wellbeingData}
                    onChange={(e) => setWellbeingData(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      Save my daily check-ins (mood, energy, stress)
                    </span>
                    <span className="block text-xs text-muted">
                      Helps you see weekly balance patterns over time. Turn off
                      anytime to stop storing new check-ins.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
                  <input
                    type="checkbox"
                    checked={coachPersonalization}
                    onChange={(e) => setCoachPersonalization(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      Use check-ins to adapt my daily plan with the AI coach
                    </span>
                    <span className="block text-xs text-muted">
                      Uses your mood, energy, stress, and goals. Thymin never
                      claims medical accuracy.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
                  <input
                    type="checkbox"
                    checked={journalNotes}
                    onChange={(e) => setJournalNotes(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      Allow private journal entries
                    </span>
                    <span className="block text-xs text-muted">
                      Stored strictly under your account and never included in
                      analytics or coach evaluation logs.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
                  <input
                    type="checkbox"
                    checked={shareNotesWithCoach}
                    onChange={(e) => setShareNotesWithCoach(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      Let the coach read my optional check-in note (off by default)
                    </span>
                    <span className="block text-xs text-muted">
                      If off, written notes never leave your device to the AI
                      model. Safety keyword checks still run locally to protect you.
                    </span>
                  </span>
                </label>
              </div>

              <p className="text-xs text-muted">
                Next up: your first quick check-in and personalized session.
                You can export your data as JSON or delete your account anytime
                from Settings.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl bg-danger-bg px-4 py-2.5 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => {
                setError('');
                setStep((s) => Math.max(0, s - 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-4 py-2.5 text-sm font-medium text-ink hover:bg-soft disabled:invisible"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>

            <div className="flex items-center gap-3">
              {step >= 2 && step <= 3 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="text-sm font-medium text-muted hover:text-ink"
                >
                  Skip for now
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90 disabled:opacity-60"
              >
                {step === TOTAL_STEPS - 1
                  ? saving
                    ? 'Saving…'
                    : 'Go to first check-in'
                  : 'Continue'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
