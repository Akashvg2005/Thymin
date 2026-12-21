# Thymin

**Physical and mental strength, built together.**

- **Live Deployment:** https://thymin-app.web.app
- **Repository:** https://github.com/Akashvg2005/MindMotion
- **Platform:** Mobile-first installable Progressive Web App (PWA)

---

## Abstract

Most fitness and wellness products treat physical training and mental wellbeing separately—often relying on streak pressure, guilt notifications, or rigid workout schedules that push users through fatigue and stress. **Thymin** is an AI-powered, feel-first Progressive Web App that gives physical and mental strength equal weight inside one calm, mobile-ready experience.

Each day, users complete a quick check-in covering mood, energy, and stress (with an optional note). A server-side **Gemini** AI coach—protected by strict JSON schema validation, safety floors, and a deterministic offline rule engine—generates a personalized session of body work, mind practice, or both, accompanied by a single plain-language explanation and full user override control. During movement sessions, an **on-device camera form coach** powered by MediaPipe Pose Landmarker analyzes joint angles locally in the browser to give real-time posture cues and repetition counts without ever recording or uploading video. Privacy by default, granular consent controls, one-tap regional crisis support, and zero guilt mechanics ensure users finish feeling stronger, calmer, and supported rather than pressured.

---

## System Workflow

```mermaid
flowchart TD
    A["User Opens Thymin PWA (Mobile / Desktop)"] --> B["Interactive Auth (Sign Up / Log In)"]
    B --> C{"Onboarding Complete?"}
    C -- No --> D["5-Step Skippable Onboarding\n(Name, 16+ Check, Body & Mind Goals,\nRegion, Granular Consent)"]
    D --> E["Daily Check-In\n(Mood 1-5, Energy 1-5, Stress 1-5, Optional Note)"]
    C -- Yes --> E

    E --> F["Local Deterministic Safety Pre-Check"]
    F -- "Crisis / Self-Harm Signal" --> G["Pause Coaching Immediately\n& Show Regional Crisis Support Sheet"]
    F -- "3 Consecutive Low Moods" --> H["Show Gentle Support Note\n(Suggest Trusted Person / Professional)"]
    F -- "Safe to Plan" --> I{"Cloud Backend Enabled &\nPersonalization Consent ON?"}
    H --> I

    I -- "Yes" --> J["Cloud Function: generateCoachPlan\n(Gemini @google/genai + Secret Manager)"]
    J --> K{"Valid Schema &\nPasses Safety Floors?"}
    K -- Yes --> L["Today's Plan\n(1-Sentence Reason + Source Badge)"]
    K -- "No / Error / Offline" --> M["Deterministic Local Rule Engine\n(Curated Library Only)"]
    I -- "No" --> M
    M --> L

    L --> N["User May Override Pace or Mode\n(Gentle / Moderate / Strong · Body / Mind / Both)"]
    N --> O["Guided Timed Session\n(Body Steps + Mind Practices)"]
    O -. "Optional Toggle" .-> P["On-Device Camera Form Coach\n(MediaPipe Pose · Local Only · Zero Upload)"]
    P -. "Joint Cues, Reps & Voice" .-> O

    O --> Q["Post-Session Feedback\n(Satisfaction 1-5, Helped Mood, Comment)"]
    Q --> R["Weekly Balance Overview\n(Body + Mind + Rest Days · No Streaks)"]
```

### Workflow Walkthrough

1. **Authentication & Theme Setup:** Users sign up or log in using Firebase Authentication (or local browser preview mode if Firebase env vars are omitted). Three WCAG 2.2 AA themes (**Calm**, **Night**, **Ember**) can be previewed immediately and persist across devices.
2. **Equal-Weight Onboarding:** Five skippable steps capture first name, age 16+ confirmation, physical goals, equipment, session length, mental goals, practice preferences, helpline region, and granular privacy consents.
3. **Daily Check-In & Safety Pre-Filter:** Mood, energy, and stress scores (1–5) plus an optional note are checked locally *before* any AI request. Crisis phrases pause coaching immediately and open regional helplines; injury mentions filter out affected movements and suggest consulting a healthcare professional.
4. **AI Coaching with Honest Fallback:** When Firebase Functions and personalization consent are active, `generateCoachPlan` calls **Gemini** (`gemini-3.5-flash-lite` by default) via the `@google/genai` SDK using an explicit JSON Schema constrained to curated library IDs. Written notes leave the device **only** if the user explicitly enables *"Let the coach read my notes"* (off by default). Any invalid response, safety violation, or offline state falls back seamlessly to the deterministic rule engine.
5. **Guided Sessions & On-Device Form Coaching:** Sessions run step-by-step timers for body movements and mind practices. During any body exercise, users can toggle **Form camera**—or open the standalone **Live Form Coach** (`/form-coach`)—to receive live skeleton overlay, joint-angle feedback, rep counting, and optional throttled voice cues processed 100% locally in the browser.
6. **Mind Practices, Journal & Progress:** Standalone tools include paced breathing (4–4–6, Box, 4–7–8), a mindfulness timer with optional chime, daily reflection prompts, and a private searchable/editable journal (consent-gated, excluded from coach logs). The weekly overview tracks body minutes, mind minutes, rest days honored, and average mood/satisfaction with **zero streaks or missed-day warnings**.

---

## System Architecture & Component Descriptions

