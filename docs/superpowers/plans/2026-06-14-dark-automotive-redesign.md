# Dark Automotive Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin the entire CarsGlow Expo app into a dark, premium automotive aesthetic (black + cyan + silver, Sora/Inter type, glassmorphism, CRED-style layout, a real-time 3D car hero) without touching the data layer.

**Architecture:** All visual styling already flows from semantic tokens in `constants/theme.ts`. We rewrite those tokens (dark-only), swap fonts, convert shared primitives to glassmorphism, add an isolated real-time 3D car component (with a web/SVG fallback), then apply CRED-style layout polish screen-by-screen. Data logic (`services/`, `types/`, `hooks/`, `context/`) is untouched.

**Tech Stack:** Expo 54, React 19, React Native 0.81, expo-router, react-native-reanimated, react-native-svg, expo-blur, expo-linear-gradient, `@expo-google-fonts/sora` + `/inter`, and for the 3D hero: `@react-three/fiber` (v9), `three`, `expo-gl`, `expo-asset`.

**Spec:** `docs/superpowers/specs/2026-06-14-dark-automotive-redesign-design.md`

**Verification model:** This project has no unit-test runner. Each task is verified with the project's real checks:
- `npx tsc --noEmit` (type-check — must be clean)
- `npx expo lint` (lint — must be clean)
- `npx expo export --platform web` (bundles every route; catches runtime/import errors)
- Manual visual check on a running app where noted (`npx expo start`)

---

## File Structure

**Modified (foundation):**
- `constants/theme.ts` — rewritten token values (dark) + new tokens
- `app/_layout.tsx` — font loading (Sora + Inter), `StatusBar` → light
- `package.json` — font + 3D dependencies

**Modified (primitives — glassmorphism):**
- `components/Card.tsx`, `components/GradientCard.tsx`, `components/Screen.tsx`, `components/ProgressRing.tsx`, `app/(tabs)/_layout.tsx`, `components/PrimaryButton.tsx`, `components/SecondaryButton.tsx`, `components/TextField.tsx`, `components/Badge.tsx`, `components/StatTile.tsx`, `components/AppHeader.tsx`, `components/Skeleton.tsx`, plus the remaining 11 components (token-driven sweep).

**Created (3D hero):**
- `components/CarModel3D.tsx` — native real-time glTF render
- `components/CarHero.tsx` — platform wrapper (3D on native, SVG fallback on web/no-GL)
- `components/CarSilhouette.tsx` — SVG fallback car
- `assets/3d/car.glb` — CC0 low-poly car model
- `assets/3d/LICENSE.txt` — model attribution/license

**Modified (screens — CRED layout):**
- All under `app/` (17 routes).

---

## Phase 0 — Dependencies & 3D Spike

### Task 0.1: Install fonts + remove old font package

**Files:**
- Modify: `package.json` (via installer)

- [ ] **Step 1: Install new font packages, remove old**

Run:
```bash
cd sweeper-clean-expoapp
npx expo install @expo-google-fonts/sora @expo-google-fonts/inter
npm uninstall @expo-google-fonts/plus-jakarta-sans
```

- [ ] **Step 2: Verify install**

Run: `npm ls @expo-google-fonts/sora @expo-google-fonts/inter`
Expected: both resolve with a version; no errors.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: swap Plus Jakarta Sans for Sora + Inter fonts"
```

### Task 0.2: Install 3D stack

**Files:**
- Modify: `package.json` (via installer)

- [ ] **Step 1: Install GL + three + fiber + asset**

Run:
```bash
npx expo install expo-gl expo-asset
npm install three @react-three/fiber@^9
npm install -D @types/three
```

- [ ] **Step 2: Verify install**

Run: `npm ls three @react-three/fiber expo-gl`
Expected: all resolve. If `@react-three/fiber@^9` reports a peer conflict with React 19, retry with `npm install @react-three/fiber@latest` and record the installed version in the commit message.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add expo-gl + three + react-three-fiber for 3D car hero"
```

### Task 0.3: 3D render spike (de-risk before building UI on it)

**Files:**
- Create (temporary): `assets/3d/car.glb`, `assets/3d/LICENSE.txt`
- Create (temporary): `app/_spike3d.tsx`

- [ ] **Step 1: Add a CC0 car model**

Download one CC0 low-poly car `.glb` (e.g. from Poly Pizza CC0 results, Khronos glTF-Sample-Assets, or a CC0 Sketchfab model). Place at `assets/3d/car.glb`. Record source URL + "CC0" in `assets/3d/LICENSE.txt`. Keep it low-poly (< ~50k tris) for mobile.

