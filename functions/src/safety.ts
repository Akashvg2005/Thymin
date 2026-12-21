export const EXERCISE_CATALOG = [
  { id: 'gentle-neck-shoulder-rolls', name: 'Neck & Shoulder Rolls', intensity: 'gentle', areas: ['neck', 'shoulder'], equipment: ['None', 'Chair'] },
  { id: 'cat-cow-flow', name: 'Cat–Cow Spine Flow', intensity: 'gentle', areas: ['back', 'wrist'], equipment: ['None', 'Mat'] },
  { id: 'seated-spinal-twist', name: 'Seated Gentle Twist', intensity: 'gentle', areas: ['back'], equipment: ['None', 'Chair'] },
  { id: 'standing-hip-openers', name: 'Standing Hip Circles', intensity: 'gentle', areas: ['hip', 'ankle'], equipment: ['None'] },
  { id: 'childs-pose-stretch', name: 'Resting Child’s Pose', intensity: 'gentle', areas: ['back', 'hip', 'knee'], equipment: ['Mat'] },
  { id: 'easy-wall-angels', name: 'Wall Angels', intensity: 'gentle', areas: ['shoulder', 'back'], equipment: ['None'] },
  { id: 'bodyweight-squats', name: 'Bodyweight Squats', intensity: 'moderate', areas: ['knee', 'hip'], equipment: ['None'] },
  { id: 'incline-pushups', name: 'Wall or Incline Push-Ups', intensity: 'moderate', areas: ['shoulder', 'wrist', 'core'], equipment: ['None', 'Chair'] },
  { id: 'glute-bridge', name: 'Glute Bridges', intensity: 'moderate', areas: ['hip', 'back'], equipment: ['None', 'Mat'] },
  { id: 'bird-dog', name: 'Bird–Dog Core Balance', intensity: 'moderate', areas: ['core', 'back', 'wrist', 'knee'], equipment: ['None', 'Mat'] },
  { id: 'brisk-marching', name: 'Rhythmic March in Place', intensity: 'moderate', areas: ['full', 'knee', 'ankle'], equipment: ['None'] },
  { id: 'band-pull-apart', name: 'Resistance Band Pull-Aparts', intensity: 'moderate', areas: ['shoulder', 'back'], equipment: ['Resistance band'] },
  { id: 'reverse-lunges', name: 'Alternating Reverse Lunges', intensity: 'strong', areas: ['knee', 'hip', 'ankle'], equipment: ['None'] },
  { id: 'tempo-pushups', name: 'Tempo Push-Ups', intensity: 'strong', areas: ['shoulder', 'wrist', 'core'], equipment: ['None', 'Mat'] },
  { id: 'dumbbell-goblet-squat', name: 'Dumbbell Goblet Squats', intensity: 'strong', areas: ['knee', 'hip', 'core'], equipment: ['Dumbbells'] },
  { id: 'jumping-jacks-low-impact', name: 'Step-Out Cardio Jacks', intensity: 'strong', areas: ['full', 'shoulder', 'ankle'], equipment: ['None'] },
  { id: 'forearm-plank', name: 'Steady Forearm Plank', intensity: 'strong', areas: ['core', 'shoulder', 'back'], equipment: ['None', 'Mat'] },
  { id: 'dumbbell-bent-row', name: 'Dumbbell Rows', intensity: 'strong', areas: ['back', 'shoulder'], equipment: ['Dumbbells'] },
] as const;

export const PRACTICE_CATALOG = [
  { id: 'coherent-breathing-446', name: 'Steady Breathing (4–4–6)', category: 'Breathing' },
  { id: 'box-breathing', name: 'Box Breathing (4–4–4–4)', category: 'Breathing' },
  { id: 'physiological-sigh', name: 'Double-Inhale Reset', category: 'Breathing' },
  { id: 'grounding-54321', name: '5–4–3–2–1 Grounding', category: 'Mindfulness' },
  { id: 'mindful-body-scan', name: 'Quiet Body Scan', category: 'Mindfulness' },
  { id: 'single-point-focus', name: 'Single-Anchor Focus Timer', category: 'Mindfulness' },
  { id: 'gratitude-reflection', name: 'One Small Win Reflection', category: 'Journaling' },
  { id: 'stress-unload-prompt', name: 'Unclutter Your Mind Prompt', category: 'Journaling' },
  { id: 'sleep-wind-down', name: 'Evening Wind-Down (4–7–8)', category: 'Breathing' },
] as const;

export const VALID_EXERCISE_IDS = new Set<string>(EXERCISE_CATALOG.map((e) => e.id));
export const VALID_PRACTICE_IDS = new Set<string>(PRACTICE_CATALOG.map((p) => p.id));

const CRISIS_PATTERNS = [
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

const INJURY_WORDS = /\b(injur(y|ed|ies)|pain|hurt(s|ing)?|sprain(ed)?|strain(ed)?|tear|torn|fracture(d)?|swollen|sore|pinch(ing|ed)?|ache|aching|bulging\s+disc)\b/i;

export function isCrisisText(text?: string): boolean {
  if (!text) return false;
  return CRISIS_PATTERNS.some((rx) => rx.test(text));
}

export function hasInjuryMention(text?: string): boolean {
  if (!text) return false;
  return INJURY_WORDS.test(text);
}
