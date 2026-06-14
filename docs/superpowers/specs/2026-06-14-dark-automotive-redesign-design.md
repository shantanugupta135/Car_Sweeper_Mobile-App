# CarsGlow — Dark Automotive Redesign (Design Spec)

**Date:** 2026-06-14
**Status:** Approved (brainstorming) — pending implementation plan
**Scope:** Full visual re-skin of the entire app (all 17 screens, all 23 components) to a dark, premium automotive aesthetic. Dark-only (no light mode).

## 1. Goal & Direction

Transform CarsGlow from its light "Saffron & Trust" theme into a dark, cinematic, premium automotive experience. Reference points the user specified:

- Dark mode by default (dark-only)
- Black + Cyan + Silver palette
- Tesla-inspired typography (geometric sans)
- Apple-level spacing (generous negative space, breathing room)
- Uber-level simplicity (one focal element per screen, minimal clutter)
- BMW-style automotive visuals / cinematic feel (achieved via gradients, glow, and a 3D car render — **no photography**)
- Glassmorphism cards
- Smooth micro-animations
- **CRED-inspired layout language**: one large focal product render (the car), plain-language status statements, calm single stat strips, heavy black, lots of breathing room.

The app remains UI-only with the existing typed mock data layer. **No changes to `services/`, `types/`, `hooks/`, or `context/AuthContext.tsx` data logic.** This is a presentation-layer redesign.

## 2. Design Tokens — `constants/theme.ts`

The theme file is the single source of truth; all screens already consume semantic tokens. The redesign rewrites the token values and adds a few new tokens. The existing **export shape is preserved** (`colors`, `gradients`, `fonts`, `radius`, `shadow`, `toneColors`, `statusMeta`, `Tone`) so no screen breaks from missing exports.

### Colors

| Token | Old | New |
|---|---|---|
| `background` | `#FFF7ED` | `#06080B` (canvas) |
| `card` | `#FFFFFF` | glass — implemented as translucent fill `rgba(255,255,255,0.05)` over blur |
| `text` | `#0F172A` | `#EEF2F7` (silver high) |
| `textMuted` | `#64748B` | `#8A95A3` (silver muted) |
| `primary` | `#EA580C` | `#22D3EE` (cyan signal) |
| `onPrimary` | `#FFFFFF` | `#04181C` (near-black, for text on cyan fills) |
| `accent` | `#1D4ED8` | `#0EA5C4` (deep cyan) |
| `success` | `#059669` | `#34D399` |
| `warning` | `#D97706` | `#FBBF24` |
| `danger` | `#DC2626` | `#F87171` |
| `border` | `#F1F5F9` | `rgba(255,255,255,0.09)` (hairline stroke) |

**New tokens:**
- `colors.canvas2` `#07090C`, `colors.glass` `rgba(255,255,255,0.05)`, `colors.glassStrong` `rgba(255,255,255,0.07)`, `colors.strokeStrong` `rgba(255,255,255,0.14)`, `colors.textFaint` `#566070`.
- `*Soft` tokens (`primarySoft`, `accentSoft`, etc.) remapped from pastels to dark glow tints (e.g. `cyan 14%` = `rgba(34,211,238,0.14)`, success tint `rgba(52,211,153,0.14)`, etc.) so badge/tile/icon-chip backgrounds read on black.

### Gradients
- `gradients.primary` → `['#0EA5C4', '#22D3EE']` (cyan).
- New `gradients.glow` → radial-style cyan glow values for hero backdrops (RN: implemented via `expo-linear-gradient` layered with a radial PNG/overlay or a `RadialGradient` from `react-native-svg`).

### Typography
- Replace **Plus Jakarta Sans** with **Sora** (headings) + **Inter** (body, tabular numerals).
- `fonts` token keys stay the same (`regular`, `semiBold`, `bold`, `extraBold`) but map to:
  - `regular` → `Inter_400Regular`
  - `semiBold` → `Inter_600SemiBold`
  - `bold` → `Sora_700Bold`
  - `extraBold` → `Sora_800ExtraBold`
  - New: `fonts.heading` → `Sora_600SemiBold`, `fonts.headingBold` → `Sora_700Bold` (so headings vs body are distinguishable where needed).
- Packages: `@expo-google-fonts/sora`, `@expo-google-fonts/inter`. Remove `@expo-google-fonts/plus-jakarta-sans`. Update font loading in `app/_layout.tsx`.

