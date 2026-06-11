/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const colors = {
  background: "#020617",
  card: "#0f172a",
  cardBorder: "rgba(255,255,255,0.08)",
  primary: "#06b6d4",
  primarySoft: "rgba(6,182,212,0.15)",
  text: "#ffffff",
  muted: "#94a3b8",
  mutedSoft: "#64748b",
  secondary: "#1e293b",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 22,
  round: 999,
};

export const typography = {
  h1: 28,
  h2: 22,
  h3: 18,
  body: 14,
  small: 12,
};

export const shadows = {
  glow: {
    shadowColor: "#06b6d4",
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
};