- [ ] **Step 2: Create a throwaway spike route**

Create `app/_spike3d.tsx`:
```tsx
import { Canvas, useFrame } from '@react-three/fiber/native';
import { useGLTF } from '@react-three/drei/native';
import { Suspense, useRef } from 'react';
import { View } from 'react-native';

function Car() {
  const ref = useRef<any>(null);
  const gltf = useGLTF(require('../assets/3d/car.glb'));
  useFrame((_, d) => { if (ref.current) ref.current.rotation.y += d * 0.3; });
  return <primitive ref={ref} object={gltf.scene} scale={1} />;
}

export default function Spike() {
  return (
    <View style={{ flex: 1, backgroundColor: '#06080B' }}>
      <Canvas camera={{ position: [3, 1.5, 4], fov: 45 }}>
        <ambientLight intensity={0.6} />
        <pointLight position={[5, 5, 5]} color="#22D3EE" intensity={40} />
        <Suspense fallback={null}><Car /></Suspense>
      </Canvas>
    </View>
  );
}
```
If `@react-three/drei/native` fails to install/resolve under React 19, skip drei and load with three's `GLTFLoader` + `expo-asset` instead (this is the approach used in Task 3.1 — copy that loader code into the spike).

- [ ] **Step 3: Run on a device/emulator and confirm a spinning car renders**

Run: `npx expo start` → open on Android/iOS, navigate to `/​_spike3d`.
Expected: a 3D car renders and rotates with cyan lighting, no crash.

- [ ] **Step 4: Confirm web build still bundles**

Run: `npx expo export --platform web`
Expected: completes. (If the spike route breaks web, that's acceptable for the spike — it will be deleted; the real component gates native-only code behind `Platform.OS`.)

- [ ] **Step 5: Delete the spike, keep the asset + license**

```bash
rm app/_spike3d.tsx
git add assets/3d/car.glb assets/3d/LICENSE.txt
git commit -m "chore: add CC0 car model + validate 3D render spike"
```

> **Decision gate:** If the spike cannot be made to render within reasonable effort, stop and report — the fallback is to ship `CarSilhouette` (Task 3.3) everywhere and defer real-time 3D. Do not proceed to Task 3.1/3.2 in that case; the rest of the plan is unaffected.

---

## Phase 1 — Design Tokens & Fonts

### Task 1.1: Rewrite `constants/theme.ts`

**Files:**
- Modify: `constants/theme.ts` (full rewrite, same export shape)

- [ ] **Step 1: Replace the file contents**

```ts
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
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: clean. (Font family names are strings; they'll resolve once Task 1.2 loads them.)

- [ ] **Step 3: Commit**

```bash
git add constants/theme.ts
git commit -m "feat(theme): dark automotive tokens (black + cyan + silver)"
```

### Task 1.2: Load Sora + Inter, set dark status bar

**Files:**
- Modify: `app/_layout.tsx:1-7` (imports), `app/_layout.tsx:46-63` (font hook + status bar)

- [ ] **Step 1: Replace the font import block (lines 1-7)**

```tsx
import {
  Inter_400Regular,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import {
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/sora';
```

- [ ] **Step 2: Replace the `useFonts` call**

```tsx
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
  });
```

- [ ] **Step 3: Set the status bar to light (white text on dark canvas)**

Change `<StatusBar style="dark" />` to `<StatusBar style="light" />`.

- [ ] **Step 4: Type-check + lint**

Run: `npx tsc --noEmit && npx expo lint`
Expected: both clean.

- [ ] **Step 5: Commit**

```bash
git add app/_layout.tsx
git commit -m "feat: load Sora + Inter fonts, light status bar for dark UI"
```

---

## Phase 2 — Glassmorphism Primitives

### Task 2.1: Glass `Card`

**Files:**
- Modify: `components/Card.tsx`

- [ ] **Step 1: Replace the file**

```tsx
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, radius, shadow } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

function Body({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.shadow, style]}>
      <BlurView intensity={24} tint="dark" style={styles.blur}>
        <View style={styles.fill}>{children}</View>
      </BlurView>
    </View>
  );
}

