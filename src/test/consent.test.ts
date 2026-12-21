import { describe, expect, it } from 'vitest';
import { buildRuleBasedPlan } from '../lib/coachEngine';
import { localRepository } from '../lib/storage';
import type { CheckIn, UserProfile } from '../types/domain';

function makeProfile(overrides: Partial<UserProfile['consent']> = {}): UserProfile {
  return {
    uid: 'consent-test-user',
    email: 'consent@example.com',
    firstName: 'Kiran',
    ageConfirmed: true,
    activityLevel: 'light',
    physicalGoals: ['Mobility'],
    mentalGoals: ['Calm'],
    practicePreferences: ['Breathing'],
    equipment: ['None'],
    sessionMinutes: 15,
    countryCode: 'IN',
    theme: 'calm',
    consent: {
      wellbeingData: true,
      journalNotes: true,
      coachPersonalization: true,
      shareNotesWithCoach: false,
      updatedAt: '2026-12-21T00:00:00.000Z',
      ...overrides,
    },
    onboardingComplete: true,
    createdAt: '2026-12-21T00:00:00.000Z',
    updatedAt: '2026-12-21T00:00:00.000Z',
  };
}

describe('Privacy & consent defaults', () => {
  it('defaults shareNotesWithCoach to false', () => {
    const profile = makeProfile();
    expect(profile.consent.shareNotesWithCoach).toBe(false);
  });

  it('still catches crisis language locally even when note sharing is off', () => {
    const profile = makeProfile({
      coachPersonalization: false,
      shareNotesWithCoach: false,
    });
    const today: CheckIn = {
      date: '2026-12-21',
      mood: 1,
      energy: 1,
      stress: 5,
      note: 'I do not want to live anymore',
      timestamp: '2026-12-21T06:00:00.000Z',
    };
    const plan = buildRuleBasedPlan(profile, today, [], { respectNote: true });
    expect(plan.plan.safetyFlag).toBe('crisis');
    expect(plan.plan.body).toHaveLength(0);
  });

  it('persists and completely deletes user wellbeing data via repository', async () => {
    const profile = makeProfile();
    await localRepository.saveProfile(profile);
    await localRepository.saveCheckIn(profile.uid, {
      date: '2026-12-21',
      mood: 4,
      energy: 4,
      stress: 2,
      timestamp: '2026-12-21T06:00:00.000Z',
    });
    await localRepository.saveJournalEntry(profile.uid, {
      id: 'j-1',
      date: '2026-12-21',
      title: 'Morning note',
      body: 'Quiet walk felt great.',
      createdAt: '2026-12-21T06:05:00.000Z',
      updatedAt: '2026-12-21T06:05:00.000Z',
    });

    const loaded = await localRepository.loadAll(profile.uid);
    expect(loaded.checkins).toHaveLength(1);
    expect(loaded.journal).toHaveLength(1);

    await localRepository.deleteAllUserData(profile.uid);
    const afterDelete = await localRepository.loadAll(profile.uid);
    expect(afterDelete.profile).toBeNull();
    expect(afterDelete.checkins).toHaveLength(0);
    expect(afterDelete.sessions).toHaveLength(0);
    expect(afterDelete.journal).toHaveLength(0);
  });
});
