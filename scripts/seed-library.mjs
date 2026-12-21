/**
 * Seeds the curated read-only exercise and practice catalogs into Cloud Firestore
 * at top-level `exercises/{id}` and `practices/{id}`.
 *
 * Usage:
 *   - Emulator: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/seed-library.mjs
 *   - Production: GOOGLE_APPLICATION_CREDENTIALS=path/to/key.json node scripts/seed-library.mjs
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { initializeApp, applicationDefault } = require('../functions/node_modules/firebase-admin/app');
const { getFirestore } = require('../functions/node_modules/firebase-admin/firestore');
const {
  EXERCISE_CATALOG,
  PRACTICE_CATALOG,
} = require('../functions/lib/safety.js');

const firebaserc = JSON.parse(
  readFileSync(resolve(process.cwd(), '.firebaserc'), 'utf8'),
);
const projectId =
  process.env.GCLOUD_PROJECT ||
  process.env.FIREBASE_PROJECT_ID ||
  firebaserc?.projects?.default;

if (!projectId) {
  console.error('Could not determine Firebase projectId.');
  process.exit(1);
}

initializeApp(
  process.env.FIRESTORE_EMULATOR_HOST
    ? { projectId }
    : { projectId, credential: applicationDefault() },
);

const db = getFirestore();

async function seed() {
  const batch = db.batch();

  for (const ex of EXERCISE_CATALOG) {
    batch.set(db.collection('exercises').doc(ex.id), {
      ...ex,
      type: 'body',
      updatedAt: new Date().toISOString(),
    });
  }

  for (const pr of PRACTICE_CATALOG) {
    batch.set(db.collection('practices').doc(pr.id), {
      ...pr,
      type: 'mind',
      updatedAt: new Date().toISOString(),
    });
  }

  await batch.commit();
  console.log(
    `Seeded ${EXERCISE_CATALOG.length} exercises and ${PRACTICE_CATALOG.length} practices to ${projectId}.`,
  );
}

seed().catch((err) => {
  console.error('Failed to seed library:', err);
  process.exit(1);
});
