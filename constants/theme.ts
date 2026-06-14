import type { CleaningStatusValue } from '@/types/api';

export const colors = {
  primary: '#22D3EE',
  onPrimary: '#04181C',
  primarySoft: 'rgba(34,211,238,0.14)',
  accent: '#0EA5C4',
  accentSoft: 'rgba(14,165,196,0.16)',
  success: '#34D399',
  successSoft: 'rgba(52,211,153,0.14)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251,191,36,0.15)',
  danger: '#F87171',
  dangerSoft: 'rgba(248,113,113,0.15)',
  gold: '#FBBF24',
  background: '#06080B',
  canvas2: '#07090C',
  card: 'rgba(255,255,255,0.05)',
  glass: 'rgba(255,255,255,0.05)',
  glassStrong: 'rgba(255,255,255,0.07)',
  text: '#EEF2F7',
  textMuted: '#8A95A3',
  textFaint: '#566070',
  borderWarm: 'rgba(34,211,238,0.25)',
  border: 'rgba(255,255,255,0.09)',
  strokeStrong: 'rgba(255,255,255,0.14)',
} as const;

export const gradients = {
  primary: ['#0EA5C4', '#22D3EE'] as const,
  glow: ['rgba(34,211,238,0.18)', 'rgba(34,211,238,0)'] as const,
  hero: ['rgba(34,211,238,0.16)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.02)'] as const,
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
    shadowColor: '#22D3EE',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 8,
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
  { label: string; tone: Tone; icon: 'clock-outline' | 'water' | 'check-circle-outline' }
> = {
  waiting: { label: 'Waiting', tone: 'warning', icon: 'clock-outline' },
  cleaning: { label: 'In Progress', tone: 'primary', icon: 'water' },
  completed: { label: 'Completed', tone: 'success', icon: 'check-circle-outline' },
};
