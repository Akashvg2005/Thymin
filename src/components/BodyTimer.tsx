import { useEffect, useState } from 'react';
import { Camera, Check, Pause, Play, SkipForward } from 'lucide-react';
import { formatDuration } from '../lib/date';
import { CameraFormCoach } from './CameraFormCoach';

export interface ActiveSessionStep {
  id: string;
  exerciseId?: string;
  kind: 'body' | 'mind';
  name: string;
  seconds: number;
  steps: string[];
  contraindications: string[];
  subtitle: string;
}

export function BodyTimer({
  items,
  onCompleteAll,
}: {
  items: ActiveSessionStep[];
  onCompleteAll: (completedBodySec: number, completedMindSec: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(items[0]?.seconds ?? 60);
  const [running, setRunning] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [bodyDone, setBodyDone] = useState(0);
  const [mindDone, setMindDone] = useState(0);

  const current = items[index];

  useEffect(() => {
    if (!current) return;
    setRemaining(current.seconds);
  }, [current]);

  useEffect(() => {
    if (!running || !current) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          const nextBody = bodyDone + (current.kind === 'body' ? current.seconds : 0);
          const nextMind = mindDone + (current.kind === 'mind' ? current.seconds : 0);
          setBodyDone(nextBody);
          setMindDone(nextMind);
          if (index + 1 >= items.length) {
            setRunning(false);
            onCompleteAll(nextBody, nextMind);
            return 0;
          }
          setIndex((i) => i + 1);
          return items[index + 1].seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, current, index, items, bodyDone, mindDone, onCompleteAll]);

  function skipStep() {
    if (!current) return;
    const elapsed = Math.max(0, current.seconds - remaining);
    const nextBody = bodyDone + (current.kind === 'body' ? elapsed : 0);
    const nextMind = mindDone + (current.kind === 'mind' ? elapsed : 0);
    setBodyDone(nextBody);
    setMindDone(nextMind);
    if (index + 1 >= items.length) {
      setRunning(false);
      onCompleteAll(nextBody, nextMind);
    } else {
      setIndex((i) => i + 1);
    }
  }

  if (!current) return null;

  const pct =
    current.seconds > 0
      ? Math.min(100, Math.round(((current.seconds - remaining) / current.seconds) * 100))
      : 100;

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent-text">
          {current.kind === 'body' ? 'Body movement' : 'Mind practice'}
        </span>
        <div className="flex items-center gap-2">
          {current.kind === 'body' && (
            <button
              type="button"
              aria-pressed={cameraOpen}
              onClick={() => setCameraOpen((v) => !v)}
              className={`tap-press inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                cameraOpen
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-bg text-ink hover:border-accent/60'
              }`}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              {cameraOpen ? 'Hide camera' : 'Form camera'}
            </button>
          )}
          <span className="text-xs font-medium text-muted">
            Step {index + 1} of {items.length}
          </span>
        </div>
      </div>

      {current.kind === 'body' && cameraOpen && (
        <div className="mt-4">
          <CameraFormCoach
            exerciseId={current.exerciseId}
            exerciseName={current.name}
            autoStart
          />
        </div>
      )}

      <h2 className="mt-4 font-display text-3xl font-medium text-ink">
        {current.name}
      </h2>
      <p className="mt-1 text-sm text-muted">{current.subtitle}</p>

      <div className="my-6">
        <div className="flex items-baseline justify-between">
          <span
            className="font-display text-5xl font-medium tabular-nums text-ink"
            aria-live="polite"
          >
            {formatDuration(remaining)}
          </span>
          <span className="text-xs text-muted">
            of {formatDuration(current.seconds)}
          </span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-soft">
          <div
            className="h-full rounded-full bg-accent transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <ol className="space-y-2.5 rounded-2xl bg-bg p-4 text-sm text-ink">
        {current.steps.map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-semibold text-accent-text">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {current.contraindications.length > 0 && (
        <p className="mt-4 rounded-2xl bg-support-bg px-4 py-2.5 text-xs text-support">
          <strong>Listen to your body:</strong> {current.contraindications[0]}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-on-accent transition active:scale-[0.98] hover:opacity-90 sm:px-6"
        >
          {running ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              Resume
            </>
          )}
        </button>

        <button
          type="button"
          onClick={skipStep}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line bg-bg px-4 py-3 text-sm font-semibold text-ink transition active:scale-[0.98] hover:bg-soft sm:px-5"
        >
          {index + 1 >= items.length ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Finish session
            </>
          ) : (
            <>
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Next step
            </>
          )}
        </button>
      </div>
    </div>
  );
}
