import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Feather, Timer, Wind } from 'lucide-react';
import { BreathingGuide } from '../components/BreathingGuide';
import { MindfulnessTimer } from '../components/MindfulnessTimer';
import { REFLECTION_PROMPTS, getDailyPrompt } from '../data/reflectionPrompts';
import { getLocalDateKey } from '../lib/date';
import { useData } from '../contexts/DataContext';

type MindTab = 'breathing' | 'timer' | 'prompts';

export function MindPage() {
  const { logSession } = useData();
  const navigate = useNavigate();
  const [tab, setTab] = useState<MindTab>('breathing');
  const [loggedMsg, setLoggedMsg] = useState('');
  const dailyPrompt = getDailyPrompt(getLocalDateKey());

  async function recordPractice(name: string, seconds: number) {
    await logSession({
      date: getLocalDateKey(),
      mode: 'mind',
      level: 'gentle',
      completed: true,
      totalSeconds: seconds,
      bodySeconds: 0,
      mindSeconds: seconds,
      plan: {
        level: 'gentle',
        body: [],
        mind: [
          {
            practiceId:
              name === 'breathing' ? 'coherent-breathing-446' : 'single-point-focus',
            seconds,
          },
        ],
        explanation: `Standalone ${name} practice.`,
        safetyFlag: null,
      },
      planSource: 'rule-engine',
    });
    setLoggedMsg(`Saved ${Math.max(1, Math.round(seconds / 60))} min ${name} practice.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Mind practices
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Short, grounded tools to settle your nervous system and steady your focus.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Mind practice tools"
        className="relative grid grid-cols-3 rounded-2xl border border-line bg-surface p-1.5 sm:inline-grid sm:w-auto"
      >
        <div
          aria-hidden="true"
          className="spring-slide pointer-events-none absolute inset-y-1.5 left-1.5 right-1.5"
        >
          <div
            className="spring-slide h-full w-1/3 rounded-xl bg-accent shadow-xs"
            style={{
              transform: `translateX(${
                tab === 'breathing' ? 0 : tab === 'timer' ? 100 : 200
              }%)`,
            }}
          />
        </div>
        {(
          [
            { id: 'breathing', label: 'Breathing', icon: Wind },
            { id: 'timer', label: 'Timer', icon: Timer },
            { id: 'prompts', label: 'Prompts', icon: Feather },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.id);
                setLoggedMsg('');
              }}
              className={`tap-press relative z-10 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:px-5 sm:text-sm ${
                active ? 'text-on-accent' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loggedMsg && (
        <div
          role="status"
          className="inline-flex items-center gap-2 rounded-2xl bg-soft px-4 py-2.5 text-sm font-medium text-accent-text"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {loggedMsg}
        </div>
      )}

      {tab === 'breathing' && (
        <BreathingGuide
          targetSeconds={180}
          onComplete={(sec) => void recordPractice('breathing', sec)}
        />
      )}

      {tab === 'timer' && (
        <MindfulnessTimer
          defaultMinutes={3}
          onComplete={(sec) => void recordPractice('mindfulness', sec)}
        />
      )}

      {tab === 'prompts' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
            <span className="rounded-full bg-soft px-3 py-1 text-xs font-semibold text-accent-text">
              Today’s prompt · {dailyPrompt.category}
            </span>
            <h2 className="mt-4 font-display text-2xl font-medium text-ink">
              {dailyPrompt.text}
            </h2>
            <button
              type="button"
              onClick={() =>
                navigate('/journal', { state: { prompt: dailyPrompt.text } })
              }
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90"
            >
              Write in journal
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {REFLECTION_PROMPTS.filter((p) => p.id !== dailyPrompt.id).map(
              (prompt) => (
                <div
                  key={prompt.id}
                  className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5"
                >
                  <div>
                    <span className="text-xs font-semibold text-muted">
                      {prompt.category}
                    </span>
                    <p className="mt-2 font-display text-lg text-ink">
                      {prompt.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/journal', { state: { prompt: prompt.text } })
                    }
                    className="mt-4 self-start text-xs font-semibold text-accent-text hover:underline"
                  >
                    Reflect on this →
                  </button>
                </div>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}
