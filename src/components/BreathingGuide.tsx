import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

export interface BreathPattern {
  id: '446' | 'box' | '478';
  label: string;
  subtitle: string;
  phases: { label: string; seconds: number; scale: number }[];
}

const BREATH_PATTERNS: BreathPattern[] = [
  {
    id: '446',
    label: 'Steady (4–4–6)',
    subtitle: 'Longer exhale to soften stress',
    phases: [
      { label: 'Breathe in', seconds: 4, scale: 1.24 },
      { label: 'Rest softly', seconds: 4, scale: 1.24 },
      { label: 'Breathe out', seconds: 6, scale: 0.88 },
    ],
  },
  {
    id: 'box',
    label: 'Box (4–4–4–4)',
    subtitle: 'Even rhythm for calm focus',
    phases: [
      { label: 'Breathe in', seconds: 4, scale: 1.22 },
      { label: 'Hold gently', seconds: 4, scale: 1.22 },
      { label: 'Breathe out', seconds: 4, scale: 0.88 },
      { label: 'Pause empty', seconds: 4, scale: 0.88 },
    ],
  },
  {
    id: '478',
    label: 'Wind-down (4–7–8)',
    subtitle: 'Deep settle before sleep',
    phases: [
      { label: 'Breathe in', seconds: 4, scale: 1.24 },
      { label: 'Hold lightly', seconds: 7, scale: 1.24 },
      { label: 'Exhale slowly', seconds: 8, scale: 0.86 },
    ],
  },
];

export function BreathingGuide({
  initialPattern = '446',
  targetSeconds = 180,
  autoStart = false,
  onComplete,
}: {
  initialPattern?: BreathPattern['id'];
  targetSeconds?: number;
  autoStart?: boolean;
  onComplete?: (elapsedSeconds: number) => void;
}) {
  const [patternId, setPatternId] = useState<BreathPattern['id']>(initialPattern);
  const [running, setRunning] = useState(autoStart);
  const [elapsed, setElapsed] = useState(0);

  const pattern = useMemo(
    () => BREATH_PATTERNS.find((p) => p.id === patternId) ?? BREATH_PATTERNS[0],
    [patternId],
  );

  const cycleLength = useMemo(
    () => pattern.phases.reduce((sum, p) => sum + p.seconds, 0),
    [pattern],
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= targetSeconds) {
          setRunning(false);
          onComplete?.(targetSeconds);
          return targetSeconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, targetSeconds, onComplete]);

  const currentPhaseInfo = useMemo(() => {
    const pos = elapsed % cycleLength;
    let cursor = 0;
    for (const phase of pattern.phases) {
      if (pos < cursor + phase.seconds) {
        return {
          ...phase,
          remaining: phase.seconds - (pos - cursor),
        };
      }
      cursor += phase.seconds;
    }
    return { ...pattern.phases[0], remaining: pattern.phases[0].seconds };
  }, [elapsed, cycleLength, pattern]);

  const remainingTotal = Math.max(0, targetSeconds - elapsed);
  const mm = Math.floor(remainingTotal / 60);
  const ss = String(remainingTotal % 60).padStart(2, '0');

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 text-center sm:p-8">
      <div
        role="tablist"
        aria-label="Breathing rhythm"
        className="mx-auto flex max-w-md flex-wrap justify-center gap-2"
      >
        {BREATH_PATTERNS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={patternId === item.id}
            onClick={() => {
              setPatternId(item.id);
              setElapsed(0);
              setRunning(false);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              patternId === item.id
                ? 'bg-accent text-on-accent'
                : 'bg-soft text-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="mt-3 text-sm text-muted">{pattern.subtitle}</p>

      <div className="my-10 flex items-center justify-center">
        <div
          className="relative flex h-44 w-44 items-center justify-center rounded-full bg-soft/80 transition-transform ease-in-out"
          style={{
            transform: `scale(${running ? currentPhaseInfo.scale : 1})`,
            transitionDuration: `${running ? currentPhaseInfo.seconds * 1000 : 400}ms`,
          }}
        >
          <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full border border-line bg-surface shadow-sm">
            <span
              className="font-display text-lg font-medium text-ink"
              aria-live="polite"
            >
              {running ? currentPhaseInfo.label : 'Ready'}
            </span>
            <span className="mt-1 text-2xl font-semibold tabular-nums text-accent-text">
              {running ? currentPhaseInfo.remaining : `${mm}:${ss}`}
            </span>
          </div>
        </div>
      </div>

      <div className="mb-5 text-xs font-medium tabular-nums text-muted">
        Time remaining: {mm}:{ss}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition hover:opacity-90"
        >
          {running ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              {elapsed > 0 && elapsed < targetSeconds ? 'Resume' : 'Begin breathing'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setElapsed(0);
          }}
          aria-label="Reset breathing timer"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-bg text-ink hover:bg-soft"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
