import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Star } from 'lucide-react';
import { BodyTimer, type ActiveSessionStep } from '../components/BodyTimer';
import { EXERCISE_MAP, PRACTICE_MAP } from '../data/library';
import { formatMinutesLabel, getLocalDateKey } from '../lib/date';
import { useData } from '../contexts/DataContext';
import type { HelpedMood, SessionMode } from '../types/domain';

type Stage = 'active' | 'feedback' | 'summary';

export function SessionPage() {
  const { activePlan, logSession } = useData();
  const navigate = useNavigate();

  const [stage, setStage] = useState<Stage>('active');
  const [bodySec, setBodySec] = useState(0);
  const [mindSec, setMindSec] = useState(0);
  const [rating, setRating] = useState(4);
  const [helpedMood, setHelpedMood] = useState<HelpedMood>('yes');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const steps: ActiveSessionStep[] = useMemo(() => {
    if (!activePlan) return [];
    const bodySteps: ActiveSessionStep[] = activePlan.plan.body.map((b, i) => {
      const ex = EXERCISE_MAP.get(b.exerciseId);
      return {
        id: `${b.exerciseId}-${i}`,
        exerciseId: b.exerciseId,
        kind: 'body',
        name: ex?.name ?? b.exerciseId,
        seconds: b.seconds,
        steps: ex?.steps ?? ['Move steadily at a comfortable pace.'],
        contraindications: ex?.contraindications ?? [],
        subtitle: ex
          ? `${ex.intensity} movement · ${ex.focusTags.join(', ')}`
          : 'Body movement',
      };
    });

    const mindSteps: ActiveSessionStep[] = activePlan.plan.mind.map((m, i) => {
      const pr = PRACTICE_MAP.get(m.practiceId);
      return {
        id: `${m.practiceId}-${i}`,
        kind: 'mind',
        name: pr?.name ?? m.practiceId,
        seconds: m.seconds,
        steps: pr?.steps ?? ['Rest your attention calmly on your breath.'],
        contraindications: pr?.contraindications ?? [],
        subtitle: pr
          ? `${pr.category} · ${pr.focusTags.join(', ')}`
          : 'Mind practice',
      };
    });

    return activePlan.order === 'mind-first'
      ? [...mindSteps, ...bodySteps]
      : [...bodySteps, ...mindSteps];
  }, [activePlan]);

  if (!activePlan || steps.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-8 text-center">
        <h1 className="font-display text-2xl font-medium text-ink">
          No session queued yet
        </h1>
        <p className="mt-2 text-sm text-muted">
          Start with a quick daily check-in so MindMotion can prepare a calm
          session that fits today.
        </p>
        <Link
          to="/check-in"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90"
        >
          Go to check-in
        </Link>
      </div>
    );
  }

  function handleCompleteAll(completedBody: number, completedMind: number) {
    setBodySec(completedBody);
    setMindSec(completedMind);
    setStage('feedback');
  }

  async function submitFeedback() {
    if (!activePlan) return;
    setSaving(true);
    const mode: SessionMode =
      activePlan.plan.body.length > 0 && activePlan.plan.mind.length > 0
        ? 'both'
        : activePlan.plan.body.length > 0
          ? 'body'
          : 'mind';
    try {
      await logSession({
        date: getLocalDateKey(),
        mode,
        level: activePlan.plan.level,
        completed: true,
        totalSeconds: bodySec + mindSec,
        bodySeconds: bodySec,
        mindSeconds: mindSec,
        rating,
        helpedMood,
        comment: comment.trim() || undefined,
        plan: activePlan.plan,
        planSource: activePlan.source,
      });
      setStage('summary');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Today
        </Link>
        <span className="text-xs font-medium capitalize text-muted">
          {activePlan.plan.level} ·{' '}
          {activePlan.order === 'mind-first' ? 'Mind first' : 'Body first'}
        </span>
      </div>

      {stage === 'active' && (
        <BodyTimer items={steps} onCompleteAll={handleCompleteAll} />
      )}

      {stage === 'feedback' && (
        <section className="space-y-6 rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-text">
              Session complete
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium text-ink">
              How did that feel?
            </h1>
            <p className="mt-1 text-sm text-muted">
              Your feedback helps tune future suggestions—never graded, never judged.
            </p>
          </div>

          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold text-ink">
              Overall satisfaction (1 to 5)
            </legend>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={rating === n}
                  aria-label={`${n} out of 5`}
                  onClick={() => setRating(n)}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-2xl border py-3 text-sm font-semibold transition ${
                    rating === n
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-line bg-bg text-ink hover:border-accent/60'
                  }`}
                >
                  <Star
                    className={`h-4 w-4 ${rating >= n ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{n}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold text-ink">
              Did this help your mood?
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'yes', label: 'Yes' },
                  { id: 'somewhat', label: 'Somewhat' },
                  { id: 'no', label: 'Not today' },
                ] as { id: HelpedMood; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={helpedMood === opt.id}
                  onClick={() => setHelpedMood(opt.id)}
                  className={`rounded-2xl border py-3 text-sm font-semibold transition ${
                    helpedMood === opt.id
                      ? 'border-accent bg-soft text-ink'
                      : 'border-line bg-bg text-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="feedback-comment"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              Optional reflection
            </label>
            <textarea
              id="feedback-comment"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What felt good? Anything to keep lighter next time?"
              className="w-full resize-none rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-ink"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void submitFeedback()}
            className="w-full rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90 disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save & view summary'}
          </button>
        </section>
      )}

      {stage === 'summary' && (
        <section className="rounded-3xl border border-line bg-surface p-8 text-center">
          <CheckCircle2
            className="mx-auto h-12 w-12 text-accent-text"
            aria-hidden="true"
          />
          <h1 className="mt-4 font-display text-3xl font-medium text-ink">
            Well done showing up today
          </h1>
          <p className="mt-2 text-sm text-muted">
            Every quiet minute counts—strength is built gently over time.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 text-left">
            <div className="rounded-2xl bg-bg p-4">
              <div className="text-xs text-muted">Body work</div>
              <div className="mt-1 font-display text-2xl font-medium text-ink">
                {bodySec > 0 ? formatMinutesLabel(bodySec) : 'Rested'}
              </div>
            </div>
            <div className="rounded-2xl bg-bg p-4">
              <div className="text-xs text-muted">Mind practice</div>
              <div className="mt-1 font-display text-2xl font-medium text-ink">
                {mindSec > 0 ? formatMinutesLabel(mindSec) : 'Rested'}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90"
            >
              Return to Today
            </button>
            <button
              type="button"
              onClick={() => navigate('/progress')}
              className="rounded-full border border-line bg-bg px-6 py-3 text-sm font-semibold text-ink hover:bg-soft"
            >
              Weekly overview
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