export function Card({ children, onPress, style, accessibilityLabel }: CardProps) {
  if (!onPress) return <Body style={style}>{children}</Body>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Body style={style}>{children}</Body>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.lg, ...shadow.card },
  blur: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  fill: { backgroundColor: colors.glass, padding: 16 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
```

Note: `style` may include `backgroundColor`/`borderColor` overrides from screens (e.g. the paused banner). Those land on the outer `shadow` view; if a screen needs the tint on the inner fill, that screen is adjusted in Phase 4.

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add components/Card.tsx
git commit -m "feat(card): glassmorphism (blur + translucent fill + hairline stroke)"
```

### Task 2.2: `GradientCard` hero glass + glow

**Files:**
- Modify: `components/GradientCard.tsx`

- [ ] **Step 1: Replace the file**

```tsx
import React from 'react';
import { Pressable, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, shadow } from '@/constants/theme';

interface GradientCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function GradientCard({ children, onPress, style, accessibilityLabel }: GradientCardProps) {
  const content = (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.inner, style]}
    >
      {children}
    </LinearGradient>
  );

  if (!onPress) return <View style={styles.wrap}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, ...shadow.glow },
  inner: {
    borderRadius: radius.lg,
    padding: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.95 },
});
```

Note: screens using `GradientCard` previously assumed white text via `colors.onPrimary` (`#FFFFFF`). Since `onPrimary` is now near-black, hero text on the glass gradient must use `colors.text`/silver. The Home hero text is updated in Task 4.1; any other `GradientCard` usages are updated in their screen task.

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add components/GradientCard.tsx
git commit -m "feat(gradient-card): glass hero with cyan tint + glow shadow"
```

### Task 2.3: `Screen` dark canvas + ambient glow backdrop

**Files:**
- Modify: `components/Screen.tsx`

- [ ] **Step 1: Replace the file**

```tsx
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** extra bottom padding so content clears the floating tab bar */
  tabBarClearance?: boolean;
}

export function Screen({ children, scroll = true, padded = true, tabBarClearance = false }: ScreenProps) {
  const padding = { paddingHorizontal: padded ? 20 : 0, paddingBottom: tabBarClearance ? 120 : 32 };
  return (
    <View style={styles.root}>
      {/* cinematic cyan glow at top */}
      <LinearGradient
        colors={['rgba(34,211,238,0.10)', 'rgba(34,211,238,0)']}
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
});
```

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add components/Screen.tsx
git commit -m "feat(screen): dark canvas with cinematic cyan glow backdrop"
```

### Task 2.4: `ProgressRing` cyan + glow

**Files:**
- Modify: `components/ProgressRing.tsx:41-43` (track/stroke/text colors)

- [ ] **Step 1: Replace the three color lines (41-43)**

```tsx
  const track = onCard ? 'rgba(255,255,255,0.12)' : colors.border;
  const stroke = onCard ? colors.primary : color;
  const textColor = onCard ? colors.text : colors.text;
```

- [ ] **Step 2: Update the default `color` prop default (line 25)**

Confirm `color = colors.primary` (already cyan after Task 1.1 — no change needed; verify).

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add components/ProgressRing.tsx
git commit -m "feat(progress-ring): cyan stroke on dark track"
```

### Task 2.5: Floating glass tab bar

**Files:**
- Modify: `app/(tabs)/_layout.tsx` (styles + `tabBarBackground`)

- [ ] **Step 1: Add a blur background and float the bar — replace the `<Tabs ...>` opening and styles**

Replace the `screenOptions` object's `tabBarStyle`/add `tabBarBackground`, and update styles. Concretely:

In the imports, add:
```tsx
import { BlurView } from 'expo-blur';
```

In `screenOptions`, add `tabBarBackground` and keep `tabBarStyle: styles.bar`:
```tsx
        tabBarBackground: () => (
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        ),
```

Replace the `bar` and `centerButton` styles:
```tsx
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    height: 72,
    paddingTop: 10,
    paddingBottom: 10,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(10,14,18,0.6)',
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
```
```tsx
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    borderWidth: 4,
    borderColor: colors.background,
    ...shadow.glow,
  },
```

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add app/(tabs)/_layout.tsx
git commit -m "feat(tabs): floating glass tab bar with cyan glow FAB"
```

### Task 2.6: Buttons, TextField, Badge, StatTile, AppHeader, Skeleton sweep

**Files:**
- Modify: `components/PrimaryButton.tsx`, `components/SecondaryButton.tsx`, `components/TextField.tsx`, `components/Badge.tsx`, `components/StatTile.tsx`, `components/AppHeader.tsx`, `components/Skeleton.tsx`

- [ ] **Step 1: Read each file and confirm it consumes tokens**

