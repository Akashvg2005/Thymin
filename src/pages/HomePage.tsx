import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Camera,
  Feather,
  HeartHandshake,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import { EXERCISE_MAP, PRACTICE_MAP } from '../data/library';
import { formatMinutesLabel, formatReadableDate, getLocalDateKey } from '../lib/date';
import { useData } from '../contexts/DataContext';
import type { IntensityLevel, SessionMode } from '../types/domain';

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomePage() {
  const {
    profile,
    todayCheckIn,
    activePlan,
    sessions,
    supportBannerActive,
    openCrisis,
    regeneratePlan,
    logRestDay,
  } = useData();
  const navigate = useNavigate();

  const [overrideOpen, setOverrideOpen] = useState(false);
  const [restLogged, setRestLogged] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);

  const todayKey = getLocalDateKey();
  const todaySessions = sessions.filter((s) => s.date === todayKey);
  const totalPlanSeconds = activePlan
    ? activePlan.plan.body.reduce((a, b) => a + b.seconds, 0) +
      activePlan.plan.mind.reduce((a, b) => a + b.seconds, 0)
    : 0;
  const bodySeconds = activePlan
    ? activePlan.plan.body.reduce((a, b) => a + b.seconds, 0)
    : 0;
  const mindSeconds = activePlan
    ? activePlan.plan.mind.reduce((a, b) => a + b.seconds, 0)
    : 0;

  async function applyOverride(level?: IntensityLevel, mode?: SessionMode) {
    setUpdatingPlan(true);
    try {
      await regeneratePlan({ overrideLevel: level, overrideMode: mode });
      setOverrideOpen(false);
    } finally {
      setUpdatingPlan(false);
    }
  }

  async function handleRestDay() {
    await logRestDay();
    setRestLogged(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{formatReadableDate(todayKey)}</p>
          <h1 className="mt-1 font-display text-3xl font-medium text-ink sm:text-4xl">
            {greetingForNow()}
            {profile?.firstName ? `, ${profile.firstName}` : ''}
          </h1>
        </div>
        <Link
          to="/check-in"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-soft"
        >
          <Sun className="h-4 w-4 text-accent-text" aria-hidden="true" />
          {todayCheckIn ? 'Update check-in' : 'Daily check-in'}
        </Link>
      </div>

      {supportBannerActive && (
        <div
          role="region"
          aria-label="Gentle support note"
          className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-support-bg p-5 text-support"
        >
          <div className="flex items-start gap-3">
            <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">
                It looks like mood has felt low for a few check-ins in a row.
              </p>
              <p className="mt-0.5 text-sm opacity-90">
                Whenever you are ready, talking with someone you trust or a
                qualified professional can lighten the load. No pressure—we are
                glad you are here.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCrisis}
            className="rounded-full bg-surface px-4 py-2 text-sm font-semibold text-ink hover:opacity-90"
          >
            View support lines
          </button>
        </div>
      )}

      {!todayCheckIn ? (
        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-xs font-semibold text-accent-text">
            Step 1 of today
          </p>
          <h2 className="mt-4 font-display text-2xl font-medium text-ink sm:text-3xl">
            How do you feel right now?
          </h2>
          <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
            A quick 20-second check-in on mood, energy, and stress shapes your
            session of body movement, mind practice, or both—never pushing you
            through distress.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              to="/check-in"
              className="tap-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90 sm:w-auto"
            >
              Start daily check-in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleRestDay}
              disabled={restLogged}
              className="tap-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-bg px-5 py-3 text-sm font-medium text-ink hover:bg-soft disabled:opacity-70 sm:w-auto"
            >
              <Feather className="h-4 w-4 text-accent-text" aria-hidden="true" />
              {restLogged ? 'Rest day counted' : 'Take a rest day'}
            </button>
          </div>
        </section>
      ) : (
        activePlan && (
          <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-soft px-3 py-1 text-xs font-semibold capitalize text-accent-text">
                  {activePlan.plan.level} pace
                </span>
                <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-medium text-muted">
                  {formatMinutesLabel(totalPlanSeconds)}
                </span>
                <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-medium text-muted">
                  {activePlan.source === 'gemini'
                    ? 'Gemini Coach'
                    : 'Local Rule Coach'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setOverrideOpen((v) => !v)}
                aria-expanded={overrideOpen}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:underline"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Adjust plan
              </button>
            </div>

            <h2 className="mt-4 font-display text-2xl font-medium text-ink sm:text-3xl">
              Today’s balance plan
            </h2>

            <p className="mt-2.5 rounded-2xl bg-bg px-4 py-3 text-sm text-ink">
              {activePlan.plan.explanation}
            </p>

            {activePlan.injuryNote && (
              <p className="mt-3 rounded-2xl bg-support-bg px-4 py-2.5 text-xs text-support">
                {activePlan.injuryNote}
              </p>
            )}

            {overrideOpen && (
              <div className="mt-4 rounded-2xl border border-line bg-bg p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Override today’s suggestion
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(['gentle', 'moderate', 'strong'] as IntensityLevel[]).map(
                    (lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        disabled={updatingPlan}
                        onClick={() => void applyOverride(lvl, undefined)}
                        className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold capitalize text-ink hover:border-accent"
                      >
                        {lvl}
                      </button>
                    ),
                  )}
                  <span className="mx-1 self-center text-line">|</span>
                  {(['both', 'body', 'mind'] as SessionMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={updatingPlan}
                      onClick={() => void applyOverride(undefined, mode)}
                      className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold capitalize text-ink hover:border-accent"
                    >
                      {mode === 'both' ? 'Body + Mind' : `${mode} only`}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Safety note: when mood is 2 or lower, high intensity stays capped.
                </p>
              </div>
            )}

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-line bg-bg p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <Activity className="h-4 w-4 text-accent-text" aria-hidden="true" />
                    Body work
                  </span>
                  <span className="text-xs text-muted">
                    {bodySeconds > 0 ? formatMinutesLabel(bodySeconds) : 'Skipped today'}
                  </span>
                </div>
                {activePlan.plan.body.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {activePlan.plan.body.map((step, i) => (
                      <li key={step.exerciseId + i} className="flex justify-between gap-2">
                        <span className="text-ink">
                          {EXERCISE_MAP.get(step.exerciseId)?.name ?? step.exerciseId}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted">
                          {step.seconds}s
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-muted">
                    Giving your body quiet space today.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-bg p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <Sparkles className="h-4 w-4 text-accent-text" aria-hidden="true" />
                    Mind practice
                  </span>
                  <span className="text-xs text-muted">
                    {mindSeconds > 0 ? formatMinutesLabel(mindSeconds) : 'Skipped today'}
                  </span>
                </div>
                {activePlan.plan.mind.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {activePlan.plan.mind.map((step, i) => (
                      <li key={step.practiceId + i} className="flex justify-between gap-2">
                        <span className="text-ink">
                          {PRACTICE_MAP.get(step.practiceId)?.name ?? step.practiceId}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted">
                          {Math.round(step.seconds / 60)}m
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-muted">
                    Movement-only focus chosen for this session.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => navigate('/session')}
                className="tap-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90 sm:w-auto"
              >
                {activePlan.plan.safetyFlag === 'crisis'
                  ? 'Open gentle breathing'
                  : 'Begin guided session'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleRestDay}
                disabled={restLogged || todaySessions.some((s) => s.isRestDay)}
                className="tap-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-bg px-5 py-3 text-sm font-medium text-ink hover:bg-soft disabled:opacity-70 sm:w-auto"
              >
                <Feather className="h-4 w-4 text-accent-text" aria-hidden="true" />
                {restLogged || todaySessions.some((s) => s.isRestDay)
                  ? 'Rest day counted'
                  : 'Count today as rest'}
              </button>
            </div>

            <p className="mt-4 text-xs text-muted">
              MindMotion makes no medical accuracy claims. Stop any movement that
              causes sharp pain, and choose Support anytime if you feel overwhelmed.
            </p>
          </section>
        )
      )}

      {todayCheckIn && (
        <section className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-line bg-surface p-4 text-center">
            <div className="text-xs text-muted">Mood</div>
            <div className="mt-1 font-display text-2xl font-medium text-ink">
              {todayCheckIn.mood} / 5
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4 text-center">
            <div className="text-xs text-muted">Energy</div>
            <div className="mt-1 font-display text-2xl font-medium text-ink">
              {todayCheckIn.energy} / 5
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4 text-center">
            <div className="text-xs text-muted">Stress</div>
            <div className="mt-1 font-display text-2xl font-medium text-ink">
              {todayCheckIn.stress} / 5
            </div>
          </div>
        </section>
      )}

      <section className="animate-enter-delay-1 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Link
          to="/form-coach"
          className="tap-press group col-span-2 rounded-3xl border border-line bg-surface p-4 transition hover:border-accent/60 sm:col-span-1 sm:p-5"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-soft text-accent-text">
            <Camera className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 font-display text-lg font-medium text-ink sm:text-xl">
            Live Form Coach
          </h3>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            On-device camera cues &amp; rep counting.
          </p>
        </Link>

        <Link
          to="/mind"
          className="tap-press group rounded-3xl border border-line bg-surface p-4 transition hover:border-accent/60 sm:p-5"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-soft text-accent-text">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 font-display text-lg font-medium text-ink sm:text-xl">
            Mind practices
          </h3>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Breathing, timer &amp; reflection prompts.
          </p>
        </Link>

        <Link
          to="/journal"
          className="tap-press group rounded-3xl border border-line bg-surface p-4 transition hover:border-accent/60 sm:p-5"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-soft text-accent-text">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 font-display text-lg font-medium text-ink sm:text-xl">
            Private journal
          </h3>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Private notes, off by default for AI.
          </p>
        </Link>
      </section>
    </div>
  );
}
