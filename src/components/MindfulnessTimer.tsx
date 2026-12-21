import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatDuration } from '../lib/date';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.9);
  } catch {
    // Ignore audio errors in restricted contexts
  }
}

export function MindfulnessTimer({
  defaultMinutes = 3,
  onComplete,
}: {
  defaultMinutes?: number;
  onComplete?: (seconds: number) => void;
}) {
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [remaining, setRemaining] = useState(defaultMinutes * 60);
  const [running, setRunning] = useState(false);
  const [chime, setChime] = useState(true);

  const total = minutes * 60;
  const progress = total > 0 ? (total - remaining) / total : 0;
  const circumference = 2 * Math.PI * 66;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (chime) playGentleChime();
          onComplete?.(total);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, chime, total, onComplete]);

  function selectMinutes(mins: number) {
    setRunning(false);
    setMinutes(mins);
    setRemaining(mins * 60);
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 text-center sm:p-8">
      <div className="flex flex-wrap justify-center gap-2">
        {[2, 3, 5, 10].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => selectMinutes(m)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              minutes === m
                ? 'bg-accent text-on-accent'
                : 'bg-soft text-muted hover:text-ink'
            }`}
          >
            {m} min
          </button>
        ))}
      </div>

      <div className="relative mx-auto my-8 flex h-44 w-44 items-center justify-center">
        <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
          <circle
            cx="80"
            cy="80"
            r="66"
            fill="none"
            stroke="var(--soft)"
            strokeWidth="8"
          />
          <circle
            cx="80"
            cy="80"
            r="66"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-display text-3xl font-medium tabular-nums text-ink"
            aria-live="polite"
          >
            {formatDuration(remaining)}
          </span>
          <span className="mt-1 text-xs text-muted">
            {running ? 'Be gently here' : remaining === 0 ? 'Complete' : 'Quiet timer'}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (remaining === 0) setRemaining(total);
            setRunning((r) => !r);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90"
        >
          {running ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              {remaining === 0 ? 'Start again' : remaining < total ? 'Resume' : 'Start timer'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setRemaining(total);
          }}
          aria-label="Reset mindfulness timer"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-bg text-ink hover:bg-soft"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setChime((c) => !c)}
          aria-label={chime ? 'Mute ending chime' : 'Enable ending chime'}
          aria-pressed={chime}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-bg text-ink hover:bg-soft"
        >
          {chime ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