Run: open each file. For each, ensure no hardcoded light-mode hex remains (search for `#FFF`, `#fff`, `white`, `#0F172A`, etc.).
Run: `grep -niE "#fff|#ffffff|'white'|#0f172a|#f1f5f9|#fff7ed" components/*.tsx`
Expected after edits: no matches except where intentionally white-on-cyan.

- [ ] **Step 2: Apply per-file fixes**

- **PrimaryButton:** background `colors.primary`, text color `colors.onPrimary`, add `...shadow.glow` for the filled state, `pressed` → scale 0.97. Disabled → `colors.glass` bg + `colors.textFaint` text.
- **SecondaryButton:** transparent/`colors.glass` bg, `borderColor: colors.border`, text `colors.text`.
- **TextField:** input bg `colors.glass`, border `colors.border`, focus border `colors.primary`, text `colors.text`, placeholder `colors.textMuted`, label `colors.textMuted`. Ensure `placeholderTextColor={colors.textMuted}` is set.
- **Badge:** uses `toneColors` already → verify it reads `tone.bg`/`tone.fg`; no hardcoded colors.
- **StatTile:** card surface `colors.glass`, icon chip bg from `toneColors[tone].bg`, icon color `toneColors[tone].fg`, value `colors.text`, labels `colors.textMuted`.
- **AppHeader:** title `colors.text`, back/icon tint `colors.text`, transparent background.
- **Skeleton:** base `colors.glass`, highlight `colors.glassStrong` (shimmer reads on dark).

- [ ] **Step 3: Type-check + lint + web export**

Run: `npx tsc --noEmit && npx expo lint && npx expo export --platform web`
Expected: all clean.

- [ ] **Step 4: Commit**

```bash
git add components/PrimaryButton.tsx components/SecondaryButton.tsx components/TextField.tsx components/Badge.tsx components/StatTile.tsx components/AppHeader.tsx components/Skeleton.tsx
git commit -m "feat(components): dark glass styling for buttons, inputs, badges, tiles, header, skeleton"
```

### Task 2.7: Remaining components token sweep

**Files:**
- Modify: `components/EmptyState.tsx`, `components/NotificationBell.tsx`, `components/NotificationRow.tsx`, `components/OnboardingSlide.tsx`, `components/PhotoComparePair.tsx`, `components/PlanCard.tsx`, `components/SelectCard.tsx`, `components/SlotPicker.tsx`, `components/StarRating.tsx`, `components/StepIndicator.tsx`, `components/TimelineStep.tsx`, `components/VehicleSwitcher.tsx`

- [ ] **Step 1: Grep for hardcoded light colors across these files**

Run: `grep -niE "#fff|#ffffff|'white'|#0f172a|#f1f5f9|#fff7ed|#fed7aa|#ffedd5" components/*.tsx`
Expected: identify every literal; replace each with the appropriate token (`colors.text`, `colors.glass`, `colors.border`, `toneColors[...]`, etc.).

- [ ] **Step 2: Apply fixes per file**

For each component: surfaces → `colors.glass`/`colors.glassStrong`, borders → `colors.border`/`colors.strokeStrong`, primary text → `colors.text`, secondary → `colors.textMuted`, faint → `colors.textFaint`, accents → `colors.primary`. `VehicleSwitcher` active pill → cyan fill (`colors.primary` bg, `colors.onPrimary` text, `...shadow.glow`); inactive → `colors.glass` + `colors.textMuted`. `PlanCard`/`SelectCard` selected state → cyan border + glow. `StepIndicator`/`TimelineStep` active dot → cyan + glow, track → `colors.border`. `StarRating` filled → `colors.gold`, empty → `colors.border`.

- [ ] **Step 3: Type-check + lint + web export**

Run: `npx tsc --noEmit && npx expo lint && npx expo export --platform web`
Expected: all clean. Re-run the grep from Step 1; expect no remaining light-mode literals.

- [ ] **Step 4: Commit**

```bash
git add components/*.tsx
git commit -m "feat(components): dark token sweep for remaining 12 components"
```

---

## Phase 3 — 3D Car Hero

> Only build this phase if the Task 0.3 spike succeeded. Otherwise `CarHero` (Task 3.2) returns `CarSilhouette` on all platforms and Task 3.1 is skipped.

### Task 3.1: `CarModel3D` (native real-time render)

**Files:**
- Create: `components/CarModel3D.tsx`

- [ ] **Step 1: Create the component**

