# Cleaner Flow Light Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the cleaner flow screens to use a high-contrast light theme, optimized for budget LCD screens and dim basement environments, while preserving the dark theme of the car owner flow.

**Architecture:** We will define a complete set of light theme color, gradient, and shadow tokens in `constants/theme.ts`. We will update the shared `Screen` and `AppHeader` components to accept a `theme` prop to conditionally load light mode styles, and we will import `lightColors as colors` statically within the cleaner screen files (`index.tsx` and `[id].tsx`) to quickly skin them.

**Tech Stack:** React Native, Expo Router, TypeScript, React Native Reanimated.

## Global Constraints

- **High Contrast**: Primary dark text on off-white/light-grey surfaces to ensure high legibility under poor basement lighting.
- **Core Theme Preservation**: The green primary brand colors, typography, border-radii, and layout structures remain intact.
- **Owner Flow Isolation**: The car owner flow (`(tabs)/*`, `cleaning-status.tsx`, etc.) must remain styled in the dark green/black theme.

---

### Task 1: Define Light Theme Color and Shadow Tokens

**Files:**
- Modify: [constants/theme.ts](file:///d:/carSweeper/sweeper-clean-expoapp/constants/theme.ts)

**Interfaces:**
- Produces: `lightColors`, `lightGradients`, `lightShadow` constants.

- [ ] **Step 1: Define `lightColors`, `lightGradients`, and `lightShadow` constants**
  Open [constants/theme.ts](file:///d:/carSweeper/sweeper-clean-expoapp/constants/theme.ts) and add the light theme definitions at the bottom of the file (before the `Tone` and status metadata types):

```typescript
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
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  glow: {
    shadowColor: lightColors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
} as const;
```

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Command completes successfully with no errors.

- [ ] **Step 3: Commit**
  Run: `git add constants/theme.ts && git commit -m "feat: add light theme tokens to constants"`

---

### Task 2: Modify Shared Screen and AppHeader to Support Light Theme

**Files:**
- Modify: [components/Screen.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/Screen.tsx)
- Modify: [components/AppHeader.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/AppHeader.tsx)

**Interfaces:**
- Consumes: `lightColors`, `lightGradients` from `constants/theme.ts`.
- Produces: Updated `ScreenProps` and `AppHeaderProps` interfaces supporting a `theme?: 'dark' | 'light'` prop.

- [ ] **Step 1: Update `components/Screen.tsx`**
  Modify [components/Screen.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/Screen.tsx) to accept `theme?: 'dark' | 'light'` on `ScreenProps` and dynamic color styling:

```typescript
import { colors, lightColors, lightGradients } from '@/constants/theme';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** extra bottom padding so content clears the floating tab bar */
  tabBarClearance?: boolean;
  theme?: 'dark' | 'light';
}

export function Screen({ children, scroll = true, padded = true, tabBarClearance = false, theme = 'dark' }: ScreenProps) {
  const currentColors = theme === 'light' ? lightColors : colors;
  const currentGradients = theme === 'light' ? lightGradients : { glow: ['rgba(126,211,127,0.10)', 'rgba(126,211,127,0)'] };
  
  const padding = { paddingHorizontal: padded ? 20 : 0, paddingBottom: tabBarClearance ? 120 : 32 };
  return (
    <View style={[styles.root, { backgroundColor: currentColors.background }]}>
      <LinearGradient
        colors={currentGradients.glow}
        style={styles.glow}
        pointerEvents="none"
      />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={padding}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, padding]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}
```

- [ ] **Step 2: Update `components/AppHeader.tsx`**
  Modify [components/AppHeader.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/AppHeader.tsx) to support `theme?: 'dark' | 'light'` on `AppHeaderProps` and use inline overrides for dynamic colors:

```typescript
import { colors, lightColors } from '@/constants/theme';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  backable?: boolean;
  right?: React.ReactNode;
  theme?: 'dark' | 'light';
}

export function AppHeader({ title, subtitle, backable = true, right, theme = 'dark' }: AppHeaderProps) {
  const router = useRouter();
  const currentColors = theme === 'light' ? lightColors : colors;
  
  return (
    <View style={styles.row}>
      {backable && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.back,
            { backgroundColor: currentColors.card, borderColor: currentColors.border },
            pressed && styles.pressed
          ]}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={currentColors.text} />
        </Pressable>
      )}
      <View style={styles.titles}>
        <Text style={[styles.title, { color: currentColors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: currentColors.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
```

- [ ] **Step 3: Run typecheck to verify compilation**
  Run: `npx tsc --noEmit`
  Expected: Command completes successfully with no errors.

- [ ] **Step 4: Commit**
  Run: `git add components/Screen.tsx components/AppHeader.tsx && git commit -m "feat: support theme prop in Screen and AppHeader"`

---

### Task 3: Refactor Cleaner Flow Screens to use Light Theme

**Files:**
- Modify: [app/(cleaner-tabs)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/index.tsx)
- Modify: [app/job/[id].tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/job/%5Bid%5D.tsx)

**Interfaces:**
- Consumes: `lightColors` as `colors`, `lightShadow` as `shadow` from `constants/theme.ts`.

- [ ] **Step 1: Update Cleaner Index Page**
  Modify [app/(cleaner-tabs)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/index.tsx) to import `lightColors` instead of `colors`, and pass `theme="light"` to the container elements:
  * Import mapping:
    ```typescript
    import { lightColors as colors, fonts, radius, shadow } from '@/constants/theme';
    ```
  * Update `<Screen>` usages:
    ```tsx
    <Screen scroll={false} theme="light">
    ```
  * Update `<AppHeader>` usages:
    ```tsx
    <AppHeader title="Today's Tasks" theme="light" />
    ```

- [ ] **Step 2: Update Cleaner Job Detail Page**
  Modify [app/job/[id].tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/job/%5Bid%5D.tsx) to import `lightColors` and `lightShadow`, and pass `theme="light"` to container elements:
  * Import mapping:
    ```typescript
    import { lightColors as colors, fonts, radius, lightShadow as shadow } from '@/constants/theme';
    ```
  * Update `<Screen>` usages:
    ```tsx
    <Screen theme="light">
    ```
  * Update `<AppHeader>` usages:
    ```tsx
    <AppHeader title="Wash Details" backable theme="light" />
    ```

- [ ] **Step 3: Run typecheck to verify compilation**
  Run: `npx tsc --noEmit`
  Expected: Command completes successfully with no errors.

- [ ] **Step 4: Commit**
  Run: `git add app/\(cleaner-tabs\)/index.tsx app/job/\[id\].tsx && git commit -m "feat: apply light theme skin to cleaner flow routes"`

---

## Verification and Smoke Test

- [ ] **Step 1: Start application**
  Run: `npx expo start` (ensure the dev server is active)

- [ ] **Step 2: Verify visual appearance**
  - Check the Today's Tasks screen: it should display with a bright cool-mint background and pure-white cards. All text should be easily readable dark charcoal.
  - Tap on a task to navigate to the Wash Details page: it should also be in the bright light mode theme.
  - Verify that the car owner flow screens (like the Home screen, Plans screen, and Live Status screen) still render in the dark theme.
