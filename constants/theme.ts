import type { CleaningStatusValue } from '@/types/api';

export const colors = {
  primary: '#EA580C',
  onPrimary: '#FFFFFF',
  primarySoft: '#FFEDD5',
  accent: '#1D4ED8',
  accentSoft: '#DBEAFE',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  gold: '#F59E0B',
  background: '#FFF7ED',
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  borderWarm: '#FED7AA',
  border: '#F1F5F9',
} as const;

export const gradients = {
  primary: ['#EA580C', '#F97316'] as const,
};

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, full: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
} as const;

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  primary: { fg: colors.primary, bg: colors.primarySoft },
  accent: { fg: colors.accent, bg: colors.accentSoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  neutral: { fg: colors.textMuted, bg: colors.border },
};

export const statusMeta: Record<
  CleaningStatusValue,
  { label: string; tone: Tone; icon: 'clock-outline' | 'water' | 'check-circle-outline' }
> = {
  waiting: { label: 'Waiting', tone: 'warning', icon: 'clock-outline' },
  cleaning: { label: 'In Progress', tone: 'primary', icon: 'water' },
  completed: { label: 'Completed', tone: 'success', icon: 'check-circle-outline' },
};

// --- Legacy template compatibility (removed in final cleanup task) ---
// AnimatedGlassCard.tsx uses spacing, colors.secondary, colors.cardBorder from old theme.
// CollapsibleToggle and use-theme-color use Colors (light/dark map). Kept here until those
// files are rewritten in later tasks.

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

// Legacy named-color aliases consumed by AnimatedGlassCard.tsx (removed in cleanup task)
export const legacyColors = {
  ...colors,
  secondary: '#1e293b',
  cardBorder: 'rgba(255,255,255,0.08)',
} as const;

export const Colors = {
  light: {
    text: colors.text,
    background: colors.background,
    tint: colors.primary,
    icon: colors.textMuted,
    tabIconDefault: colors.textMuted,
    tabIconSelected: colors.primary,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: colors.primary,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: colors.primary,
  },
} as const;