```tsx
import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Asset } from 'expo-asset';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';

type CarModel3DProps = { size?: number; tint?: string };

function useCarScene(): THREE.Group | null {
  const [scene, setScene] = React.useState<THREE.Group | null>(null);
  React.useEffect(() => {
    let active = true;
    (async () => {
      const asset = Asset.fromModule(require('../assets/3d/car.glb'));
      await asset.downloadAsync();
      const loader = new GLTFLoader();
      loader.load(asset.localUri ?? asset.uri, (gltf) => {
        if (active) setScene(gltf.scene);
      });
    })();
    return () => { active = false; };
  }, []);
  return scene;
}

function Car({ tint }: { tint?: string }) {
  const ref = useRef<THREE.Group>(null);
  const scene = useCarScene();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 1.2) * 0.06;       // idle float
    ref.current.rotation.y = -0.4 + Math.sin(t * 0.4) * 0.15; // slow sway
  });
  React.useEffect(() => {
    if (scene && tint) {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial)?.color) {
          (mesh.material as THREE.MeshStandardMaterial).color.set(tint);
        }
      });
    }
  }, [scene, tint]);
  if (!scene) return null;
  return <primitive ref={ref} object={scene} scale={1.2} />;
}

export function CarModel3D({ size = 220 }: CarModel3DProps) {
  return (
    <Canvas
      style={{ width: '100%', height: size }}
      gl={{ alpha: true }}
      camera={{ position: [3.2, 1.4, 4.2], fov: 42 }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 6, 5]} intensity={1.1} />
      <pointLight position={[-4, 2, 2]} color="#22D3EE" intensity={50} />
      <Suspense fallback={null}><Car /></Suspense>
    </Canvas>
  );
}
```

Note: if the spike in Task 0.3 succeeded using `@react-three/drei/native`'s `useGLTF`, you may use that instead of the manual loader — but the manual `expo-asset` + `GLTFLoader` path above avoids the extra drei dependency. Press-parallax is added in Task 5.2.

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: clean. (If `three/examples/jsm/...` lacks types, ensure `@types/three` from Task 0.2 is installed; otherwise add `// @ts-expect-error` only on the import line.)

- [ ] **Step 3: Commit**

```bash
git add components/CarModel3D.tsx
git commit -m "feat(3d): real-time glTF car with idle float + cyan rim light"
```

### Task 3.2: `CarHero` platform wrapper

**Files:**
- Create: `components/CarHero.tsx`

- [ ] **Step 1: Create the wrapper**

```tsx
import React from 'react';
import { Platform, View } from 'react-native';
import { CarSilhouette } from '@/components/CarSilhouette';

type CarHeroProps = { size?: number; tint?: string };

// Lazy native-only import so web bundling never pulls in three/expo-gl.
const CarModel3D =
  Platform.OS === 'web'
    ? null
    : (require('@/components/CarModel3D').CarModel3D as React.ComponentType<CarHeroProps>);

export function CarHero({ size = 220, tint }: CarHeroProps) {
  if (CarModel3D) {
    return (
      <View style={{ width: '100%', height: size }}>
        <CarModel3D size={size} tint={tint} />
      </View>
    );
  }
  return <CarSilhouette height={size} />;
}
```

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean, and web bundle must succeed (proves three/expo-gl are excluded on web).

- [ ] **Step 3: Commit**

```bash
git add components/CarHero.tsx
git commit -m "feat(3d): CarHero wrapper with web/SVG fallback"
```

### Task 3.3: `CarSilhouette` SVG fallback

**Files:**
- Create: `components/CarSilhouette.tsx`

- [ ] **Step 1: Create the SVG car (also the web fallback)**

