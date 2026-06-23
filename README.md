# CarsGlow

Daily doorstep car-cleaning subscription app for Indian apartment-society car owners. React Native (Expo 54) mobile app, currently **UI-only with a typed mock data layer** that a real backend can drop into without touching screen code.

## Get started

```bash
npm install
npx expo start
```

Then press `w` (web), `a` (Android emulator), `i` (iOS simulator), or scan the QR with **Expo Go**.

**Login:** any email + a password of 6+ characters succeeds (mock auth). On first launch you'll see a 3-slide onboarding carousel before login.

## What's here

| Area | Screens |
|---|---|
| Onboarding & auth | onboarding carousel, login, signup |
| Tabs | Home dashboard, Plans, Add-vehicle wizard (center FAB), History, Profile |
| Pushed screens | Cleaning status (live), Rating, Complaint, Before/after Photos, Notifications, Schedule & Pause |

Features beyond a basic dashboard: live cleaning progress ring, multi-vehicle support with a switcher, before/after wash photos, a notifications center, and vacation-mode pause/reschedule.

## Architecture

**Two-tier file-based routing (expo-router)** — see `app/_layout.tsx`. Auth state gates the route tree: unauthenticated users get `onboarding` + `(auth)`; authenticated users get `(tabs)` + the detail stack. `app/index.tsx` is the cold-start redirect gate (onboarded flag + session).

**Backend-ready data layer** — this is the important part:

```
types/api.ts          Data contracts (the single source of truth for shapes)
services/contracts.ts  Service interfaces (AuthService, VehicleService, …)
services/index.ts      Factory — selects implementation via EXPO_PUBLIC_API_MODE
services/mock/         Mock implementation: seed data + AsyncStorage + simulated latency
hooks/useApi.ts        Generic { data, loading, error, refetch } fetch hook
```

UI code imports **only** from `@/services` and `@/types/api` — never from `services/mock/*`. Every service method returns `Promise<ApiResult<T>>` (a `{ data }` | `{ error }` discriminated union).

### Swapping in a real backend

1. Implement the interfaces in `services/contracts.ts` with an HTTP client (e.g. a `services/http/` folder).
2. Wire them into `services/index.ts` under the `mode === 'real'` branch.
3. Set `EXPO_PUBLIC_API_MODE=real` (defaults to `mock` when unset).

No screen or component changes required — the contract is the seam. The `User` type also carries a `role` field (`owner | cleaner | society_admin`) reserved for future cleaner/society-admin apps; only `owner` logs in today.

## Design system

Dark theme — **Forest Green + Summer Green + Amber**, Uber/CRED-inspired. Deep canvas `#0F1511`, primary signal `#2E9E44`, summer-green accent `#7ED37F`, with **solid defined surfaces** (`#182019`) and crisp hairline borders — readable, high-contrast cards rather than washed-out glass. Focal cards use a green hero gradient with a soft glow. All colors, fonts, radii, shadows, and status/tone metadata live in `constants/theme.ts`; screens use no hardcoded hex. Typography is **Sora** (geometric, Tesla-flavor headings) + **Inter** (body, tabular numerals); icons are MaterialCommunityIcons only.

Layout language is CRED-inspired: one focal element per screen, plain-language status statements, generous spacing. The Home hero focal element is a live **health/progress ring** (green), not a decorative image. Micro-animations (staggered entrance reveals, animated rings, press feedback) respect `prefers-reduced-motion` via `AccessibilityInfo`.

## Verification

No automated test runner (UI + mocks). The checks used:

```bash
npx tsc --noEmit          # type-check — must be clean
npx expo lint             # lint — must be clean
npx expo export --platform web   # bundles every route; catches runtime/import errors
```

## Out of scope (Phase 2)

Real backend, payments/billing, refer & earn, add-on service booking, push notifications, GPS tracking, real photo upload, Hindi/i18n, light mode, and the cleaner/society-admin experiences. See `docs/superpowers/specs/` for the full design spec and `docs/superpowers/plans/` for the implementation plan.
