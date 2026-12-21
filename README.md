# MindMotion

MindMotion is an AI-powered web app (installable PWA) that builds **physical and mental strength together**. Each day users check in on mood, energy, and stress, and MindMotion adapts a guided session of body work, mind practice, or both—with zero streak shaming and rest days that count.

## What's built

- **Frontend (React 19, TypeScript, Vite, Tailwind CSS v4, React Router, PWA)**
  - Accounts (Sign up, Log in, Log out) with seamless **local preview mode** when Firebase keys aren't set, and full **Firebase Auth + Cloud Firestore** mode when `.env` is configured.
  - 5-step skippable onboarding (name + age 16+ confirmation, physical goals, mental goals, region for helplines, granular consent toggles).
  - Daily check-in (mood, energy, stress 1–5 + optional note) with immediate local safety & injury detection.
  - Honest AI coach plan: one plain sentence reason, source indicator (`Gemini Coach` or `Local Rule Coach`), intensity/mode override controls, and curated-library-only steps.
  - Guided timed sessions (body movement + mind practices), satisfaction feedback (1–5, helped mood, optional comment), and calm summary.
  - Standalone Mind practices: paced breathing guide (4–4–6, Box, 4–7–8), mindfulness timer with optional gentle chime, and reflection prompts.
  - Private journal (consent-gated, searchable, deletable, never logged to analytics/coach logs).
  - Weekly balance overview (equal weight body + mind + rest days honored — **no streaks**).
  - Three WCAG 2.2 AA themes: **Calm** (default), **Night**, and **Ember** (`Fraunces` + `Instrument Sans`, `prefers-reduced-motion` aware).
  - One-tap Crisis Support modal with configurable regional helplines (India default: Tele-MANAS, KIRAN, iCall, 112; plus US, UK, and international directory).
  - Settings with granular consent toggles, JSON data export, and account deletion.

- **Backend (Firebase Cloud Functions Gen 2 + Gemini)**
  - `functions/src/geminiCoach.ts`: calls **Gemini** using the current `@google/genai` SDK (`gemini-3.5-flash-lite` default, configurable via `GEMINI_MODEL`) with structured JSON output validated against Zod, hard safety floors, and deterministic fallback.
  - API key stored strictly server-side in Secret Manager (`GEMINI_API_KEY`).
  - `firestore.rules`: per-user isolation, read-only top-level `exercises/{id}` & `practices/{id}`, server-only `coachLogs/{id}` (no journal text, 90-day TTL on `expiresAt`).

## Run locally (zero setup)

```bash
npm install
npm run dev
```

Because no Firebase environment variables are required to start, MindMotion opens in **local preview mode** right away—create a local account, complete onboarding, check in, run a session, and switch themes.

## Tests & build

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Connect Firebase & Gemini

1. Copy `.env.example` to `.env` and fill in your Firebase web app config (`VITE_FIREBASE_*`).
2. Install Cloud Functions dependencies:
   ```bash
   npm --prefix functions install
   ```
3. Store your Gemini API key in Google Cloud Secret Manager via Firebase CLI:
   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   ```
4. Deploy Firestore rules, indexes, functions, and hosting:
   ```bash
   firebase deploy
   ```

> **Note:** To verify with Firebase Emulators locally, set `VITE_USE_FIREBASE_EMULATORS=true` and run `firebase emulators:start`.

## Compliance & safety checklist before public launch

- [ ] Review privacy policy & consent flows against **DPDP Act 2023 (India)** and **GDPR (EU)**.
- [ ] Re-verify all helpline phone numbers and hours in `src/data/helplines.ts`.
- [ ] Complete a manual screen-reader pass (NVDA / VoiceOver) alongside automated checks.
- [ ] Run the safety evaluation test set (`src/test/safety.test.ts` + live Gemini prompts) before every release.
- [ ] Confirm trademark & domain availability for **MindMotion**.