```tsx
import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Ellipse, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '@/constants/theme';

export function CarSilhouette({ height = 220 }: { height?: number }) {
  return (
    <View style={{ width: '100%', height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={252} height={120} viewBox="0 0 252 120">
        <Defs>
          <LinearGradient id="body" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3a4654" />
            <Stop offset="0.5" stopColor="#1c232c" />
            <Stop offset="1" stopColor="#0d1116" />
          </LinearGradient>
          <LinearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#9fe9f5" />
            <Stop offset="1" stopColor="#1b3a44" />
          </LinearGradient>
        </Defs>
        <Ellipse cx="126" cy="100" rx="110" ry="9" fill={colors.primary} opacity={0.18} />
        <Path
          d="M14 78 C18 60 40 56 60 54 C78 40 104 30 134 31 C168 32 188 44 206 56 C224 58 238 64 240 78 C241 86 236 90 228 90 L24 90 C16 90 12 86 14 78 Z"
          fill="url(#body)" stroke={colors.primary} strokeWidth={1.3}
        />
        <Path d="M78 49 C96 38 116 34 134 35 C158 36 174 45 188 55 L80 55 C76 53 76 51 78 49 Z" fill="url(#glass)" opacity={0.9} />
        <Circle cx="76" cy="90" r="17" fill="#05070a" stroke="#2a323c" strokeWidth={2} />
        <Circle cx="76" cy="90" r="7" fill="none" stroke={colors.primary} strokeWidth={2} />
        <Circle cx="190" cy="90" r="17" fill="#05070a" stroke="#2a323c" strokeWidth={2} />
        <Circle cx="190" cy="90" r="7" fill="none" stroke={colors.primary} strokeWidth={2} />
      </Svg>
    </View>
  );
}
```

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add components/CarSilhouette.tsx
git commit -m "feat(3d): SVG car silhouette fallback"
```

---

## Phase 4 — Screen Layout (CRED-style)

Each screen task follows the same shape: (1) update any hardcoded colors to tokens, (2) apply the CRED layout note, (3) verify with tsc + web export, (4) commit. Run this grep at the start of each screen task to find literals: `grep -niE "#fff|#0f172a|#64748b|#fff7ed|#ea580c|#1d4ed8" <file>`.

### Task 4.1: Home (`app/(tabs)/index.tsx`)

**Files:**
- Modify: `app/(tabs)/index.tsx`

- [ ] **Step 1: Fix hero text colors**

The hero previously used `colors.onPrimary` (now near-black) for white-on-orange text. Replace hero text styles to silver-on-glass:
- `heroName` color → `colors.text`
- `heroPlate` color → `colors.textMuted`
- `heroHealth` color → `colors.primary`; the `star-four-points` icon color → `colors.primary`
- `heroFooterText` color → `colors.textMuted`
- `heroFooter` `borderTopColor` → `colors.border`
- The `car-wash` placeholder icon color → `colors.textMuted`

- [ ] **Step 2: Add the CRED status statement above the hero**

Insert, between the `VehicleSwitcher` and the hero `GradientCard`, a plain-language statement driven by the existing `job`/`stats` data:
```tsx
{selected && (
  <Text style={styles.statement}>
    {job.data ? (
      <>Your <Text style={styles.statementHi}>{selected.name}</Text> is being cleaned right now.</>
    ) : (
      <>Your <Text style={styles.statementHi}>{selected.name}</Text> is ready for the day.</>
    )}
  </Text>
)}
```
Add styles:
```tsx
  statement: { fontFamily: fonts.headingBold, fontSize: 24, color: colors.text, lineHeight: 31, marginTop: 18, letterSpacing: -0.4 },
  statementHi: { color: colors.primary },
```

- [ ] **Step 3: Swap the hero placeholder icon for the 3D car**

Import `CarHero` (`import { CarHero } from '@/components/CarHero';`). Replace the `else` branch of the hero ring/icon (the `MaterialCommunityIcons name="car-wash"` block) with `<CarHero size={120} tint={colors.primary} />` so the car renders when there's no active job; keep the `ProgressRing` when a job is active.

- [ ] **Step 4: Update the greeting label color**

`greetLabel` color is `colors.primary` (already cyan — verify, no change needed). `greeting` color `colors.text` (already correct).

- [ ] **Step 5: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add app/(tabs)/index.tsx
git commit -m "feat(home): CRED-style statement, silver hero text, 3D car hero"
```

### Task 4.2: Cleaning Status (`app/cleaning-status.tsx`)

**Files:**
- Modify: `app/cleaning-status.tsx`

- [ ] **Step 1: Grep + replace literals with tokens (see grep at Phase 4 intro).**

- [ ] **Step 2: CRED layout** — lead with a large Sora statement ("Cleaning in progress" / status label), the cyan `ProgressRing` as the focal element, and `CarHero size={140}` near the top; timeline steps below as a quiet list. Ensure all text uses `colors.text`/`colors.textMuted`.