| Layer | Technology | Responsibility |
| --- | --- | --- |
| **Frontend & UI** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router | Mobile-first responsive SPA with animated floating bottom nav, spring-sliding tab controls, `100dvh` safe-area layout, and reduced-motion compliance. |
| **Installable PWA** | `vite-plugin-pwa` (Workbox) | Manifest (`portrait`, `any` + `maskable` icons), precached app shell, offline fallback support, and fast code-split chunks. |
| **On-Device Vision** | `@mediapipe/tasks-vision` + pure `poseAnalysis.ts` | Lazily loaded client-side Pose Landmarker (GPU → CPU fallback). Computes joint angles and rep transitions for squats, push-ups, lunges, planks, and upper-body mobility with zero video upload. |
| **Authentication** | Firebase Authentication (Email/Password) | Cloud sign-up, login, password reset, friendly error mapping, and local preview fallback when keys are absent. |
| **Database** | Cloud Firestore (`firestore.rules`) | Per-user isolated collections (`users/{uid}`, `checkins/{date}`, `sessions/{id}`, `journal/{id}`), read-only catalog (`exercises/{id}`, `practices/{id}`), and server-only anonymized `coachLogs/{id}` (90-day TTL on `expiresAt`). |
| **AI Coach Backend** | Firebase Cloud Functions Gen 2 + `@google/genai` | Server-side `generateCoachPlan` callable keeping `GEMINI_API_KEY` in Google Cloud Secret Manager, enforcing schema validation and safety floors, and stripping all journal/note text before telemetry logging. |
| **Hosting** | Firebase Hosting (`thymin-app`) | Serves the production PWA bundle globally at `https://thymin-app.web.app`. |
| **Testing & CI** | Vitest, React Testing Library, Playwright, GitHub Actions | Unit/component/safety/contrast/consent/pose-analysis tests plus desktop + `Pixel 7` mobile E2E smoke specs. |

### Key Directories & Modules

- `src/components/BottomNav.tsx` — Floating frosted-glass mobile dock with spring-sliding active pill, icon pop animation, radial touch ripples, subtle haptics, and gesture-bar safe-area padding.
- `src/components/CameraFormCoach.tsx` & `src/lib/poseAnalysis.ts` — Real-time on-device camera exercise capture, joint-angle calculations, rep state machine, front/back camera flip, and throttled Web Speech voice guidance.
- `src/lib/coachEngine.ts` & `src/lib/coachService.ts` — Deterministic rule engine (energy ≤ 2 or stress ≥ 4 → gentle; mood ≤ 2 → mind-first; duration within 2 min of target) and schema-validated remote Gemini client.
- `src/lib/safety.ts` & `functions/src/safety.ts` — Shared crisis, medical-query, injury-area, and 3-consecutive-low-mood detection.
- `src/lib/storage.ts` — Dual repository abstraction switching transparently between `localStorage` preview mode and Cloud Firestore (with chunked 450-op batch deletion).
- `src/data/` — Curated exercise library (18 moves), mind practices (9 items), reflection prompts, and configurable regional crisis helplines (India default: Tele-MANAS, KIRAN, iCall, 112; plus US, UK, and international).
- `functions/src/geminiCoach.ts` & `functions/src/index.ts` — Gemini structured JSON coaching using explicit enum-constrained schemas and anonymized `coachLogs`.
- `scripts/seed-library.mjs` — Utility to seed read-only `exercises/{id}` and `practices/{id}` collections into Firestore or the local Emulator.

---

## Core Design Principles

- **Equal weight:** Physical and mental strength share onboarding, daily plans, and weekly progress equally.
- **No guilt mechanics:** No streak counters, no missed-day warnings; rest days count as recovery.
- **Privacy by default:** Mood, stress, and journal data require explicit consent. Notes stay off by default for AI, camera video stays strictly on-device, and users can export JSON or delete their account anytime.
- **Safety first:** Never diagnoses, treats, or prescribes medication/meals. Crisis resources are always one tap away.
- **Accessibility:** WCAG 2.2 AA contrast verified mathematically across Calm, Night, and Ember themes, keyboard navigation, ARIA labels, and `prefers-reduced-motion` support.

---

## Run Locally (Zero Setup)

```bash
npm install
npm run dev
```

Without a `.env` file, Thymin runs in **local preview mode** right in your browser (using local storage + the deterministic rule coach).

## Verification & Testing

```bash
npm run typecheck
npm run lint
npm test
npm --prefix functions run build
npm run build
```

Optional Playwright E2E smoke suite (desktop + `Pixel 7` mobile):

```bash
npx playwright test
```

## Connect Firebase & Gemini

1. Copy `.env.example` to `.env` and fill in your Firebase web config (`VITE_FIREBASE_*`).
2. Install Cloud Functions dependencies:
   ```bash
   npm --prefix functions install
   ```
3. Store your Gemini API key in Secret Manager (requires Blaze billing for Cloud Functions & TTL):
   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   ```
4. Deploy:
   ```bash
   firebase deploy --only hosting:thymin-app
   firebase deploy --only firestore:rules
   firebase deploy --only functions,firestore:indexes
   ```
5. Seed the curated catalog collections when ready:
   ```bash
   node scripts/seed-library.mjs
   ```

> **Firebase Auth note:** Enable **Email/Password** in Firebase Console → Authentication → Sign-in method, and ensure `thymin-app.web.app` is listed under **Authorized domains**.

## Compliance & Launch Checklist

- [ ] Review privacy policy and consent flows against **DPDP Act 2023 (India)** and **GDPR (EU)**.
- [ ] Re-verify all helpline phone numbers and hours in `src/data/helplines.ts`.
- [ ] Complete a manual screen-reader pass (NVDA / VoiceOver / TalkBack) alongside automated checks.
- [ ] Run the safety test set (`src/test/safety.test.ts` + live Gemini safety prompts) before every release.
- [ ] Confirm trademark & domain availability for **Thymin**.
