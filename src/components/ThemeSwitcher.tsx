import type { ThemeId } from '../types/domain';
import { Check } from 'lucide-react';

interface ThemeOption {
  id: ThemeId;
  label: string;
  description: string;
  swatches: [string, string, string];
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'calm',
    label: 'Calm',
    description: 'Warm paper & sage',
    swatches: ['#f3efe7', '#fbf9f4', '#4f7a66'],
  },
  {
    id: 'night',
    label: 'Night',
    description: 'Quiet pine & mist',
    swatches: ['#141d18', '#1c2822', '#86b89f'],
  },
  {
    id: 'ember',
    label: 'Ember',
    description: 'Warm dusk & clay',
    swatches: ['#2b1d17', '#382620', '#f0875a'],
  },
];

export function ThemeSwitcher({
  value,
  onChange,
  compact = false,
}: {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
  compact?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={
        compact
          ? 'flex flex-wrap gap-2'
          : 'grid grid-cols-1 gap-3 sm:grid-cols-3'
      }
    >
      {THEME_OPTIONS.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={`group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
              selected
                ? 'border-accent bg-soft text-ink shadow-sm'
                : 'border-line bg-surface text-ink hover:border-accent/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className="flex items-center -space-x-1.5"
                aria-hidden="true"
              >
                {option.swatches.map((color, i) => (
                  <span
                    key={color + i}
                    className="h-5 w-5 rounded-full border border-black/15"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <div>
                <div className="text-sm font-semibold text-ink">
                  {option.label}
                </div>
                {!compact && (
                  <div className="text-xs text-muted">{option.description}</div>
                )}
              </div>
            </div>
            {selected && (
              <Check className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}
