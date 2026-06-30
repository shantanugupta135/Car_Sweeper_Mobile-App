# Design Spec: Application Localization (i18next)

We will integrate `i18next` and `react-i18next` to implement scalable English and Hindi translation support across the application.

---

## Proposed Changes

### 1. New Dependency Integration
* Install `i18next` and `react-i18next` packages.

### 2. Localization Configuration (`services/i18n.ts`)
* Define standard translation dictionaries for:
  - English (`en`)
  - Hindi (`hi`)
* Export an initialization setup function that restores the user's manual language selection from `AsyncStorage`.

### 3. Role-Based Auto-Detection (`app/_layout.tsx`)
* Add a `useEffect` watcher in the root layout.
* If a user logs in and no custom language key exists in `AsyncStorage`, default to `'hi'` for cleaners and `'en'` for owners, and persist this choice.

### 4. Translation Key Integration
* Update screen headers, text inputs, buttons, and tab bar labels in both the owner and cleaner flows to use the `useTranslation` hook's `t()` function.

### 5. Settings Selection Component
* Embed a dual language toggle (English / हिंदी) in:
  - [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx) (Owner Profile)
  - [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx) (Cleaner Profile)

---

## Verification Plan

* **Role Initialization Check**:
  - Clear app data or sign out.
  - Log in as a Cleaner. Verify that the app's headings, tabs, and texts are rendered in Hindi by default.
  - Log in as an Owner. Verify that the app's screens are in English by default.
* **Toggle Verification**:
  - Go to the Profile screen and switch the language. Verify that all translations immediately refresh without requiring a restart, and that restarting the app remembers the chosen language.
* **Checks**:
  - Run typecheck and linter suites to ensure clean code execution.
