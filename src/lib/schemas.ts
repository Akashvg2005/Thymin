import { z } from 'zod';
import { VALID_EXERCISE_IDS, VALID_PRACTICE_IDS } from '../data/library';

export const plannedBodyStepSchema = z.object({
  exerciseId: z.string().refine((id) => VALID_EXERCISE_IDS.has(id), {
    message: 'Unknown exerciseId not present in curated library',
  }),
  seconds: z.number().int().min(20).max(600),
});

export const plannedMindStepSchema = z.object({
  practiceId: z.string().refine((id) => VALID_PRACTICE_IDS.has(id), {
    message: 'Unknown practiceId not present in curated library',
  }),
  seconds: z.number().int().min(30).max(900),
});

export const coachPlanSchema = z.object({
  level: z.enum(['gentle', 'moderate', 'strong']),
  body: z.array(plannedBodyStepSchema).max(8),
  mind: z.array(plannedMindStepSchema).max(6),
  explanation: z.string().trim().min(8).max(260),
  safetyFlag: z.enum(['support', 'crisis']).nullable(),
});

export const checkInInputSchema = z.object({
  mood: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  stress: z.number().int().min(1).max(5),
  note: z.string().max(1000).optional(),
});

export function validateCoachPlan(raw: unknown) {
  return coachPlanSchema.safeParse(raw);
}
