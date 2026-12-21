export const REFLECTION_PROMPTS: { id: string; category: string; text: string }[] = [
  {
    id: 'energy-check',
    category: 'Check-in',
    text: 'What gave you a tiny spark of energy today, and what quietly drained it?',
  },
  {
    id: 'kind-standard',
    category: 'Self-compassion',
    text: 'If a close friend had your exact day, what gentle advice would you offer them?',
  },
  {
    id: 'small-win',
    category: 'Confidence',
    text: 'What is one small thing you showed up for today—even imperfectly?',
  },
  {
    id: 'body-signal',
    category: 'Body–Mind',
    text: 'Where in your body are you holding the most tension right now, and what does it want to say?',
  },
  {
    id: 'let-go',
    category: 'Calm',
    text: 'What thought or task can wait until tomorrow without breaking anything tonight?',
  },
  {
    id: 'tomorrow-pace',
    category: 'Focus',
    text: 'What single priority would make tomorrow feel steady and uncluttered?',
  },
];

export function getDailyPrompt(dateKey: string) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return REFLECTION_PROMPTS[hash % REFLECTION_PROMPTS.length];
}
