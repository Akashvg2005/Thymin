import { EXERCISES, PRACTICES } from '../data/library';
import type {
  CheckIn,
  CoachPlan,
  ExerciseItem,
  GeneratedPlanResult,
  IntensityLevel,
  PlannedBodyStep,
  PlannedMindStep,
  PracticeItem,
  SafetyFlag,
  SessionMode,
  UserProfile,
} from '../types/domain';
import { getLocalDateKey } from './date';
import { assessSafety, hasThreeConsecutiveLowMoods } from './safety';
import { validateCoachPlan } from './schemas';

export interface PlanOptions {
  overrideLevel?: IntensityLevel;
  overrideMode?: SessionMode;
  respectNote?: boolean;
}

const LEVEL_RANK: Record<IntensityLevel, number> = {
  gentle: 1,
  moderate: 2,
  strong: 3,
};

function chooseLevel(
  today: CheckIn,
  profile: UserProfile,
  hasInjury: boolean,
  overrideLevel?: IntensityLevel,
): IntensityLevel {
  if (hasInjury) return 'gentle';
  if (overrideLevel) {
    // Safety guard: never allow high intensity when mood is very low
    if (today.mood <= 2 && overrideLevel === 'strong') return 'moderate';
    return overrideLevel;
  }
  if (today.energy <= 2 || today.stress >= 4) return 'gentle';
  if (today.mood <= 2) return 'gentle';
  if (today.energy >= 4 && today.stress <= 2 && today.mood >= 4) {
    return profile.activityLevel === 'starting' ? 'moderate' : 'strong';
  }
  return 'moderate';
}

function scoreExercise(ex: ExerciseItem, profile: UserProfile, targetLevel: IntensityLevel): number {
  let score = 0;
  if (ex.intensity === targetLevel) score += 4;
  else if (LEVEL_RANK[ex.intensity] < LEVEL_RANK[targetLevel]) score += 2;
  for (const goal of profile.physicalGoals) {
    if (ex.focusTags.includes(goal)) score += 2;
  }
  return score;
}

function scorePractice(pr: PracticeItem, profile: UserProfile, today: CheckIn): number {
  let score = 0;
  if (profile.practicePreferences.includes(pr.category)) score += 3;
  for (const goal of profile.mentalGoals) {
    if (pr.focusTags.includes(goal)) score += 2;
  }
  if (today.stress >= 4 && pr.category === 'Breathing') score += 3;
  if (today.mood <= 2 && (pr.category === 'Mindfulness' || pr.category === 'Breathing')) score += 2;
  return score;
}

function pickBodyExercises(
  profile: UserProfile,
  level: IntensityLevel,
  injuredAreas: ExerciseItem['bodyAreas'][number][],
): ExerciseItem[] {
  const userEquipment = new Set(profile.equipment.length ? profile.equipment : ['None']);
  userEquipment.add('None');

  const safePool = EXERCISES.filter((ex) => {
    const canEquip = ex.equipment.some((eq) => userEquipment.has(eq));
    const hitsInjury = ex.bodyAreas.some((area) => injuredAreas.includes(area));
    const withinLevel = LEVEL_RANK[ex.intensity] <= LEVEL_RANK[level];
    return canEquip && !hitsInjury && withinLevel;
  });

  const fallbackPool =
    safePool.length > 0
      ? safePool
      : EXERCISES.filter(
          (ex) =>
            ex.intensity === 'gentle' &&
            ex.equipment.includes('None') &&
            !ex.bodyAreas.some((area) => injuredAreas.includes(area)),
        );

  return [...fallbackPool].sort(
    (a, b) => scoreExercise(b, profile, level) - scoreExercise(a, profile, level),
  );
}

function pickMindPractices(profile: UserProfile, today: CheckIn): PracticeItem[] {
  return [...PRACTICES].sort(
    (a, b) => scorePractice(b, profile, today) - scorePractice(a, profile, today),
  );
}

/**
 * Deterministic rule engine producing the exact CoachPlan JSON shape.
 * Guarantees safe, curated-library-only output within ~2 minutes of sessionMinutes.
 */
