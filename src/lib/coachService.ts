import { httpsCallable } from 'firebase/functions';
import type {
  CheckIn,
  CoachPlan,
  GeneratedPlanResult,
  SessionRecord,
  UserProfile,
} from '../types/domain';
import { buildRuleBasedPlan, type PlanOptions } from './coachEngine';
import { getFirebaseServices } from './firebase';
import { assessSafety } from './safety';
import { validateCoachPlan } from './schemas';

interface GenerateCoachPlanResponse {
  plan: CoachPlan;
  source: 'gemini' | 'rule-engine';
  order?: 'body-first' | 'mind-first';
}

/**
 * Generates today's session plan.
 * 1. Runs local deterministic safety pre-check first (instant crisis response, works offline).
 * 2. When Firebase Functions + Gemini are configured and user has opted into coach personalization,
 *    calls the server-side `generateCoachPlan` Cloud Function (API key stays server-side).
 * 3. Strictly validates the returned JSON against the Zod schema and falls back to the local
 *    deterministic rule engine on any error, invalid JSON, or offline state.
 */
export async function generateDailyPlan(
  profile: UserProfile,
  today: CheckIn,
  recentCheckins: CheckIn[],
  recentSessions: SessionRecord[],
  options: PlanOptions = {},
): Promise<GeneratedPlanResult> {
  const allowNotes = Boolean(profile.consent.shareNotesWithCoach);
  const effectiveOptions: PlanOptions = {
    ...options,
    respectNote: true, // Always run local safety/injury check on today's note
  };
  const localPlan = buildRuleBasedPlan(
    profile,
    today,
    recentCheckins,
    effectiveOptions,
  );

  // Crisis safety never depends on a remote AI call
  if (localPlan.plan.safetyFlag === 'crisis') {
    return localPlan;
  }

  // If user opted out of personalization or no Firebase backend configured, stay local
  const services = getFirebaseServices();
  if (!services || !profile.consent.coachPersonalization) {
    return localPlan;
  }

  const safety = assessSafety(today.note, [
    ...recentCheckins.filter((c) => c.date !== today.date),
    today,
  ]);
  if (safety.medicalRequest) {
    return localPlan;
  }

  try {
    const callable = httpsCallable<Record<string, unknown>, GenerateCoachPlanResponse>(
      services.functions,
      'generateCoachPlan',
    );
    const response = await callable({
      profile: {
        activityLevel: profile.activityLevel,
        physicalGoals: profile.physicalGoals,
        mentalGoals: profile.mentalGoals,
        practicePreferences: profile.practicePreferences,
        equipment: profile.equipment,
        sessionMinutes: profile.sessionMinutes,
      },
      today: {
        date: today.date,
        mood: today.mood,
        energy: today.energy,
        stress: today.stress,
        // Privacy by default: note leaves device ONLY if explicitly opted in
        ...(allowNotes && today.note ? { note: today.note } : {}),
      },
      recentCheckins: recentCheckins.slice(-7).map((c) => ({
        date: c.date,
        mood: c.mood,
        energy: c.energy,
        stress: c.stress,
      })),
      recentFeedback: recentSessions.slice(0, 5).map((s) => ({
        level: s.level,
        mode: s.mode,
        rating: s.rating,
        helpedMood: s.helpedMood,
      })),
      overrideLevel: options.overrideLevel,
      overrideMode: options.overrideMode,
    });

    const parsed = validateCoachPlan(response.data?.plan);
    if (!parsed.success) {
      return localPlan;
    }

    // Enforce hard safety floor even if model returned something stronger
    const finalPlan = parsed.data;
    if ((today.energy <= 2 || today.stress >= 4 || today.mood <= 2) && finalPlan.level === 'strong') {
      return localPlan;
    }

    return {
      plan: finalPlan,
      source: response.data.source === 'gemini' ? 'gemini' : 'rule-engine',
      date: today.date,
      generatedAt: new Date().toISOString(),
      order:
        response.data.order ??
        (today.mood <= 2 || today.stress >= 4 ? 'mind-first' : 'body-first'),
      injuryNote: localPlan.injuryNote,
    };
  } catch {
    return localPlan;
  }
}
