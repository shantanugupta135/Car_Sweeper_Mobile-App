import type { CleaningStatusValue } from '@/types/api';

export const colors = {
  primary: '#2E9E44',
  onPrimary: '#FFFFFF',
  primarySoft: 'rgba(46,158,68,0.16)',
  accent: '#7ED37F',
  accentSoft: 'rgba(126,211,127,0.16)',
  success: '#7ED37F',
  successSoft: 'rgba(46,158,68,0.2)',
  warning: '#F4A300',
  warningSoft: 'rgba(244,163,0,0.18)',
  danger: '#E5484D',
  dangerSoft: 'rgba(229,72,77,0.16)',
  gold: '#F4A300',
  // Solid, defined surfaces (SweeperApp dark green) — readable, not washed-out glass.
  background: '#0F1511',
  canvas2: '#121A14',
  surface: '#182019', // primary card
  surfaceAlt: '#1B261D', // nested wells, chips, icon tiles
  surfaceHigh: '#233226', // pressed / elevated
  card: '#182019',
  glass: '#182019',
  glassStrong: '#1B261D',
  text: '#E2F0E4',
  textMuted: '#8FA890',
  textFaint: '#3D4E3F',
  borderWarm: 'rgba(126,211,127,0.30)',
  border: '#1E2C21',
  strokeStrong: 'rgba(126,211,127,0.16)',
} as const;

export const gradients = {
  primary: ['#1E7A32', '#2E9E44'] as const,
  glow: ['rgba(126,211,127,0.20)', 'rgba(126,211,127,0)'] as const,
  hero: ['rgba(126,211,127,0.20)', 'rgba(46,158,68,0.06)', 'rgba(15,21,17,0.4)'] as const,
};

export const fonts = {
  regular: 'Inter_400Regular',
  semiBold: 'Inter_600SemiBold',
  bold: 'Sora_700Bold',
  extraBold: 'Sora_800ExtraBold',
  heading: 'Sora_600SemiBold',
  headingBold: 'Sora_700Bold',
} as const;

export const radius = { sm: 10, md: 16, lg: 22, full: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 8,
  },
  glow: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;

export const lightColors = {
  primary: '#1E7A32',
  onPrimary: '#FFFFFF',
  primarySoft: '#EAF5EC',
  accent: '#2E9E44',
  accentSoft: 'rgba(46,158,68,0.08)',
  success: '#1E7A32',
  successSoft: '#EAF5EC',
  warning: '#A35200',
  warningSoft: '#FFF3E0',
  danger: '#C92A2A',
  dangerSoft: '#FFEBEB',
  gold: '#A35200',
  background: '#F4F7F5',
  canvas2: '#EAEFEA',
  surface: '#FFFFFF',
  surfaceAlt: '#EBF0EC',
  surfaceHigh: '#DCE4DF',
  card: '#FFFFFF',
  glass: '#FFFFFF',
  glassStrong: '#EBF0EC',
  text: '#111813',
  textMuted: '#506254',
  textFaint: '#9CAF9F',
  borderWarm: 'rgba(46,158,68,0.2)',
  border: '#D2DDD5',
  strokeStrong: 'rgba(46,158,68,0.15)',
} as const;

export const lightGradients = {
  primary: ['#1E7A32', '#2E9E44'] as const,
  glow: ['rgba(46,158,68,0.06)', 'rgba(46,158,68,0)'] as const,
  hero: ['rgba(46,158,68,0.06)', 'rgba(46,158,68,0.02)', 'rgba(244,247,245,0.4)'] as const,
};

export const lightShadow = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  glow: {
    shadowColor: lightColors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
} as const;

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  primary: { fg: colors.primary, bg: colors.primarySoft },
  accent: { fg: colors.accent, bg: colors.accentSoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  neutral: { fg: colors.textMuted, bg: colors.glass },
};

export const statusMeta: Record<
  CleaningStatusValue,
  { label: string; tone: Tone; icon: 'clock-outline' | 'water' | 'check-circle-outline' | 'close-circle-outline' }
> = {
  waiting: { label: 'Waiting', tone: 'warning', icon: 'clock-outline' },
  cleaning: { label: 'In Progress', tone: 'primary', icon: 'water' },
  completed: { label: 'Completed', tone: 'success', icon: 'check-circle-outline' },
  skipped: { label: 'Skipped', tone: 'danger', icon: 'close-circle-outline' },
};