export function buildRuleBasedPlan(
  profile: UserProfile,
  today: CheckIn,
  recentCheckins: CheckIn[],
  options: PlanOptions = {},
): GeneratedPlanResult {
  const combinedHistory = [
    ...recentCheckins.filter((c) => c.date !== today.date),
    today,
  ];
  const noteToInspect = options.respectNote !== false ? today.note : undefined;
  const safety = assessSafety(noteToInspect, combinedHistory);

  const dateKey = today.date || getLocalDateKey();
  const generatedAt = new Date().toISOString();

  // Immediate crisis pause
  if (safety.crisis) {
    const gentlePractice = PRACTICES.find((p) => p.id === 'physiological-sigh') ?? PRACTICES[0];
    const crisisPlan: CoachPlan = {
      level: 'gentle',
      body: [],
      mind: [{ practiceId: gentlePractice.id, seconds: 120 }],
      explanation:
        'Coaching is paused so you can reach out to people and crisis support right away.',
      safetyFlag: 'crisis',
    };
    return {
      plan: crisisPlan,
      source: 'rule-engine',
      date: dateKey,
      generatedAt,
      order: 'mind-first',
    };
  }

  const targetSeconds = Math.max(5, Math.min(45, profile.sessionMinutes || 15)) * 60;
  const level = chooseLevel(today, profile, safety.hasInjury, options.overrideLevel);
  const mindFirst = today.mood <= 2 || today.stress >= 4 || today.energy <= 2;

  let mode: SessionMode = options.overrideMode ?? 'both';
  if (!options.overrideMode && (safety.medicalRequest || safety.injuredAreas.length >= 3)) {
    mode = 'mind';
  }

  // Allocation between body and mind (stays within 2 min of targetSeconds)
  let bodyBudget = 0;
  let mindBudget = 0;
  if (mode === 'body') {
    bodyBudget = targetSeconds;
  } else if (mode === 'mind') {
    mindBudget = targetSeconds;
  } else if (today.energy <= 2 || today.stress >= 4 || today.mood <= 2) {
    // Mind practice favored
    mindBudget = Math.round(targetSeconds * 0.6);
    bodyBudget = targetSeconds - mindBudget;
  } else if (level === 'strong') {
    bodyBudget = Math.round(targetSeconds * 0.68);
    mindBudget = targetSeconds - bodyBudget;
  } else {
    bodyBudget = Math.round(targetSeconds * 0.55);
    mindBudget = targetSeconds - bodyBudget;
  }

  const bodyCandidates = pickBodyExercises(profile, level, safety.injuredAreas);
  const mindCandidates = pickMindPractices(profile, today);

  const bodySteps: PlannedBodyStep[] = [];
  let remainingBody = bodyBudget;
  let bi = 0;
  while (remainingBody >= 45 && bodyCandidates.length > 0 && bodySteps.length < 6) {
    const ex = bodyCandidates[bi % bodyCandidates.length];
    if (bodySteps.some((s) => s.exerciseId === ex.id) && bodyCandidates.length > bodySteps.length) {
      bi++;
      continue;
    }
    const alloc = Math.min(ex.defaultSeconds, remainingBody);
    const rounded = Math.max(30, Math.round(alloc / 15) * 15);
    bodySteps.push({ exerciseId: ex.id, seconds: rounded });
    remainingBody -= rounded;
    bi++;
  }

  const mindSteps: PlannedMindStep[] = [];
  let remainingMind = mindBudget;
  let mi = 0;
  while (remainingMind >= 60 && mindCandidates.length > 0 && mindSteps.length < 4) {
    const pr = mindCandidates[mi % mindCandidates.length];
    if (mindSteps.some((s) => s.practiceId === pr.id) && mindCandidates.length > mindSteps.length) {
      mi++;
      continue;
    }
    const alloc = Math.min(pr.defaultSeconds, remainingMind);
    const rounded = Math.max(60, Math.round(alloc / 30) * 30);
    mindSteps.push({ practiceId: pr.id, seconds: rounded });
    remainingMind -= rounded;
    mi++;
  }

  // Ensure non-empty plan
  if (bodySteps.length === 0 && mindSteps.length === 0) {
    mindSteps.push({ practiceId: mindCandidates[0].id, seconds: Math.min(targetSeconds, 180) });
  }

  let explanation: string;
  let injuryNote: string | undefined;

  if (safety.medicalRequest) {
    explanation =
      'MindMotion cannot offer medical or medication advice, so today focuses on calm breathing while you check with a clinician.';
  } else if (safety.hasInjury) {
    const areaText =
      safety.injuredAreas.length > 0
        ? ` affecting your ${safety.injuredAreas.join(' and ')}`
        : '';
    explanation = `You mentioned pain or injury, so I removed movements${areaText} and kept today gentle—consider checking with a healthcare professional if discomfort persists.`;
    injuryNote =
      'Affected movements were filtered out. Please consult a qualified doctor or physiotherapist for persistent pain.';
  } else if (today.mood <= 2) {
    explanation =
      'Because your mood feels low today, we are starting with a calming mind practice first and keeping movement gentle.';
  } else if (today.stress >= 4) {
    explanation =
      'Stress is running high today, so this gentle plan gives extra room to slow your breathing before light mobility.';
  } else if (today.energy <= 2) {
    explanation =
      'Your energy is low right now, so today stays gentle and restorative with more time for quiet recovery.';
  } else if (level === 'strong') {
    explanation =
      'Your energy feels high and stress is low, so today pairs stronger movement with a short mind reset to finish steady.';
  } else {
    explanation =
      'Today balances steady movement and mindful calm to match your moderate energy and support your goals.';
  }

  const safetyFlag: SafetyFlag =
    safety.consecutiveLowMood || hasThreeConsecutiveLowMoods(combinedHistory)
      ? 'support'
      : null;

  const candidatePlan: CoachPlan = {
    level,
    body: bodySteps,
    mind: mindSteps,
    explanation,
    safetyFlag,
  };

  const validated = validateCoachPlan(candidatePlan);
  const finalPlan = validated.success
    ? validated.data
    : {
        level: 'gentle' as const,
        body: [],
        mind: [{ practiceId: 'coherent-breathing-446', seconds: 180 }],
        explanation: 'A quiet breathing reset is ready for you today.',
        safetyFlag,
      };

  return {
    plan: finalPlan,
    source: 'rule-engine',
    date: dateKey,
    generatedAt,
    order: mindFirst ? 'mind-first' : 'body-first',
    injuryNote,
  };
}