- [ ] **Step 3: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add app/cleaning-status.tsx
git commit -m "feat(cleaning-status): cyan focal ring + car hero, dark layout"
```

### Task 4.3: Onboarding + Auth (`app/onboarding.tsx`, `app/(auth)/login.tsx`, `app/(auth)/signup.tsx`, `app/(auth)/_layout.tsx`)

**Files:**
- Modify: the four files above

- [ ] **Step 1: Grep + replace literals with tokens in each file.**

- [ ] **Step 2: CRED layout**
- **Onboarding:** dark canvas, each slide gets a large Sora headline + muted Inter body; cyan page dots (active = cyan + glow, inactive = `colors.border`); primary cyan CTA. Use `CarHero` on at least the first slide as the focal visual.
- **Login/Signup:** big Sora heading ("Welcome back" / "Create your account"), glass `TextField`s, cyan `PrimaryButton`, muted helper text. Background = dark canvas + glow (via `Screen`).

- [ ] **Step 3: Type-check + lint + web export**

Run: `npx tsc --noEmit && npx expo lint && npx expo export --platform web`
Expected: all clean.

- [ ] **Step 4: Commit**

```bash
git add app/onboarding.tsx "app/(auth)/login.tsx" "app/(auth)/signup.tsx" "app/(auth)/_layout.tsx"
git commit -m "feat(onboarding+auth): dark CRED layout with car hero and cyan CTAs"
```

### Task 4.4: Plans (`app/(tabs)/plans.tsx`)

**Files:**
- Modify: `app/(tabs)/plans.tsx`

- [ ] **Step 1: Grep + replace literals with tokens.**

- [ ] **Step 2: CRED layout** — large Sora heading, plan `PlanCard`s as glass with the recommended plan getting a cyan border + `...shadow.glow`; price in large Sora with tabular nums; single clear cyan CTA per card.

- [ ] **Step 3: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add "app/(tabs)/plans.tsx"
git commit -m "feat(plans): dark glass plan cards with cyan highlight"
```

### Task 4.5: Add-car wizard (`app/(tabs)/add-car.tsx`)

**Files:**
- Modify: `app/(tabs)/add-car.tsx`

- [ ] **Step 1: Grep + replace literals with tokens.**

- [ ] **Step 2: CRED layout** — `StepIndicator` with cyan active dots; one question per step with a big Sora prompt; `SelectCard`s as glass with cyan selected border + glow; cyan primary "Continue".

- [ ] **Step 3: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add "app/(tabs)/add-car.tsx"
git commit -m "feat(add-car): dark wizard with cyan step + selection states"
```

### Task 4.6: History + Profile (`app/(tabs)/history.tsx`, `app/(tabs)/profile.tsx`)

**Files:**
- Modify: the two files above

- [ ] **Step 1: Grep + replace literals with tokens in each.**

- [ ] **Step 2: CRED layout**
- **History:** large Sora heading; activity entries as quiet glass rows with tone badges (done = success, missed = danger); generous spacing.
- **Profile:** large Sora heading + avatar; settings as glass list rows with cyan chevrons; logout as a danger-toned `SecondaryButton`.

- [ ] **Step 3: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add "app/(tabs)/history.tsx" "app/(tabs)/profile.tsx"
git commit -m "feat(history+profile): dark glass lists, CRED spacing"
```

### Task 4.7: Remaining pushed screens (`app/complaint.tsx`, `app/photos.tsx`, `app/rating.tsx`, `app/schedule.tsx`, `app/notifications.tsx`, `app/index.tsx`)

**Files:**
- Modify: the six files above

- [ ] **Step 1: Grep + replace literals with tokens in each file.**

- [ ] **Step 2: CRED layout per screen**
- **complaint:** big Sora prompt, glass `TextField`/category `SelectCard`s, cyan submit.
- **photos:** `PhotoComparePair` before/after on dark; section labels; ensure image containers have dark glass frames.
- **rating:** large Sora prompt, `StarRating` in gold, glass comment field, cyan submit.
- **schedule:** pause toggle + `SlotPicker` in glass; active slot = cyan; paused banner uses `warning` tone.
- **notifications:** `NotificationRow`s as quiet glass rows; unread dot = cyan; section labels small-caps faint.
- **index.tsx (redirect gate):** ensure any loading view uses `colors.background` (dark) to avoid a white flash.

- [ ] **Step 3: Type-check + lint + web export**

Run: `npx tsc --noEmit && npx expo lint && npx expo export --platform web`
Expected: all clean.

- [ ] **Step 4: Commit**

```bash
git add app/complaint.tsx app/photos.tsx app/rating.tsx app/schedule.tsx app/notifications.tsx app/index.tsx
git commit -m "feat(screens): dark CRED layout for complaint, photos, rating, schedule, notifications, gate"
```

---

