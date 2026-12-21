import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useData } from '../contexts/DataContext';

const MOOD_LABELS = ['Very low', 'Low', 'Steady', 'Good', 'Bright'];
const ENERGY_LABELS = ['Drained', 'Low', 'Moderate', 'Energized', 'Full'];
const STRESS_LABELS = ['Calm', 'Easy', 'Some', 'High', 'Overwhelmed'];

function RatingScale({
  id,
  label,
  value,
  onChange,
  descriptors,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  descriptors: string[];
}) {
  return (
    <fieldset>
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <legend className="text-base font-semibold text-ink">{label}</legend>
        <span className="text-xs font-medium text-accent-text">
          {value} / 5 · {descriptors[value - 1]}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2" id={id}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value === n;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={active}
              aria-label={`${label} ${n} out of 5, ${descriptors[n - 1]}`}
              onClick={() => onChange(n)}
              className={`min-h-14 rounded-2xl border py-3 text-center transition active:scale-[0.96] ${
                active
                  ? 'border-accent bg-accent font-semibold text-on-accent'
                  : 'border-line bg-bg text-ink hover:border-accent/60'
              }`}
            >
              <div className="text-lg tabular-nums">{n}</div>
              <div
                className={`mt-0.5 hidden text-[11px] sm:block ${
                  active ? 'text-on-accent/90' : 'text-muted'
                }`}
              >
                {descriptors[n - 1]}
              </div>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function CheckInPage() {
  const { profile, todayCheckIn, submitCheckIn } = useData();
  const navigate = useNavigate();

  const [mood, setMood] = useState(todayCheckIn?.mood ?? 3);
  const [energy, setEnergy] = useState(todayCheckIn?.energy ?? 3);
  const [stress, setStress] = useState(todayCheckIn?.stress ?? 2);
  const [note, setNote] = useState(todayCheckIn?.note ?? '');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await submitCheckIn({
        mood,
        energy,
        stress,
        note: note.trim() || undefined,
      });
      if (!result.crisisDetected) {
        navigate('/');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Daily check-in
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Be honest—there is no right score. MindMotion adapts today’s plan to
          meet you where you are.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-7 rounded-3xl border border-line bg-surface p-6 sm:p-8"
      >
        <RatingScale
          id="mood-scale"
          label="Mood"
          value={mood}
          onChange={setMood}
          descriptors={MOOD_LABELS}
        />

        <RatingScale
          id="energy-scale"
          label="Energy"
          value={energy}
          onChange={setEnergy}
          descriptors={ENERGY_LABELS}
        />

        <RatingScale
          id="stress-scale"
          label="Stress"
          value={stress}
          onChange={setStress}
          descriptors={STRESS_LABELS}
        />

        <div>
          <label
            htmlFor="checkin-note"
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            Optional note (soreness, sleep, anything on your mind)
          </label>
          <textarea
            id="checkin-note"
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Example: Lower back feels tight from sitting, or feeling stretched thin at work."
            className="w-full resize-none rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/75"
          />
          <p className="mt-2 flex items-start gap-2 text-xs text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
            <span>
              {profile?.consent.shareNotesWithCoach
                ? 'Coach note reading is ON in Settings—notes may be sent to Gemini to tailor today’s session.'
                : 'Coach note reading is OFF—notes stay on your device (local safety & injury checks still protect you).'}
              {!profile?.consent.wellbeingData &&
                ' Wellbeing storage is OFF, so this check-in will only be used for today’s plan.'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-full border border-line bg-bg px-5 py-2.5 text-sm font-medium text-ink hover:bg-soft"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? 'Shaping your plan…' : 'See today’s plan'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
