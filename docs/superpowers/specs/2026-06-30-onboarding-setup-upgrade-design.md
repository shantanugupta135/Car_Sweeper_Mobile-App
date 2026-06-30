# Design Spec: Premium Onboarding and Setup Flow Upgrade

We will redesign the onboarding slide presentation and setup (profile completion) flows to match industry-standard, high-conversion mobile layouts.

---

## Proposed Changes

### 1. Onboarding Screen (`app/onboarding.tsx`)
* **Background glows**: Introduce absolute positioned backdrop circles with blur/glow filters.
* **Animated indicators**: Use Reanimated scroll position (`scrollX`) to smoothly morph page dots between circle and pill shapes, and transition their colors.

### 2. Onboarding Slide Component (`components/OnboardingSlide.tsx`)
* **Abstract Graphics**: Replace simple icon circles with beautifully laid-out abstract vector/icon cards representing verified badges, live routes, and morning shine.

### 3. Setup Screen (`app/(setup)/index.tsx`)
* **Step Progress Bar**: Render a progress bar tracking Step 1 of 2 (50% fill) and Step 2 of 2 (100% fill).
* **Vehicle Selector**: Render Hatchback, Sedan, and SUV selector cards with corresponding outline icons.
* **License-Plate Input**: Style the Registration Number input container to look like a physical license plate (blue left border region and bold monospaced input styling).

---

## Verification Plan

* **Visual Check**:
  * Launch the app in the simulator and verify the onboarding layout: swiping between slides should smoothly morph indicator dot widths/colors, and the abstract graphic cards should look polished.
  * Advance to the Complete Profile screen: verify the Step progress bar fills correctly. 
  * Go to Step 2: verify the license plate input and vehicle selector cards select, highlight, and submit without issues.
* **TypeScript & Lint Verification**:
  * Run `npx tsc --noEmit` and `npm run lint` to ensure zero compile or syntax warnings.
