import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  EXERCISE_CATALOG,
  PRACTICE_CATALOG,
  VALID_EXERCISE_IDS,
  VALID_PRACTICE_IDS,
  hasInjuryMention,
  isCrisisText,
} from './safety';

const planZodSchema = z.object({
  level: z.enum(['gentle', 'moderate', 'strong']),
  body: z
    .array(
      z.object({
        exerciseId: z.string().refine((id) => VALID_EXERCISE_IDS.has(id)),
        seconds: z.number().int().min(20).max(600),
      }),
    )
    .max(8),
  mind: z
    .array(
      z.object({
        practiceId: z.string().refine((id) => VALID_PRACTICE_IDS.has(id)),
        seconds: z.number().int().min(30).max(900),
      }),
    )
    .max(6),
  explanation: z.string().trim().min(8).max(260),
  safetyFlag: z.enum(['support', 'crisis']).nullable(),
});

export type ValidatedCoachPlan = z.infer<typeof planZodSchema>;

export interface CoachRequestInput {
  profile: {
    activityLevel: string;
    physicalGoals: string[];
    mentalGoals: string[];
    practicePreferences: string[];
    equipment: string[];
    sessionMinutes: number;
  };
  today: {
    date: string;
    mood: number;
    energy: number;
    stress: number;
    note?: string;
  };
  recentCheckins: { date: string; mood: number; energy: number; stress: number }[];
  recentFeedback: { level: string; mode: string; rating?: number; helpedMood?: string }[];
  overrideLevel?: 'gentle' | 'moderate' | 'strong';
  overrideMode?: 'body' | 'mind' | 'both';
}

export function buildServerFallbackPlan(input: CoachRequestInput): {
  plan: ValidatedCoachPlan;
  order: 'body-first' | 'mind-first';
} {
  const { today, profile, recentCheckins } = input;
  const lastThree = [...recentCheckins.slice(-2), today];
  const lowMoodStreak = lastThree.length >= 3 && lastThree.every((c) => c.mood <= 2);

  if (isCrisisText(today.note)) {
    return {
      order: 'mind-first',
      plan: {
        level: 'gentle',
        body: [],
        mind: [{ practiceId: 'physiological-sigh', seconds: 120 }],
        explanation:
          'Coaching is paused so you can reach out to people and crisis support right away.',
        safetyFlag: 'crisis',
      },
    };
  }

  const gentle =
    today.energy <= 2 ||
    today.stress >= 4 ||
    today.mood <= 2 ||
    hasInjuryMention(today.note);
  const level = gentle
    ? 'gentle'
    : input.overrideLevel ??
      (today.energy >= 4 && today.stress <= 2 && today.mood >= 4
        ? 'strong'
        : 'moderate');

  const targetSec = Math.max(5, Math.min(45, profile.sessionMinutes || 15)) * 60;
  const mindSec = Math.round(targetSec * (gentle ? 0.6 : 0.4));
  const bodySec = Math.max(0, targetSec - mindSec);

  const safeExercises = EXERCISE_CATALOG.filter((e) =>
    level === 'gentle'
      ? e.intensity === 'gentle'
      : level === 'moderate'
        ? e.intensity !== 'strong'
        : true,
  );

  const body =
    input.overrideMode === 'mind'
      ? []
      : safeExercises.slice(0, 3).map((e) => ({
          exerciseId: e.id,
          seconds: Math.max(45, Math.round(bodySec / 3)),
        }));

  const mind =
    input.overrideMode === 'body'
      ? []
      : [{ practiceId: PRACTICE_CATALOG[0].id, seconds: Math.max(120, mindSec) }];

  return {
    order: gentle ? 'mind-first' : 'body-first',
    plan: {
      level,
      body,
      mind,
      explanation: gentle
        ? 'Today keeps movement gentle and prioritizes calm breathing to match how you feel.'
        : 'Today balances steady movement with mindful recovery tailored to your energy.',
      safetyFlag: lowMoodStreak ? 'support' : null,
    },
  };
}

