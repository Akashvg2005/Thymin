import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CameraFormCoach } from '../components/CameraFormCoach';
import { EXERCISES } from '../data/library';
import { getFormModeForExercise } from '../lib/poseAnalysis';

const FEATURED_IDS = [
  'bodyweight-squats',
  'incline-pushups',
  'reverse-lunges',
  'forearm-plank',
  'easy-wall-angels',
];

export function FormCoachPage() {
  const [selectedId, setSelectedId] = useState(FEATURED_IDS[0]);
  const selectedExercise =
    EXERCISES.find((e) => e.id === selectedId) ?? EXERCISES[0];
  const formMode = getFormModeForExercise(selectedExercise.id);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/"
          className="tap-press inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Today
        </Link>
        <span className="rounded-full bg-soft px-3 py-1 text-[11px] font-semibold capitalize text-accent-text">
          {formMode.replace('-', ' ')} mode
        </span>
      </div>

      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Live Form Coach
        </h1>
        <p className="mt-1 text-sm text-muted">
          Pick a movement and let your phone camera gently guide your posture
          and count reps—privately on your device.
        </p>
      </div>

      {/* Swipeable exercise picker chips for mobile */}
      <div
        role="tablist"
        aria-label="Choose exercise for camera guidance"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {FEATURED_IDS.map((id) => {
          const ex = EXERCISES.find((e) => e.id === id);
          if (!ex) return null;
          const active = selectedId === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(id)}
              className={`tap-press min-h-11 shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-surface text-ink hover:border-accent/60'
              }`}
            >
              {ex.name}
            </button>
          );
        })}
      </div>

      <CameraFormCoach
        exerciseId={selectedExercise.id}
        exerciseName={selectedExercise.name}
      />

      <section className="rounded-3xl border border-line bg-surface p-5">
        <h2 className="font-display text-xl font-medium text-ink">
          How to do {selectedExercise.name}
        </h2>
        <ol className="mt-3 space-y-2 text-sm text-ink">
          {selectedExercise.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-semibold text-accent-text">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
