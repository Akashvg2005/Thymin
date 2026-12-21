import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import {
  buildServerFallbackPlan,
  generatePlanWithGemini,
  type CoachRequestInput,
} from './geminiCoach';

initializeApp();

const geminiApiKey = defineSecret('GEMINI_API_KEY');

/**
 * Generates an adapted MindMotion plan via Gemini.
 * - API key stays strictly server-side in Secret Manager.
 * - Never writes journal or note text into coachLogs.
 * - Sets expiresAt to +90 days for Firestore TTL auto-deletion.
 */
export const generateCoachPlan = onCall(
  {
    region: 'asia-south1',
    secrets: [geminiApiKey],
    timeoutSeconds: 30,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in first.');
    }

    const data = request.data as CoachRequestInput | undefined;
    if (!data?.profile || !data?.today) {
      throw new HttpsError('invalid-argument', 'Missing profile or check-in payload.');
    }

    let result;
    const key = geminiApiKey.value();
    try {
      if (key) {
        result = await generatePlanWithGemini(key, data);
      } else {
        result = { ...buildServerFallbackPlan(data), source: 'rule-engine' as const };
      }
    } catch {
      result = { ...buildServerFallbackPlan(data), source: 'rule-engine' as const };
    }

    // Privacy-first anonymized coach log (NO journal/note text stored)
    const now = new Date();
    const expires = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    try {
      await getFirestore().collection('coachLogs').add({
        uid: request.auth.uid,
        source: result.source,
        level: result.plan.level,
        safetyFlag: result.plan.safetyFlag,
        bodyCount: result.plan.body.length,
        mindCount: result.plan.mind.length,
        moodScore: data.today.mood,
        energyScore: data.today.energy,
        stressScore: data.today.stress,
        createdAt: Timestamp.fromDate(now),
        expiresAt: Timestamp.fromDate(expires),
      });
    } catch {
      // Never block user session on telemetry logging failure
    }

    return result;
  },
);
