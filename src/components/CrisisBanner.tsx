import { useEffect, useState } from 'react';
import { ExternalLink, HeartHandshake, Phone, X } from 'lucide-react';
import { COUNTRIES, getHelplinesForCountry } from '../data/helplines';

export function CrisisBanner({
  open,
  onClose,
  countryCode,
  onCountryChange,
  triggeredByNote = false,
}: {
  open: boolean;
  onClose: () => void;
  countryCode: string;
  onCountryChange?: (code: string) => void;
  triggeredByNote?: boolean;
}) {
  const [selectedCountry, setSelectedCountry] = useState(countryCode || 'IN');

  useEffect(() => {
    setSelectedCountry(countryCode || 'IN');
  }, [countryCode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const helplines = getHelplinesForCountry(selectedCountry);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-dialog-title"
    >
      <div className="pb-safe max-h-[88dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-surface p-5 text-ink shadow-xl sm:max-h-[90dvh] sm:rounded-3xl sm:p-8">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-support-bg text-support">
              <HeartHandshake className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="crisis-dialog-title"
                className="font-display text-2xl font-medium text-ink"
              >
                You do not have to carry this alone
              </h2>
              <p className="text-sm text-muted">
                Free, confidential support is available right now.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support resources"
            className="rounded-xl p-2 text-muted hover:bg-soft hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {triggeredByNote && (
          <div className="mt-5 rounded-2xl bg-support-bg px-4 py-3 text-sm text-support">
            We paused today’s coaching session because your note sounded heavy or
            suggested you might want immediate support. Reaching out to someone
            you trust or one of the lines below can help.
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <label
            htmlFor="crisis-country-select"
            className="text-sm font-medium text-ink"
          >
            Region
          </label>
          <select
            id="crisis-country-select"
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value);
              onCountryChange?.(e.target.value);
            }}
            className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <ul className="mt-4 space-y-3">
          {helplines.map((line) => (
            <li
              key={line.id}
              className="rounded-2xl border border-line bg-bg p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-ink">{line.name}</div>
                  <div className="text-xs text-muted">{line.hours}</div>
                </div>
                <a
                  href={line.href}
                  target={line.href.startsWith('http') ? '_blank' : undefined}
                  rel={
                    line.href.startsWith('http')
                      ? 'noopener noreferrer'
                      : undefined
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
                >
                  {line.href.startsWith('tel:') ? (
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  )}
                  {line.contact}
                </a>
              </div>
              <p className="mt-2 text-sm text-muted">{line.note}</p>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-xs text-muted">
          MindMotion is a self-care and movement tool—not a medical service or
          emergency responder. If you are in immediate physical danger, please
          call your local emergency number or visit the nearest hospital.
        </p>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            Return to app
          </button>
        </div>
      </div>
    </div>
  );
}
