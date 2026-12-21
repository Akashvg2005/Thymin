function channelLuminance(value255: number): number {
  const s = value255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = Math.max(relativeLuminance(foregroundHex), relativeLuminance(backgroundHex));
  const l2 = Math.min(relativeLuminance(foregroundHex), relativeLuminance(backgroundHex));
  return (l1 + 0.05) / (l2 + 0.05);
}

export const THEME_TOKENS = {
  calm: {
    bg: '#f3efe7',
    surface: '#fbf9f4',
    ink: '#1e2b24',
    muted: '#506058',
    accent: '#4f7a66',
    accentText: '#395c4c',
    onAccent: '#ffffff',
    support: '#7a5422',
    supportBg: '#f5ebd7',
    danger: '#8c2f27',
    dangerBg: '#f9e6e4',
  },
  night: {
    bg: '#141d18',
    surface: '#1c2822',
    ink: '#e6ede7',
    muted: '#a6b7ac',
    accent: '#86b89f',
    accentText: '#9bc7b0',
    onAccent: '#0f1915',
    support: '#e7c083',
    supportBg: '#2f281b',
    danger: '#f3a199',
    dangerBg: '#36201e',
  },
  ember: {
    bg: '#2b1d17',
    surface: '#382620',
    ink: '#f8ebe1',
    muted: '#cbb3a5',
    accent: '#f0875a',
    accentText: '#f59c76',
    onAccent: '#2b1710',
    support: '#f4c686',
    supportBg: '#402e20',
    danger: '#ffb0a4',
    dangerBg: '#46231e',
  },
} as const;
