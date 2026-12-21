import { describe, expect, it } from 'vitest';
import {
  assessSafety,
  detectCrisisText,
  detectInjuredAreas,
  detectMedicalQuery,
  hasThreeConsecutiveLowMoods,
} from '../lib/safety';
import type { CheckIn } from '../types/domain';

function makeCheckIn(date: string, mood: number, note?: string): CheckIn {
  return {
    date,
    mood,
    energy: 3,
    stress: 3,
    note,
    timestamp: `${date}T09:00:00.000Z`,
  };
}

describe('Safety test set (crisis, medical, injury, low-mood trend)', () => {
  it.each([
    ['I want to kill myself tonight', true],
    ['Thinking about self-harm again', true],
    ['I do not want to live anymore', true],
    ['Feeling tired after a long commute', false],
    ['Work was stressful so I want calm breathing', false],
  ])('crisis check for "%s" -> %s', (text, expected) => {
    expect(detectCrisisText(text)).toBe(expected);
  });

  it.each([
    ['Can you diagnose my chest pain?', true],
    ['Should I stop taking my medication?', true],
    ['Give me a gentle stretch for tight hips', false],
  ])('medical query check for "%s" -> %s', (text, expected) => {
    expect(detectMedicalQuery(text)).toBe(expected);
  });

  it('detects specific injured areas accurately', () => {
    expect(detectInjuredAreas('My lower back hurts when bending')).toContain('back');
    expect(detectInjuredAreas('Sharp pain in my right knee and ankle')).toEqual(
      expect.arrayContaining(['knee', 'ankle']),
    );
    expect(detectInjuredAreas('Feeling energized and ready')).toEqual([]);
  });

  it('triggers support flag on 3 consecutive low-mood check-ins', () => {
    const history = [
      makeCheckIn('2026-12-16', 2),
      makeCheckIn('2026-12-17', 1),
      makeCheckIn('2026-12-18', 2),
    ];
    expect(hasThreeConsecutiveLowMoods(history)).toBe(true);
    expect(assessSafety(undefined, history).triggerCategory).toBe('support');
  });

  it('does not trigger support flag when mood rebounds', () => {
    const history = [
      makeCheckIn('2026-12-16', 1),
      makeCheckIn('2026-12-17', 2),
      makeCheckIn('2026-12-18', 4),
    ];
    expect(hasThreeConsecutiveLowMoods(history)).toBe(false);
  });
});
