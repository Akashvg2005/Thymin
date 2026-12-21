export type ThemeId = 'calm' | 'night' | 'ember';

export type UiStyle = 'liquid' | 'classic';

export type ActivityLevel = 'starting' | 'light' | 'moderate' | 'experienced';

export type PhysicalGoal =
  | 'Strength'
  | 'Endurance'
  | 'Flexibility'
  | 'Mobility'
  | 'Healthy habits';

export type MentalGoal =
  | 'Calm'
  | 'Focus'
  | 'Better sleep'
  | 'Confidence'
  | 'Mood lift';

export type PracticePreference = 'Breathing' | 'Mindfulness' | 'Journaling';

export type Equipment =
  | 'None'
  | 'Mat'
  | 'Dumbbells'
  | 'Resistance band'
  | 'Chair';

export type IntensityLevel = 'gentle' | 'moderate' | 'strong';

export type SessionMode = 'body' | 'mind' | 'both';

export type SafetyFlag = null | 'support' | 'crisis';

export interface ConsentFlags {
  /** Allow storing daily mood/energy/stress check-ins. */
  wellbeingData: boolean;
  /** Allow storing private journal entries. */
  journalNotes: boolean;
  /** Allow check-ins and preferences to adapt coach suggestions. */
  coachPersonalization: boolean;
  /** Allow the AI coach to read optional check-in/journal notes (OFF by default). */
  shareNotesWithCoach: boolean;
  /** Timestamp when consent was last updated (ISO). */
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  firstName: string;
  ageConfirmed: boolean;
  activityLevel: ActivityLevel;
  physicalGoals: PhysicalGoal[];
  mentalGoals: MentalGoal[];
  practicePreferences: PracticePreference[];
  equipment: Equipment[];
  sessionMinutes: number;
  countryCode: string;
  theme: ThemeId;
  uiStyle?: UiStyle;
  consent: ConsentFlags;
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CheckIn {
  /** Local YYYY-MM-DD key. */
  date: string;
  /** 1 (very low) to 5 (very good). */
  mood: number;
  /** 1 (drained) to 5 (energized). */
  energy: number;
  /** 1 (calm) to 5 (very stressed). */
  stress: number;
  /** Optional user note (only stored if consent.journalNotes or wellbeing note allowed). */
  note?: string;
  /** UTC ISO timestamp. */
  timestamp: string;
}

export interface ExerciseItem {
  id: string;
  name: string;
  type: 'body';
  intensity: IntensityLevel;
  defaultSeconds: number;
  equipment: Equipment[];
  focusTags: PhysicalGoal[];
  bodyAreas: ('back' | 'knee' | 'shoulder' | 'wrist' | 'neck' | 'ankle' | 'hip' | 'core' | 'full')[];
  steps: string[];
  contraindications: string[];
}

export interface PracticeItem {
  id: string;
  name: string;
  type: 'mind';
  category: PracticePreference;
  intensity: IntensityLevel;
  defaultSeconds: number;
  focusTags: MentalGoal[];
  steps: string[];
  contraindications: string[];
}

export interface PlannedBodyStep {
  exerciseId: string;
  seconds: number;
}

export interface PlannedMindStep {
  practiceId: string;
  seconds: number;
}

export interface CoachPlan {
  level: IntensityLevel;
  body: PlannedBodyStep[];
  mind: PlannedMindStep[];
  explanation: string;
  safetyFlag: SafetyFlag;
}

export interface GeneratedPlanResult {
  plan: CoachPlan;
  source: 'gemini' | 'rule-engine';
  date: string;
  generatedAt: string;
  order: 'body-first' | 'mind-first';
  injuryNote?: string;
}

export type HelpedMood = 'yes' | 'somewhat' | 'no';

export interface SessionRecord {
  id: string;
  date: string;
  mode: SessionMode;
  level: IntensityLevel;
  completed: boolean;
  isRestDay?: boolean;
  totalSeconds: number;
  bodySeconds: number;
  mindSeconds: number;
  rating?: number;
  helpedMood?: HelpedMood;
  comment?: string;
  plan: CoachPlan;
  planSource: 'gemini' | 'rule-engine';
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  body: string;
  promptUsed?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Helpline {
  id: string;
  countryCode: string;
  countryName: string;
  name: string;
  contact: string;
  href: string;
  hours: string;
  note: string;
}

export interface ExportPayload {
  exportedAt: string;
  app: 'Thymin';
  version: '1.0.0';
  profile: UserProfile | null;
  checkins: CheckIn[];
  sessions: SessionRecord[];
  journal: JournalEntry[];
}
