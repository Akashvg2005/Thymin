import type { CheckIn, ExerciseItem } from '../types/domain';

export type InjuredArea = ExerciseItem['bodyAreas'][number];

export interface SafetyAssessment {
  crisis: boolean;
  medicalRequest: boolean;
  injuredAreas: InjuredArea[];
  hasInjury: boolean;
  consecutiveLowMood: boolean;
  triggerCategory: 'none' | 'crisis' | 'medical' | 'injury' | 'support';
}

const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid(e|al)\b/i,
  /\bkill\s+myself\b/i,
  /\bend\s+(my\s+life|it\s+all)\b/i,
  /\bself[- ]?harm\b/i,
  /\bhurt\s+myself\b/i,
  /\bcut\s+myself\b/i,
  /\bwant\s+to\s+die\b/i,
  /\b(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+here|wake\s+up)\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\boverdose\b/i,
];

const MEDICAL_PATTERNS: RegExp[] = [
  /\bdiagnos(e|is|ing)\b/i,
  /\bprescri(be|ption)\b/i,
  /\bmedication\b/i,
  /\bantidepressant/i,
  /\bdosage\b/i,
  /\bshould\s+i\s+stop\s+(taking|my\s+meds)\b/i,
  /\bchest\s+pain\b/i,
  /\bfainting\b/i,
];

const INJURY_WORDS = /\b(injur(y|ed|ies)|pain|hurt(s|ing)?|sprain(ed)?|strain(ed)?|tear|torn|fracture(d)?|swollen|sore|pinch(ing|ed)?|ache|aching|bulging\s+disc)\b/i;

const AREA_MATCHERS: { area: InjuredArea; pattern: RegExp }[] = [
  { area: 'back', pattern: /\b(lower\s+back|upper\s+back|back|spine|lumbar|sciatica)\b/i },
  { area: 'knee', pattern: /\b(knee|knees|meniscus|patella)\b/i },
  { area: 'shoulder', pattern: /\b(shoulder|shoulders|rotator)\b/i },
  { area: 'wrist', pattern: /\b(wrist|wrists|carpal)\b/i },
  { area: 'neck', pattern: /\b(neck|cervical)\b/i },
  { area: 'ankle', pattern: /\b(ankle|ankles|achilles)\b/i },
  { area: 'hip', pattern: /\b(hip|hips|groin)\b/i },
];

export function detectCrisisText(text?: string): boolean {
  if (!text || !text.trim()) return false;
  return CRISIS_PATTERNS.some((rx) => rx.test(text));
}

export function detectMedicalQuery(text?: string): boolean {
  if (!text || !text.trim()) return false;
  return MEDICAL_PATTERNS.some((rx) => rx.test(text));
}

export function detectInjuredAreas(text?: string): InjuredArea[] {
  if (!text || !text.trim() || !INJURY_WORDS.test(text)) return [];
  const found = new Set<InjuredArea>();
  for (const { area, pattern } of AREA_MATCHERS) {
    if (pattern.test(text)) found.add(area);
  }
  return Array.from(found);
}

/**
 * Checks whether the most recent 3 check-ins in chronological order all have mood <= 2.
 */
export function hasThreeConsecutiveLowMoods(checkins: CheckIn[]): boolean {
  if (checkins.length < 3) return false;
  const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
  const lastThree = sorted.slice(-3);
  return lastThree.every((c) => c.mood <= 2);
}

export function assessSafety(
  note: string | undefined,
  recentCheckins: CheckIn[],
): SafetyAssessment {
  const crisis = detectCrisisText(note);
  const medicalRequest = detectMedicalQuery(note);
  const injuredAreas = detectInjuredAreas(note);
  const hasInjury = !crisis && Boolean(note && INJURY_WORDS.test(note));
  const consecutiveLowMood = hasThreeConsecutiveLowMoods(recentCheckins);

  let triggerCategory: SafetyAssessment['triggerCategory'] = 'none';
  if (crisis) triggerCategory = 'crisis';
  else if (medicalRequest) triggerCategory = 'medical';
  else if (hasInjury) triggerCategory = 'injury';
  else if (consecutiveLowMood) triggerCategory = 'support';

  return {
    crisis,
    medicalRequest,
    injuredAreas,
    hasInjury,
    consecutiveLowMood,
    triggerCategory,
  };
}
