// Refined Milky Pastel Sky Blue palette for Jalan Korea v2.0 (matching Momoring's soft, airy, high-craft tone).
export const C = {
  bg: '#F3F8FC',        // Whisper Ice Sky (airy, clean, soft on the eyes)
  bgTop: '#FAFDFE',     // Almost white sky mist
  bgBottom: '#E9F3FA',  // Gentle pastel sky wash
  card: '#FFFFFF',
  ivory: '#FAFCFE',
  line: '#E3EEF7',
  lineSoft: '#EDF4FA',
  text: '#26323F',      // Soft charcoal slate (matches Momoring's warm dark ink elegance)
  sub: '#728191',
  muted: '#9AA8B7',
  // Refined milky pastel sky-blue accents (no harsh neon cyan!)
  sky: '#7ABDE0',       // Soft pastel sky blue
  skyPastel: '#A6D6EE', // Baby cloud sky
  skyDark: '#4B95BE',   // Refined muted sky-blue for text, active tabs & icons
  skySoft: '#EAF4FB',   // Delicate pastel sky chip fill
  skyBubble: '#E0F0FA', // Chat reply bubble
  // Momoring semantic slot parity
  accent: '#7ABDE0',
  accentText: '#4B95BE',
  accentSoft: '#EAF4FB',
  flatCta: '#7ABDE0',
  ctaFrom: '#90CBE9',
  ctaTo: '#5DA6D0',
  headerFrom: '#9CD2EC',
  headerTo: '#72B7DC',
  track: '#E3EEF6',
  green: '#39B36A',
  greenBg: '#EAF8EF',
  greenLine: '#6CCB8F',
  heart: '#EF5B6C',
  orange: '#F0A24B',
  dotOff: '#DCE8F2',
  shadow: '#7BA3C2',
};

export const R = { card: 20, chip: 10, btn: 28 };

export const shadow = {
  shadowColor: C.shadow,
  shadowOpacity: 0.11,
  shadowRadius: 15,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

export const examChip: Record<string, { bg: string; fg: string }> = {
  sky: { bg: '#E8F4FB', fg: '#4B95BE' },
  indigo: { bg: '#ECEEFA', fg: '#5D6AC4' },
  teal: { bg: '#E4F6F3', fg: '#358E83' },
  amber: { bg: '#FEF4E0', fg: '#B98324' },
  purple: { bg: '#F1ECFB', fg: '#7B5EC4' },
};