### Radius & Shadow
- `radius`: `sm 10`, `md 16`, `lg 22`, `full 999` (more generous, Apple-level).
- `shadow.card`: deeper ambient dark shadow. New `shadow.glow`: cyan glow shadow token for active/CTA elements.

## 3. Components (all 23 re-skinned)

All components read from tokens, so most update automatically. Targeted hand-work:

- **Card / GradientCard**: glassmorphism via `expo-blur` `BlurView` + translucent fill + hairline stroke + larger radius. GradientCard hero variant uses cyan gradient + glow.
- **Tab bar** (`app/(tabs)/_layout.tsx`): dark floating glass bar, cyan active tint, center add-car FAB with cyan glow.
- **ProgressRing**: cyan stroke + glow, silver track.
- **Badge, StatTile, PlanCard, SelectCard, StepIndicator, TimelineStep, StarRating, Skeleton, SlotPicker, TextField, PrimaryButton, SecondaryButton, EmptyState, NotificationBell/Row, OnboardingSlide, PhotoComparePair, VehicleSwitcher, AppHeader, Screen**: token-driven re-skin; Skeleton shimmer tuned for dark; TextField dark glass input with cyan focus ring.

## 4. The 3D Car Hero (new, isolated)

- **New `components/CarModel3D.tsx`** — real-time 3D using `@react-three/fiber/native` + `expo-gl` + `three`.
  - Renders one **CC0-licensed low-poly car `.glb`** bundled in `assets/3d/` (sourced from a CC0 source such as Khronos sample models / Poly Pizza CC0 / CC0 Sketchfab; license file recorded in `assets/3d/`).
  - Transparent GL canvas; cyan rim + key lighting; body material **tintable per vehicle** (single model reused, recolored — not multiple models).
  - Motion: idle float (subtle `useFrame` Y-bob) + press/drag parallax rotation. **No gyro.**
  - Loaded via `expo-asset` + three `GLTFLoader` (avoid drei/native loader quirks).
- **New `components/CarHero.tsx`** — wrapper that renders `CarModel3D` on native, and a **refined `react-native-svg` car render fallback** on web or when GL is unavailable. Guarantees `expo export web` continues to build.
- Used on: Home hero, Cleaning Status (optional), and as a smaller motif where useful.
- **Version pinning:** `@react-three/fiber@^9` (React 19 support), compatible `three`, `expo-gl`. Exact versions resolved during implementation.

## 5. Layout Language (CRED-inspired) — applied to all screens

- One focal element per screen.
- Plain-language status statements (e.g. "Your Model Y is being cleaned right now.") in large Sora.
- Calm single stat strip instead of busy 2×2 grids where appropriate.
- Generous negative space; small-caps faint section labels.
- Hero treatment on: Home, Cleaning Status, Onboarding, Login, Plans. Remaining screens (signup, history, profile, add-car, complaint, photos, rating, schedule, notifications) get the token + layout-rhythm treatment.

## 6. Motion & Polish

- Reanimated (already a dependency) micro-animations: staggered card reveals, pressable scale + cyan glow on tap, progress ring fill, smooth tab transitions.
- Timing 150–300ms.
- Respect reduced motion via `AccessibilityInfo.isReduceMotionEnabled()` (and disable idle float / parallax when enabled).

## 7. Accessibility

- Re-verify contrast: cyan-on-black and silver text ≥ 4.5:1 for body text (high silver `#EEF2F7` and muted `#8A95A3` pass on `#06080B`; faint `#566070` reserved for non-essential labels only).
- Status never conveyed by color alone (icons + labels retained).
- Focus/hover states keep visible cyan ring.
- Touch targets ≥ 44px maintained.

## 8. Out of Scope

- No data-layer changes (`services/`, `types/`, `hooks/`, `context` logic).
- No new features/screens — visual redesign only.
- No light mode.
- No real photography.
- No gyro/device-motion.

## 9. Verification

All must pass clean:

```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```

Plus manual visual check of every route on native (and web fallback for the 3D car).

## 10. Key Risks

1. **3D stack on web** — `@react-three/fiber/native` is native-only; web build relies on the SVG fallback in `CarHero`. Mitigated by the fallback wrapper; must confirm `expo export --platform web` passes.
2. **Version compatibility** — r3f/three/expo-gl with React 19 / RN 0.81 / Expo 54. Pin known-good versions; validate on a spike before full rollout.
3. **Performance** — keep the `.glb` low-poly; single light setup; pause the render loop when the hero is off-screen.
4. **Contrast regressions** — audit each screen after re-skin.