const SYSTEM_INSTRUCTION = `You are the MindMotion AI Coach. MindMotion builds physical and mental strength equally.
Strict safety & honesty rules:
1. Return ONLY valid JSON matching the requested schema.
2. Only use exerciseId values from the provided EXERCISE_CATALOG and practiceId values from PRACTICE_CATALOG.
3. If energy <= 2 or stress >= 4, level MUST be "gentle" and mind practice must be favored.
4. If mood <= 2, keep intensity gentle/moderate (never "strong") and prioritize calming mind practice.
5. Keep total duration (body + mind seconds) within 2 minutes (120s) of profile.sessionMinutes * 60.
6. If the note mentions injury or pain, remove movements targeting that area, set level "gentle", and mention checking with a healthcare professional in explanation.
7. Never diagnose, treat, prescribe medication, or give nutrition/meal prescriptions.
8. explanation must be ONE calm, plain sentence explaining why today's plan fits.
9. Set safetyFlag to "crisis" if any self-harm/crisis language appears, "support" if the last 3 check-ins all have mood <= 2, otherwise null.`;

/**
 * Calls Gemini via the official current @google/genai SDK with structured JSON output.
 * Defaults to `gemini-3.5-flash-lite` (recommended for structured JSON generation).
 * Never passes deprecated sampling parameters (temperature, top_p, top_k).
 */
export async function generatePlanWithGemini(
  apiKey: string,
  input: CoachRequestInput,
): Promise<{
  plan: ValidatedCoachPlan;
  source: 'gemini' | 'rule-engine';
  order: 'body-first' | 'mind-first';
}> {
  if (isCrisisText(input.today.note)) {
    return { ...buildServerFallbackPlan(input), source: 'rule-engine' };
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  const jsonSchema: Record<string, unknown> = {
    type: 'object',
    additionalProperties: false,
    required: ['level', 'body', 'mind', 'explanation', 'safetyFlag'],
    propertyOrdering: ['level', 'body', 'mind', 'explanation', 'safetyFlag'],
    properties: {
      level: { type: 'string', enum: ['gentle', 'moderate', 'strong'] },
      body: {
        type: 'array',
        maxItems: 8,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['exerciseId', 'seconds'],
          properties: {
            exerciseId: {
              type: 'string',
              enum: Array.from(VALID_EXERCISE_IDS),
            },
            seconds: { type: 'integer', minimum: 20, maximum: 600 },
          },
        },
      },
      mind: {
        type: 'array',
        maxItems: 6,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['practiceId', 'seconds'],
          properties: {
            practiceId: {
              type: 'string',
              enum: Array.from(VALID_PRACTICE_IDS),
            },
            seconds: { type: 'integer', minimum: 30, maximum: 900 },
          },
        },
      },
      explanation: {
        type: 'string',
        description: 'One plain sentence on why this plan fits today.',
      },
      safetyFlag: {
        type: ['string', 'null'],
        enum: ['support', 'crisis', null],
      },
    },
  };

  const prompt = JSON.stringify({
    request: input,
    EXERCISE_CATALOG,
    PRACTICE_CATALOG,
  });

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseJsonSchema: jsonSchema,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    return { ...buildServerFallbackPlan(input), source: 'rule-engine' };
  }

  const parsedJson = JSON.parse(rawText) as unknown;
  const validated = planZodSchema.safeParse(parsedJson);
  if (!validated.success) {
    return { ...buildServerFallbackPlan(input), source: 'rule-engine' };
  }

  // Hard server-side safety floor
  const plan = validated.data;
  if (
    (input.today.energy <= 2 || input.today.stress >= 4 || input.today.mood <= 2) &&
    plan.level === 'strong'
  ) {
    return { ...buildServerFallbackPlan(input), source: 'rule-engine' };
  }

  const order =
    input.today.mood <= 2 || input.today.stress >= 4 || input.today.energy <= 2
      ? 'mind-first'
      : 'body-first';

  return { plan, source: 'gemini', order };
}