## Phase 5 — Motion, Accessibility, Final Verification

### Task 5.1: Reduced-motion-aware reveal animation hook

**Files:**
- Create: `hooks/useReveal.ts`

- [ ] **Step 1: Create a small reanimated entrance hook that respects reduced motion**

```ts
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useSharedValue, withTiming, withDelay, useAnimatedStyle } from 'react-native-reanimated';

export function useReveal(delay = 0) {
  const v = useSharedValue(0);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
  }, []);
  useEffect(() => {
    v.value = reduce ? 1 : withDelay(delay, withTiming(1, { duration: 280 }));
  }, [reduce, delay, v]);
  return useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: (1 - v.value) * 10 }],
  }));
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 3: Apply on Home** — wrap the hero and stat strip in `Animated.View` using `useReveal(0)` and `useReveal(80)` for a staggered entrance.

- [ ] **Step 4: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 5: Commit**

```bash
git add hooks/useReveal.ts "app/(tabs)/index.tsx"
git commit -m "feat(motion): reduced-motion-aware staggered reveal on home"
```

### Task 5.2: Press-parallax on the 3D car

**Files:**
- Modify: `components/CarModel3D.tsx`

- [ ] **Step 1: Add a press/drag rotation offset**

Wrap the `Canvas` in a `GestureDetector` (`react-native-gesture-handler`, already a dependency) with a `Gesture.Pan()` that writes a shared value; feed a small clamped offset into `ref.current.rotation.y` inside `useFrame` (add to the existing sway). Clamp to ±0.5 rad and ease back to center on release. If reduced motion is enabled (check once with `AccessibilityInfo.isReduceMotionEnabled()`), disable both float and parallax.

- [ ] **Step 2: Type-check + web export**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: clean.

- [ ] **Step 3: Manual check** — `npx expo start`, open Home, drag the car; it rotates and eases back.

- [ ] **Step 4: Commit**

```bash
git add components/CarModel3D.tsx
git commit -m "feat(3d): press/drag parallax with reduced-motion guard"
```

### Task 5.3: Contrast + light-literal audit

**Files:**
- Read-only audit across `app/` and `components/`

- [ ] **Step 1: Confirm no light-mode literals remain anywhere**

Run: `grep -rniE "#fff7ed|#ea580c|#1d4ed8|#0f172a|#64748b|plusjakarta" app components constants`
Expected: no matches (except font-package removal already done).

- [ ] **Step 2: Spot-check contrast** — verify body text uses `colors.text` (`#EEF2F7`) or `colors.textMuted` (`#8A95A3`) on the dark canvas; `colors.textFaint` only on non-essential labels. Both pass 4.5:1 on `#06080B`.

- [ ] **Step 3: Fix any stragglers found, then commit (if changes)**

```bash
git add -A
git commit -m "fix: remove remaining light-mode literals, contrast audit"
```

### Task 5.4: Full verification + README update

**Files:**
- Modify: `README.md` (Design system section)

- [ ] **Step 1: Run the complete verification suite**

Run:
```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```
Expected: all three clean.

- [ ] **Step 2: Manual visual pass** — `npx expo start`; open every route (onboarding, login, signup, home, plans, add-car, history, profile, cleaning-status, rating, complaint, photos, notifications, schedule). Confirm dark background, cyan accents, glass cards, readable silver text, working 3D car on native and SVG fallback on web.

- [ ] **Step 3: Update README design-system section**

Replace the "Saffron & Trust" description in `README.md` with the dark automotive system (black + cyan + silver, Sora/Inter, glassmorphism, 3D car hero). Remove "dark mode" from the Phase-2 out-of-scope list.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: update README for dark automotive design system"
```

---

## Self-Review Notes

- **Spec coverage:** tokens (Task 1.1), fonts (0.1/1.2), all components (2.1–2.7), 3D car + fallback (0.2/0.3/3.1–3.3), CRED layout on all 17 routes (4.1–4.7), motion + reduced-motion (5.1/5.2), a11y/contrast (5.3), verification (5.4). All spec sections mapped.
- **Naming consistency:** `CarHero` (wrapper) → `CarModel3D` (native) / `CarSilhouette` (fallback); tokens `colors.glass`, `colors.border`, `colors.strokeStrong`, `shadow.glow`, `fonts.headingBold` used consistently across tasks.
- **Risk gate:** Task 0.3 spike gates Phase 3; if it fails, `CarHero` returns `CarSilhouette` everywhere and the app still ships fully styled.
