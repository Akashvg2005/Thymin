import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Feather, Heart, Sparkles } from 'lucide-react';
import { LiquidRing } from '../components/LiquidRing';
import { formatReadableDate, formatShortWeekday, getLastNDaysKeys } from '../lib/date';
import { useData } from '../contexts/DataContext';

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function ProgressPage() {
  const { checkins, sessions } = useData();
  const weekKeys = useMemo(() => getLastNDaysKeys(7), []);
  const weekSet = useMemo(() => new Set(weekKeys), [weekKeys]);
  const [selectedDay, setSelectedDay] = useState<string>(
    weekKeys[weekKeys.length - 1],
  );

  const weekCheckins = checkins.filter((c) => weekSet.has(c.date));
  const weekSessions = sessions.filter((s) => weekSet.has(s.date));

  const bodyMinutes = Math.round(
    weekSessions.reduce((sum, s) => sum + s.bodySeconds, 0) / 60,
  );
  const mindMinutes = Math.round(
    weekSessions.reduce((sum, s) => sum + s.mindSeconds, 0) / 60,
  );
  const totalMinutes = bodyMinutes + mindMinutes;
  const bodyShare =
    totalMinutes > 0 ? Math.round((bodyMinutes / totalMinutes) * 100) : 50;
  const mindShare = totalMinutes > 0 ? 100 - bodyShare : 50;

  const restDays = weekSessions.filter((s) => s.isRestDay).length;
  const rated = weekSessions.filter((s) => typeof s.rating === 'number');
  const avgSatisfactionNum =
    rated.length > 0
      ? Number(
          (
            rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length
          ).toFixed(1),
        )
      : null;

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

  const dayStats = useMemo(
    () =>
      weekKeys.map((key) => {
        const daySessions = weekSessions.filter((s) => s.date === key);
        const bodySec = daySessions.reduce((sum, s) => sum + s.bodySeconds, 0);
        const mindSec = daySessions.reduce((sum, s) => sum + s.mindSeconds, 0);
        const isRest = daySessions.some((s) => s.isRestDay);
        const checkIn = weekCheckins.find((c) => c.date === key) ?? null;
        return {
          key,
          label: formatShortWeekday(key),
          bodyMin: Math.round(bodySec / 60),
          mindMin: Math.round(mindSec / 60),
          totalSec: bodySec + mindSec,
          isRest,
          checkIn,
        };
      }),
    [weekKeys, weekSessions, weekCheckins],
  );

  const maxDaySeconds = Math.max(
    180,
    ...dayStats.map((d) => d.totalSec),
  );

  const inspected =
    dayStats.find((d) => d.key === selectedDay) ?? dayStats[dayStats.length - 1];

  // Radial ring math (r = 54 -> circumference ~ 339.29)
  const ringCircumference = 2 * Math.PI * 54;
  const bodyArc =
    totalMinutes > 0 ? (bodyMinutes / totalMinutes) * ringCircumference : ringCircumference * 0.5;
  const mindArc =
    totalMinutes > 0 ? (mindMinutes / totalMinutes) * ringCircumference : ringCircumference * 0.5;

  // Mood & Energy trend coordinates (SVG viewBox 320 x 130)
  const trendData = useMemo(() => {
    const moodPts: { x: number; y: number; key: string; mood: number; energy: number }[] = [];
    const energyPts: { x: number; y: number }[] = [];
    const padX = 24;
    const width = 320 - padX * 2;
    const mapY = (score: number) => 106 - ((score - 1) / 4) * 82;

    dayStats.forEach((d, idx) => {
      if (!d.checkIn) return;
      const x = padX + (idx / Math.max(1, dayStats.length - 1)) * width;
      moodPts.push({
        x,
        y: mapY(d.checkIn.mood),
        key: d.key,
        mood: d.checkIn.mood,
        energy: d.checkIn.energy,
      });
      energyPts.push({ x, y: mapY(d.checkIn.energy) });
    });

    const moodLine = buildSmoothPath(moodPts);
    const energyLine = buildSmoothPath(energyPts);
    const moodArea =
      moodPts.length >= 2
        ? `${moodLine} L ${moodPts[moodPts.length - 1].x} 112 L ${moodPts[0].x} 112 Z`
        : '';

    return { moodPts, energyPts, moodLine, energyLine, moodArea };
  }, [dayStats]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Weekly balance
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          No streaks, no missed-day warnings. Movement, mind practice, and rest
          all count equally.
        </p>
      </div>

      {/* Hero Equal-Weight Body & Mind Balance Ring */}
      <section className="glass-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="var(--soft)"
                  strokeWidth="12"
                />
                {/* Mind arc */}
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="var(--support)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${mindArc} ${ringCircumference}`}
                  strokeDashoffset={-bodyArc}
                  opacity={totalMinutes > 0 ? 0.88 : 0.35}
                  style={{ transition: 'stroke-dasharray 700ms var(--ease-smooth)' }}
                />
                {/* Body arc */}
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${bodyArc} ${ringCircumference}`}
                  opacity={totalMinutes > 0 ? 1 : 0.45}
                  style={{ transition: 'stroke-dasharray 700ms var(--ease-smooth)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-3xl font-medium tabular-nums text-ink">
                  {totalMinutes}
                </span>
                <span className="text-[11px] font-medium text-muted">
                  total min
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                  Body work · {bodyShare}%
                </span>
                <div className="text-xs text-muted">{bodyMinutes} min this week</div>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full bg-support" aria-hidden="true" />
                  Mind practice · {mindShare}%
                </span>
                <div className="text-xs text-muted">{mindMinutes} min this week</div>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-[11px] font-semibold text-accent-text">
                <Feather className="h-3 w-3" aria-hidden="true" />
                {restDays} rest {restDays === 1 ? 'day' : 'days'} honored
              </div>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
            <div className="rounded-2xl bg-bg/75 px-4 py-2.5 text-xs text-muted">
              Avg. mood:{' '}
              <strong className="text-sm font-semibold text-ink">{avgMood} / 5</strong>
              {moodHelpedPct !== null && (
                <span className="block sm:mt-0.5">
                  Helped mood:{' '}
                  <strong className="text-accent-text">{moodHelpedPct}%</strong> of sessions
                </span>
              )}
            </div>
            <Link
              to="/check-in"
              className="btn-primary sheen inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-on-accent"
            >
              Today’s check-in
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2x2 Quick Metric Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Body time</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-soft text-accent-text">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-medium tabular-nums text-ink">
            {bodyMinutes} <span className="text-sm font-normal text-muted">min</span>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Mind time</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-support-bg text-support">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-medium tabular-nums text-ink">
            {mindMinutes} <span className="text-sm font-normal text-muted">min</span>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Rest honored</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-soft text-accent-text">
              <Feather className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-medium tabular-nums text-ink">
            {restDays} <span className="text-sm font-normal text-muted">days</span>
          </div>
        </div>

        <div className="glass-card flex items-center justify-between gap-2 rounded-2xl p-4 sm:p-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Heart className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Satisfaction
            </div>
            <div className="mt-2 font-display text-2xl font-medium tabular-nums text-ink">
              {avgSatisfactionNum !== null ? `${avgSatisfactionNum} / 5` : '—'}
            </div>
          </div>
          {avgSatisfactionNum !== null && (
            <LiquidRing
              value={avgSatisfactionNum}
              max={5}
              label="Average satisfaction"
              size={52}
            />
          )}
        </div>
      </section>

      {/* Interactive 7-Day Activity Bar Graph */}
      <section className="glass-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">
              7-day rhythm
            </h2>
            <p className="text-xs text-muted">
              Tap any day to inspect body minutes, mind minutes, and check-in scores.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-accent" aria-hidden="true" />
              Body
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-support" aria-hidden="true" />
              Mind
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-soft ring-1 ring-accent/50" aria-hidden="true" />
              Rest
            </span>
          </div>
        </div>

        <div className="relative mt-6">
          {/* Subtle gridlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 flex h-40 flex-col justify-between"
          >
            <span className="border-b border-dashed border-line/60" />
            <span className="border-b border-dashed border-line/60" />
            <span className="border-b border-line/80" />
          </div>

          <div
            className="relative grid grid-cols-7 items-end gap-1.5 sm:gap-3"
            role="listbox"
            aria-label="Past 7 days activity breakdown"
          >
            {dayStats.map((d, idx) => {
              const bodySec = d.bodyMin * 60;
              const mindSec = d.mindMin * 60;
              const bodyPct = Math.round((bodySec / maxDaySeconds) * 100);
              const mindPct = Math.round((mindSec / maxDaySeconds) * 100);
              const isSelected = d.key === selectedDay;

              return (
                <button
                  key={d.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDay(d.key)}
                  className={`tap-press group flex flex-col items-center gap-2 rounded-2xl p-1.5 transition ${
                    isSelected ? 'bg-soft/85 ring-1 ring-accent/50' : 'hover:bg-soft/45'
                  }`}
                >
                  <div className="flex h-40 w-full max-w-10 flex-col justify-end overflow-hidden rounded-xl bg-bg/55 p-1">
                    {d.bodyMin === 0 && d.mindMin === 0 ? (
                      d.isRest ? (
                        <div
                          className="animate-bar-rise h-4 w-full rounded-lg bg-soft ring-1 ring-accent/45"
                          style={{ animationDelay: `${idx * 45}ms` }}
                        />
                      ) : (
                        <div className="h-1.5 w-full rounded-full bg-line/60" />
                      )
                    ) : (
                      <div
                        className="animate-bar-rise flex h-full flex-col justify-end gap-1"
                        style={{ animationDelay: `${idx * 55}ms` }}
                      >
                        {mindPct > 0 && (
                          <div
                            className="w-full rounded-md bg-support/85 shadow-xs"
                            style={{ height: `${Math.max(10, mindPct)}%` }}
                          />
                        )}
                        {bodyPct > 0 && (
                          <div
                            className="w-full rounded-md bg-accent shadow-xs"
                            style={{ height: `${Math.max(10, bodyPct)}%` }}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-center">
                    <div
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-accent-text' : 'text-ink'
                      }`}
                    >
                      {d.label}
                    </div>
                    <div className="text-[10px] tabular-nums text-muted">
                      {d.bodyMin + d.mindMin > 0
                        ? `${d.bodyMin + d.mindMin}m`
                        : d.isRest
                          ? 'Rest'
                          : '—'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected day detail strip */}
        {inspected && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-bg/75 px-4 py-3 text-xs">
            <span className="font-semibold text-ink">
              {formatReadableDate(inspected.key)}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-muted">
              <span>
                Body: <strong className="text-ink">{inspected.bodyMin}m</strong>
              </span>
              <span>
                Mind: <strong className="text-ink">{inspected.mindMin}m</strong>
              </span>
              {inspected.isRest && (
                <span className="rounded-full bg-soft px-2 py-0.5 font-semibold text-accent-text">
                  Rest counted
                </span>
              )}
              {inspected.checkIn && (
                <span>
                  Mood <strong className="text-ink">{inspected.checkIn.mood}</strong> · Energy{' '}
                  <strong className="text-ink">{inspected.checkIn.energy}</strong> · Stress{' '}
                  <strong className="text-ink">{inspected.checkIn.stress}</strong>
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Smooth Mood & Energy Area Trend Chart */}
      <section className="glass-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">
              Mood &amp; energy wave
            </h2>
            <p className="text-xs text-muted">
              Notice gentle shifts over the week without judgment.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-accent" aria-hidden="true" />
              Mood
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 border-t-2 border-dashed border-support"
                aria-hidden="true"
              />
              Energy
            </span>
          </div>
        </div>

        {trendData.moodPts.length < 2 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-line bg-bg/50 p-6 text-center text-sm text-muted">
            Check in across 2 or more days this week to reveal your mood &amp;
            energy trend curve.
          </div>
        ) : (
          <div className="mt-4">
            <svg
              viewBox="0 0 320 130"
              className="h-44 w-full overflow-visible"
              role="img"
              aria-label="Line and area trend of mood and energy scores over the last seven days"
            >
              <defs>
                <linearGradient id="thyminMoodArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Y-axis scale guides (5, 3, 1) */}
              {[
                { label: '5', y: 24 },
                { label: '3', y: 65 },
                { label: '1', y: 106 },
              ].map((g) => (
                <g key={g.label}>
                  <line
                    x1="20"
                    y1={g.y}
                    x2="306"
                    y2={g.y}
                    stroke="var(--line)"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                    opacity="0.7"
                  />
                  <text
                    x="6"
                    y={g.y + 3}
                    fontSize="9"
                    fill="var(--muted)"
                  >
                    {g.label}
                  </text>
                </g>
              ))}

              {trendData.moodArea && (
                <path d={trendData.moodArea} fill="url(#thyminMoodArea)" />
              )}

              {trendData.energyLine && (
                <path
                  d={trendData.energyLine}
                  fill="none"
                  stroke="var(--support)"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />
              )}

              {trendData.moodLine && (
                <path
                  d={trendData.moodLine}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}

              {trendData.moodPts.map((pt) => {
                const active = pt.key === selectedDay;
                return (
                  <g
                    key={pt.key}
                    className="cursor-pointer"
                    onClick={() => setSelectedDay(pt.key)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={active ? 7 : 4.5}
                      fill="var(--surface)"
                      stroke="var(--accent)"
                      strokeWidth={active ? 3 : 2.5}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      <section className="glass-card rounded-3xl p-6">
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
