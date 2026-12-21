import { Activity, Feather, Heart, Sparkles } from 'lucide-react';
import { formatShortWeekday, getLastNDaysKeys } from '../lib/date';
import { useData } from '../contexts/DataContext';

export function ProgressPage() {
  const { checkins, sessions } = useData();
  const weekKeys = getLastNDaysKeys(7);
  const weekSet = new Set(weekKeys);

  const weekCheckins = checkins.filter((c) => weekSet.has(c.date));
  const weekSessions = sessions.filter((s) => weekSet.has(s.date));

  const bodyMinutes = Math.round(
    weekSessions.reduce((sum, s) => sum + s.bodySeconds, 0) / 60,
  );
  const mindMinutes = Math.round(
    weekSessions.reduce((sum, s) => sum + s.mindSeconds, 0) / 60,
  );
  const restDays = weekSessions.filter((s) => s.isRestDay).length;
  const rated = weekSessions.filter((s) => typeof s.rating === 'number');
  const avgSatisfaction =
    rated.length > 0
      ? (rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length).toFixed(1)
      : '—';

  const moodTracked = weekSessions.filter((s) => s.helpedMood);
  const moodHelpedPct =
    moodTracked.length > 0
      ? Math.round(
          (moodTracked.filter(
            (s) => s.helpedMood === 'yes' || s.helpedMood === 'somewhat',
          ).length /
            moodTracked.length) *
            100,
        )
      : null;

  const avgMood =
    weekCheckins.length > 0
      ? (
          weekCheckins.reduce((sum, c) => sum + c.mood, 0) / weekCheckins.length
        ).toFixed(1)
      : '—';

  const maxDaySeconds = Math.max(
    60,
    ...weekKeys.map((key) =>
      weekSessions
        .filter((s) => s.date === key)
        .reduce((sum, s) => sum + s.totalSeconds, 0),
    ),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Weekly balance
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          No streaks, no missed-day warnings. Movement, mind practice, and rest
          all count equally here.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Activity className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Body time
          </div>
          <div className="mt-2 font-display text-3xl font-medium tabular-nums text-ink">
            {bodyMinutes} min
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Sparkles className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Mind time
          </div>
          <div className="mt-2 font-display text-3xl font-medium tabular-nums text-ink">
            {mindMinutes} min
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Feather className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Rest days honored
          </div>
          <div className="mt-2 font-display text-3xl font-medium tabular-nums text-ink">
            {restDays}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Heart className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Avg. satisfaction
          </div>
          <div className="mt-2 font-display text-3xl font-medium tabular-nums text-ink">
            {avgSatisfaction === '—' ? '—' : `${avgSatisfaction} / 5`}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">
              Past 7 days
            </h2>
            <p className="text-xs text-muted">
              Equal view of body work (solid) and mind practice (soft).
            </p>
          </div>
          <div className="text-xs text-muted">
            Avg. mood: <strong className="text-ink">{avgMood}</strong>
            {moodHelpedPct !== null && (
              <>
                {' '}
                · Sessions helping mood:{' '}
                <strong className="text-ink">{moodHelpedPct}%</strong>
              </>
            )}
          </div>
        </div>

        <div
          className="mt-8 grid grid-cols-7 items-end gap-2 sm:gap-4"
          role="img"
          aria-label="Bar summary of body and mind practice minutes over the last seven days"
        >
          {weekKeys.map((key) => {
            const daySessions = weekSessions.filter((s) => s.date === key);
            const dayBody = daySessions.reduce((sum, s) => sum + s.bodySeconds, 0);
            const dayMind = daySessions.reduce((sum, s) => sum + s.mindSeconds, 0);
            const isRest = daySessions.some((s) => s.isRestDay);
            const checkIn = weekCheckins.find((c) => c.date === key);
            const bodyPct = Math.round((dayBody / maxDaySeconds) * 100);
            const mindPct = Math.round((dayMind / maxDaySeconds) * 100);

            return (
              <div key={key} className="flex flex-col items-center gap-2">
                <div className="flex h-36 w-full max-w-10 flex-col justify-end overflow-hidden rounded-xl bg-bg p-1">
                  {dayBody === 0 && dayMind === 0 ? (
                    isRest ? (
                      <div
                        title="Rest day honored"
                        className="h-3 w-full rounded-md bg-support/50"
                      />
                    ) : (
                      <div className="h-1 w-full rounded-full bg-line/60" />
                    )
                  ) : (
                    <div className="flex h-full flex-col justify-end gap-0.5">
                      {mindPct > 0 && (
                        <div
                          className="w-full rounded-t-md bg-accent/45"
                          style={{ height: `${Math.max(8, mindPct)}%` }}
                          title={`${Math.round(dayMind / 60)}m mind`}
                        />
                      )}
                      {bodyPct > 0 && (
                        <div
                          className="w-full rounded-b-md bg-accent"
                          style={{ height: `${Math.max(8, bodyPct)}%` }}
                          title={`${Math.round(dayBody / 60)}m body`}
                        />
                      )}
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <div className="text-xs font-medium text-ink">
                    {formatShortWeekday(key)}
                  </div>
                  <div className="text-[10px] text-muted">
                    {checkIn ? `Mood ${checkIn.mood}` : isRest ? 'Rest' : '—'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap gap-4 border-t border-line pt-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-accent" aria-hidden="true" />
            Body work
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-xs bg-accent/45"
              aria-hidden="true"
            />
            Mind practice
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-xs bg-support/50"
              aria-hidden="true"
            />
            Rest day counted
          </span>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-6">
        <h2 className="font-display text-xl font-medium text-ink">
          Recent sessions
        </h2>
        {weekSessions.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            When you finish a session or log a rest day, it appears calmly here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {weekSessions.slice(0, 8).map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <span className="font-medium capitalize text-ink">
                    {s.isRestDay
                      ? 'Intentional rest day'
                      : `${s.level} ${s.mode === 'both' ? 'body + mind' : s.mode} session`}
                  </span>
                  <span className="ml-2 text-xs text-muted">{s.date}</span>
                </div>
                <div className="text-xs text-muted">
                  {s.isRestDay
                    ? 'Recovery counts'
                    : `${Math.max(1, Math.round(s.totalSeconds / 60))} min${
                        s.rating ? ` · Rated ${s.rating}/5` : ''
                      }`}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
