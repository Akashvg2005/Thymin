import { Check, Layers, Sparkles } from 'lucide-react';
import type { UiStyle } from '../types/domain';

interface UiOption {
  id: UiStyle;
  label: string;
  description: string;
  icon: typeof Sparkles;
}

const UI_OPTIONS: UiOption[] = [
  {
    id: 'liquid',
    label: 'Liquid Glass',
    description: 'Frosted depth, ambient light & wave gauges',
    icon: Sparkles,
  },
  {
    id: 'classic',
    label: 'Classic',
    description: 'Clean flat paper surfaces, lightest motion',
    icon: Layers,
  },
];

export function UiStyleSwitcher({
  value,
  onChange,
}: {
  value: UiStyle;
  onChange: (style: UiStyle) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Interface style"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {UI_OPTIONS.map((option) => {
        const Icon = option.icon;
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={`tap-press flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
              selected
                ? 'border-accent bg-soft text-ink shadow-sm'
                : 'border-line bg-surface text-ink hover:border-accent/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  selected
                    ? 'bg-accent text-on-accent'
                    : 'bg-bg text-accent-text'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="text-sm font-semibold text-ink">
                  {option.label}
                </div>
                <div className="text-xs text-muted">{option.description}</div>
              </div>
            </div>
            {selected && (
              <Check
                className="h-4 w-4 shrink-0 text-accent-text"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
