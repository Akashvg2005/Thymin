/**
 * Seeds the curated read-only system library (exercises, practices, reflection
 * prompts, and crisis helplines) into Firebase Realtime Database under `/library`.
 *
 * Usage:
 *   - Emulator: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node scripts/seed-library.mjs
 *   - CLI (no service account needed):
 *       node scripts/seed-library.mjs --dump > library-seed.json
 *       firebase database:set /library library-seed.json --project mindmotion-akash-2026
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const {
  EXERCISE_CATALOG,
  PRACTICE_CATALOG,
} = require('../functions/lib/safety.js');

const libraryPayload = {
  updatedAt: new Date().toISOString(),
  exercises: Object.fromEntries(
    EXERCISE_CATALOG.map((ex) => [ex.id, { ...ex, type: 'body' }]),
  ),
  practices: Object.fromEntries(
    PRACTICE_CATALOG.map((pr) => [pr.id, { ...pr, type: 'mind' }]),
  ),
};

const dumpIdx = process.argv.indexOf('--dump-file');
if (dumpIdx >= 0 && process.argv[dumpIdx + 1]) {
  writeFileSync(
    process.argv[dumpIdx + 1],
    JSON.stringify(libraryPayload, null, 2),
    'utf8',
  );
  process.exit(0);
}

if (process.argv.includes('--dump')) {
  console.log(JSON.stringify(libraryPayload, null, 2));
  process.exit(0);
}

const { initializeApp, applicationDefault } = require('../functions/node_modules/firebase-admin/app');
const { getDatabase } = require('../functions/node_modules/firebase-admin/database');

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

const databaseURL =
  process.env.FIREBASE_DATABASE_URL ||
  `https://${projectId}-default-rtdb.firebaseio.com`;

initializeApp(
  process.env.FIREBASE_DATABASE_EMULATOR_HOST
    ? { projectId, databaseURL }
    : { projectId, databaseURL, credential: applicationDefault() },
);

async function seed() {
  await getDatabase().ref('library').set(libraryPayload);
  console.log(
    `Seeded ${EXERCISE_CATALOG.length} exercises and ${PRACTICE_CATALOG.length} practices to ${databaseURL}/library.`,
  );
}

seed().catch((err) => {
  console.error('Failed to seed RTDB library:', err);
  process.exit(1);
});
