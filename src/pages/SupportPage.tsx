import { ExternalLink, HeartHandshake, Phone, ShieldCheck } from 'lucide-react';
import { getHelplinesForCountry } from '../data/helplines';
import { useData } from '../contexts/DataContext';

export function SupportPage() {
  const { profile } = useData();
  const helplines = getHelplinesForCountry(profile?.countryCode ?? 'IN');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Safety, privacy &amp; support
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Transparent boundaries, verified helplines, and how MindMotion protects
          your wellbeing data.
        </p>
      </div>

      <section className="rounded-3xl border border-line bg-surface p-6">
        <div className="flex items-center gap-2.5">
          <HeartHandshake className="h-5 w-5 text-support" aria-hidden="true" />
          <h2 className="font-display text-2xl font-medium text-ink">
            Crisis &amp; listening resources
          </h2>
        </div>
        <ul className="mt-4 space-y-3">
          {helplines.map((line) => (
            <li
              key={line.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg p-4"
            >
              <div>
                <div className="font-semibold text-ink">{line.name}</div>
                <div className="text-xs text-muted">
                  {line.hours} · {line.note}
                </div>
              </div>
              <a
                href={line.href}
                target={line.href.startsWith('http') ? '_blank' : undefined}
                rel={
                  line.href.startsWith('http') ? 'noopener noreferrer' : undefined
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-on-accent"
              >
                {line.href.startsWith('tel:') ? (
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {line.contact}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-3xl border border-line bg-surface p-6 text-sm text-muted">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
          <h2 className="font-display text-xl font-medium text-ink">
            Honest AI &amp; privacy summary
          </h2>
        </div>
        <p>
          <strong className="text-ink">Not medical care:</strong> MindMotion
          never diagnoses, treats, prescribes medication, or issues meal plans.
          All movement comes strictly from a curated library with safety caps.
        </p>
        <p>
          <strong className="text-ink">Data minimization:</strong> Mood, energy,
          and stress are collected only with consent. Optional notes never reach
          the Gemini AI coach unless you explicitly turn on “Let the coach read
          my notes”. Coach evaluation logs never contain journal text and auto-expire
          after 90 days.
        </p>
        <p>
          <strong className="text-ink">Camera privacy:</strong> Live Form Coach
          processes camera frames strictly on your device using MediaPipe Pose
          Landmarker. Video is never recorded, uploaded, or sent to any AI model.
        </p>
        <p>
          <strong className="text-ink">Your rights (DPDP Act 2023 &amp; GDPR):</strong>{' '}
          You can withdraw consent, export your complete data as JSON, or delete
          your account from Settings anytime. Server-side deletion completes within
          30 days.
        </p>
      </section>
    </div>
  );
}
