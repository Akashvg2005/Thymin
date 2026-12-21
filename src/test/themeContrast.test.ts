import { describe, expect, it } from 'vitest';
import { contrastRatio, THEME_TOKENS } from '../lib/contrast';

describe('WCAG AA contrast compliance across all themes', () => {
  const entries = Object.entries(THEME_TOKENS);

  it.each(entries)('%s theme passes 4.5:1 for all text tokens', (_name, t) => {
    expect(contrastRatio(t.ink, t.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.ink, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.muted, t.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.muted, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.accentText, t.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.accentText, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.support, t.supportBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.danger, t.dangerBg)).toBeGreaterThanOrEqual(4.5);
  });
});
