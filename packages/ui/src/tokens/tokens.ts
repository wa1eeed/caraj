/**
 * Design tokens extracted from docs/09-design-system.md and the inline styles in
 * design-source/*.dc.html. The source of truth remains each screen's .dc.html —
 * match px/colour/radius/size exactly; these constants capture the shared scale.
 */

export const color = {
  ink: '#0E1B24',
  inkDeep: '#0B1620',
  ink2: '#132330',
  ink2Border: '#1E3341',
  text2: '#34424C',
  muted: '#5A6670',
  mutedApp: '#6A747C',
  sidebarText: '#C9D3DA',
  sidebarCaption: '#8FA1AD',
  sidebarGroup: '#6F8492',
  brand: '#0F5C4D',
  brandHover: '#0B4539',
  brandActiveBg: '#173B33',
  brandActiveInset: '#3FB68B',
  accent: '#F2B33D',
  ground: '#F4F3EF',
  groundApp: '#F6F4EF',
  surface: '#FFFFFF',
  surface2: '#FAFAF8',
  line: '#E6E4DE',
  line2: '#F0EEE8',
  lineInput: '#CFCBC0',
  disabled: '#DAD7CE',
  rowHover: '#F1F7F4',
  plateBlue: '#3F8EDB',
  plateYellow: '#F2C230',
} as const;

/** Status pill / callout tones (bg + fg), from docs/09. */
export const tone = {
  success: { bg: '#E3EFEA', fg: '#0B4539', inlineText: '#0B6B4F' },
  warning: { bg: '#FDF1D6', fg: '#6B4700', inlineText: '#9A5B00', bar: '#D98A1F' },
  danger: { bg: '#FBE4DD', fg: '#912018', dot: '#D4502F' },
  info: { bg: '#E7EEFA', fg: '#1D4A8C' },
  purple: { bg: '#F3E8F7', fg: '#6B2C85' },
  neutral: { bg: '#F0EEE8', fg: '#34424C' },
  note: { bg: '#FDF6E7', border: '#F0D9A0' },
} as const;
export type ToneName = keyof typeof tone;

export const radius = {
  xs: 3,
  sm: 6,
  chip: 8,
  control: 10,
  card: 16,
  cardSm: 12,
  cardMd: 14,
  appCard: 20,
  phone: 32,
  pill: 999,
} as const;

/** Gap / padding scale (px). */
export const space = [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32] as const;

export const shadow = {
  card: '0 1px 2px rgba(14,27,36,0.04)',
  appFloating: '0 10px 24px -18px rgba(11,22,32,0.35)',
} as const;

export const control = {
  dashboardHeight: 44,
  appCtaMin: 52,
  appCtaMax: 56,
  touchMin: 44,
} as const;

export const layout = {
  sidebarWidth: 264,
  topbarHeight: 68,
  contentPadding: '28px 32px',
  gap: 20,
  phone: { w: 390, h: 844 },
} as const;
