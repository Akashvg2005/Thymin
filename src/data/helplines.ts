import type { Helpline } from '../types/domain';

/**
 * Configurable crisis helplines by country.
 * Review and verify phone numbers / URLs before every release.
 */
export const HELPLINES: Helpline[] = [
  {
    id: 'in-tele-manas',
    countryCode: 'IN',
    countryName: 'India',
    name: 'Tele-MANAS (Govt. of India)',
    contact: '14416 / 1-800-891-4416',
    href: 'tel:14416',
    hours: '24/7, free & multilingual',
    note: 'National tele-mental health support line across India.',
  },
  {
    id: 'in-kiran',
    countryCode: 'IN',
    countryName: 'India',
    name: 'KIRAN Mental Health Helpline',
    contact: '1800-599-0019',
    href: 'tel:18005990019',
    hours: '24/7, toll-free',
    note: 'Support in 13 languages for anxiety, distress, and crisis.',
  },
  {
    id: 'in-icall',
    countryCode: 'IN',
    countryName: 'India',
    name: 'iCall (TISS)',
    contact: '9152987821',
    href: 'tel:9152987821',
    hours: 'Mon–Sat, 8 AM – 10 PM IST',
    note: 'Confidential phone and email counselling by trained professionals.',
  },
  {
    id: 'in-emergency',
    countryCode: 'IN',
    countryName: 'India',
    name: 'Emergency Services (India)',
    contact: '112',
    href: 'tel:112',
    hours: '24/7',
    note: 'If you or someone nearby is in immediate physical danger.',
  },
  {
    id: 'us-988',
    countryCode: 'US',
    countryName: 'United States',
    name: '988 Suicide & Crisis Lifeline',
    contact: '988',
    href: 'tel:988',
    hours: '24/7, call or text',
    note: 'Free, confidential support across the United States.',
  },
  {
    id: 'uk-samaritans',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    name: 'Samaritans',
    contact: '116 123',
    href: 'tel:116123',
    hours: '24/7, free',
    note: 'Confidential emotional support. For urgent help, call 999 or NHS 111.',
  },
  {
    id: 'global-findahelpline',
    countryCode: 'GLOBAL',
    countryName: 'International',
    name: 'Find A Helpline',
    contact: 'findahelpline.com',
    href: 'https://findahelpline.com/',
    hours: 'Directory updated globally',
    note: 'Free, confidential crisis support in over 130 countries.',
  },
];

export const COUNTRIES = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'GLOBAL', name: 'Other / International' },
];

export function getHelplinesForCountry(countryCode: string): Helpline[] {
  const local = HELPLINES.filter((h) => h.countryCode === countryCode);
  const global = HELPLINES.filter((h) => h.countryCode === 'GLOBAL');
  if (local.length === 0) return HELPLINES.slice(0, 4);
  if (countryCode === 'GLOBAL') return HELPLINES;
  return [...local, ...global];
}
