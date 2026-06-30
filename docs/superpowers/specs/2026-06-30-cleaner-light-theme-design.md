# Spec: Cleaner Flow Light Theme Redesign

Redesigning the cleaner flow screens to use a high-contrast light theme, optimized for budget LCD screens and dim basement environments, while preserving the dark theme of the car owner flow.

## Requirements & Constraints

1. **High Contrast**: Primary dark text on off-white/light-grey surfaces to ensure high legibility under poor basement lighting.
2. **Core Theme Preservation**: The green primary brand colors, typography, border-radii, and layout structures remain intact.
3. **Owner Flow Isolation**: The car owner flow (`(tabs)/*`, `cleaning-status.tsx`, etc.) must remain styled in the dark green/black theme.

---

## Proposed Changes

### Component 1: Theme Tokens (`constants/theme.ts`)
We will export a new `lightColors`, `lightGradients`, and `lightShadow` configuration from `constants/theme.ts` alongside the existing dark-mode tokens.

#### New Color Mappings (`lightColors`):
* `background`: `#F4F7F5` (Cool mint-grey background)
* `canvas2`: `#EAEFEA` (Slightly darker grey-green for wells/borders)
* `surface` / `card` / `glass`: `#FFFFFF` (White card surface)
* `surfaceAlt` / `glassStrong`: `#EBF0EC` (Alternate unselected chip backgrounds)
* `surfaceHigh`: `#DCE4DF` (Pressed/hover elements)
* `text`: `#111813` (Deep forest-charcoal text, >7:1 WCAG contrast)
* `textMuted`: `#506254` (Highly readable sub-label grey)
* `textFaint`: `#9CAF9F`
* `primary` / `success`: `#1E7A32` (Higher-contrast forest green)
* `primarySoft` / `successSoft`: `#EAF5EC`
* `accent`: `#2E9E44`
* `accentSoft`: `rgba(46,158,68,0.08)`
* `success`: `#1E7A32`
* `successSoft`: `#EAF5EC`
* `warning`: `#A35200` (High contrast orange/amber)
* `warningSoft`: `#FFF3E0`
* `danger`: `#C92A2A` (Crimson red)
* `dangerSoft`: `#FFEBEB`
* `border`: `#D2DDD5` (Solid gray border)
* `borderWarm`: `rgba(46,158,68,0.2)`
* `strokeStrong`: `rgba(46,158,68,0.15)`

#### New Shadow Mappings (`lightShadow`):
* `card`: Softer shadow values suitable for white surfaces (`shadowColor: '#000000'`, `opacity: 0.06`, `radius: 12`, `elevation: 4`).
* `glow`: Subtle brand-tinted glow (`shadowColor: lightColors.primary`, `opacity: 0.12`, `radius: 10`).

---

### Component 2: Shared Containers (`components/Screen.tsx` & `components/AppHeader.tsx`)
We will update these components to accept a `theme?: 'dark' | 'light'` prop (defaulting to `'dark'`). 
When `theme === 'light'`, they will override their static colors with the new light tokens dynamically.

* **`Screen.tsx`**: Override outer container background color and the decorative gradient glow.
* **`AppHeader.tsx`**: Override back button border/background, header title/subtitle colors, and icon tint.

---

### Component 3: Cleaner Screens (`app/(cleaner-tabs)/index.tsx` & `app/job/[id].tsx`)
* Replace the import:
  `import { colors, ... } from '@/constants/theme';`
  with:
  `import { lightColors as colors, ... } from '@/constants/theme';`
* Update `<Screen>` and `<AppHeader>` components in these files to pass `theme="light"`.
* In `app/job/[id].tsx`, update the custom shadows/glows (`shadow.card` / `shadow.glow` in stylesheet) to `lightShadow.card` / `lightShadow.glow`.

---

## Verification Plan

### Automated Checks
* Run `npx tsc --noEmit` to verify type-safety of added props and color imports.

### Manual Verification
* Deploy to simulator or physical device.
* Verify that the cleaner tabs dashboard, task list, and job detail page display in the new bright light-mint and white design.
* Verify that owner screens (home, live status, schedule) remain in the cinematic dark-green theme.
