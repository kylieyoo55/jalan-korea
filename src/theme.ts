// Jalan Korea v2.0 Pastel Sky Blue theme palette (Momoring layout structure, fresh Ice Sky & Pastel Sky Blue tones).
export const C = {
  bg: '#F0F9FF', // Ice Sky
  bgTop: '#F7FCFF',
  bgBottom: '#E0F2FE',
  card: '#FFFFFF',
  ivory: '#F8FDFF',
  line: '#D6ECFA',
  lineSoft: '#E8F5FD',
  text: '#1E293B',
  sub: '#64748B',
  muted: '#94A3B8',
  // Primary Pastel Sky Blue accents (keeping Momoring semantic slot names + clear sky aliases)
  sky: '#38BDF8',
  skyPastel: '#7DD3FC',
  skyDark: '#0284C7',
  skySoft: '#E0F2FE',
  skyBubble: '#DBEAFE',
  // Accent aliases matching Momoring layout components
  accent: '#38BDF8',
  accentText: '#0284C7',
  accentSoft: '#E0F2FE',
  flatCta: '#38BDF8',
  ctaFrom: '#7DD3FC',
  ctaTo: '#0284C7',
  headerFrom: '#7DD3FC',
  headerTo: '#38BDF8',
  track: '#DCEEFB',
  green: '#22C55E',
  greenBg: '#EAFBF0',
  greenLine: '#6EE7A0',
  heart: '#F43F5E',
  orange: '#F59E0B',
  dotOff: '#D7E8F5',
  shadow: '#38BDF8',
};

export const R = { card: 18, chip: 10, btn: 28 };

export const shadow = {
  shadowColor: C.shadow,
  shadowOpacity: 0.14,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};

export const examChip: Record<string, { bg: string; fg: string }> = {
  sky: { bg: '#E0F2FE', fg: '#0284C7' },
  indigo: { bg: '#E0E7FF', fg: '#4338CA' },
  teal: { bg: '#CCFBF1', fg: '#0F766E' },
  amber: { bg: '#FEF3C7', fg: '#B45309' },
  purple: { bg: '#EDE9FE', fg: '#6D28D9' },
};
