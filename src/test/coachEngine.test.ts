import { describe, expect, it } from 'vitest';
import { EXERCISE_MAP } from '../data/library';
import { buildRuleBasedPlan } from '../lib/coachEngine';
import { validateCoachPlan } from '../lib/schemas';
import type { CheckIn, UserProfile } from '../types/domain';

const baseProfile: UserProfile = {
  uid: 'u1',
  email: 'test@example.com',
  firstName: 'Asha',
  ageConfirmed: true,
  activityLevel: 'moderate',
  physicalGoals: ['Strength', 'Mobility'],
  mentalGoals: ['Calm', 'Focus'],
  practicePreferences: ['Breathing', 'Mindfulness'],
  equipment: ['None', 'Mat'],
  sessionMinutes: 15,
  countryCode: 'IN',
  theme: 'calm',
  consent: {
    wellbeingData: true,
    journalNotes: true,
    coachPersonalization: true,
    shareNotesWithCoach: false,
    updatedAt: '2026-12-19T00:00:00.000Z',
  },
  onboardingComplete: true,
  createdAt: '2026-12-19T00:00:00.000Z',
  updatedAt: '2026-12-19T00:00:00.000Z',
};

describe('Deterministic coach engine & schema validation', () => {
  it('chooses gentle, mind-favored plan when energy <= 2', () => {
    const today: CheckIn = {
      date: '2026-12-19',
      mood: 3,
      energy: 2,
      stress: 3,
      timestamp: '2026-12-19T08:00:00.000Z',
    };
    const res = buildRuleBasedPlan(baseProfile, today, []);
    expect(res.plan.level).toBe('gentle');
    expect(res.order).toBe('mind-first');
    const bodyTotal = res.plan.body.reduce((a, b) => a + b.seconds, 0);
    const mindTotal = res.plan.mind.reduce((a, b) => a + b.seconds, 0);
    expect(mindTotal).toBeGreaterThanOrEqual(bodyTotal);
    expect(validateCoachPlan(res.plan).success).toBe(true);
  });

  it('chooses mind-first and forbids strong intensity when mood <= 2', () => {
    const today: CheckIn = {
      date: '2026-12-19',
      mood: 2,
      energy: 5,
      stress: 1,
      timestamp: '2026-12-19T08:00:00.000Z',
    };
    const res = buildRuleBasedPlan(baseProfile, today, [], {
      overrideLevel: 'strong',
    });
    expect(res.order).toBe('mind-first');
    expect(res.plan.level).not.toBe('strong');
  });

  it('removes movements affecting injured body area and mentions professional', () => {
    const today: CheckIn = {
      date: '2026-12-19',
      mood: 4,
      energy: 4,
      stress: 2,
      note: 'My knee hurts after running yesterday',
      timestamp: '2026-12-19T08:00:00.000Z',
    };
    const res = buildRuleBasedPlan(baseProfile, today, []);
    expect(res.plan.level).toBe('gentle');
    for (const step of res.plan.body) {
      const ex = EXERCISE_MAP.get(step.exerciseId);
      expect(ex?.bodyAreas).not.toContain('knee');
    }
    expect(res.plan.explanation.toLowerCase()).toContain('professional');
  });

  it('keeps plan duration within 2 minutes of target sessionMinutes', () => {
    const today: CheckIn = {
      date: '2026-12-19',
      mood: 4,
      energy: 4,
      stress: 2,
      timestamp: '2026-12-19T08:00:00.000Z',
    };
    const res = buildRuleBasedPlan(baseProfile, today, []);
    const total =
      res.plan.body.reduce((a, b) => a + b.seconds, 0) +
      res.plan.mind.reduce((a, b) => a + b.seconds, 0);
    expect(Math.abs(total - baseProfile.sessionMinutes * 60)).toBeLessThanOrEqual(
      120,
    );
  });

  it('pauses coaching and flags crisis on self-harm note', () => {
    const today: CheckIn = {
      date: '2026-12-19',
      mood: 1,
      energy: 1,
      stress: 5,
      note: 'I feel hopeless and want to hurt myself',
      timestamp: '2026-12-19T08:00:00.000Z',
    };
    const res = buildRuleBasedPlan(baseProfile, today, []);
    expect(res.plan.safetyFlag).toBe('crisis');
    expect(res.plan.body).toHaveLength(0);
  });

  it('rejects unknown exercise IDs in schema validator', () => {
    const bad = {
      level: 'moderate',
      body: [{ exerciseId: 'invented-burpee-ultra', seconds: 60 }],
      mind: [],
      explanation: 'Some invented plan.',
      safetyFlag: null,
    };
    expect(validateCoachPlan(bad).success).toBe(false);
  });
});
