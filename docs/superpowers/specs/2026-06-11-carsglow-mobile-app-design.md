# CarsGlow Mobile App — Design Spec

**Date:** 2026-06-11
**Status:** Approved by user
**Source feature reference:** `d:\carSweeper\Car_Sweeper-main` (Next.js web app, "SmartCar Care" / CarsGlow)
**Target:** `d:\carSweeper\sweeper-clean-expoapp` (Expo 54, expo-router 6, React Native 0.81)

## Goal

Rebuild the Expo app to deliver feature parity with the Car_Sweeper web app's authenticated experience, as a UI-only app backed by a typed mock data layer whose contracts a future backend can implement without touching UI code.

## Decisions (user-confirmed)

1. **Entry experience:** 3-slide onboarding carousel (no full landing page port), then login/signup.
2. **Theme:** Light & vibrant, Indian mass-market consumer aesthetic (Swiggy/Paytm/Tata Neu energy) — not the web app's dark glassmorphism.
3. **Brand:** CarsGlow.
4. **Approach:** Clean rebuild on the existing expo-router skeleton. Delete stale `(dashboard)` route group, `app/modal.tsx`, and the broken axios-based auth service. Rewrite all screens/components for the new design system.
5. **Audience:** Consumer (car owner) login only. The `User` contract carries a `role` field (`'owner' | 'cleaner' | 'society_admin'`) so future cleaner/society apps don't break auth — but no UI for other roles in this phase.
6. **Scope additions beyond web parity:** before/after photos gallery, multi-vehicle support, notifications center, pause/vacation mode + reschedule.

## Design System

### Palette — "Saffron & Trust" (light, vibrant)

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#EA580C` | Primary actions, FAB, active tab, hero gradients (with `#F97316`) |
| `onPrimary` | `#FFFFFF` | Text/icons on primary |
| `primarySoft` | `#FFEDD5` | Primary-tinted chips/badges backgrounds |
| `accent` | `#1D4ED8` | Trust/secondary actions, links, info badges |
| `accentSoft` | `#DBEAFE` | Accent-tinted backgrounds |
| `success` | `#059669` | Completed states, streaks |
| `successSoft` | `#D1FAE5` | Success-tinted backgrounds |
| `warning` | `#D97706` | Waiting states |
| `warningSoft` | `#FEF3C7` | Waiting-tinted backgrounds |
| `danger` | `#DC2626` | Errors, missed services, destructive actions |
| `dangerSoft` | `#FEE2E2` | Danger-tinted backgrounds |
| `gold` | `#F59E0B` | Star ratings |
| `background` | `#FFF7ED` | Screen background (warm cream) |
| `card` | `#FFFFFF` | Cards/surfaces |
| `text` | `#0F172A` | Primary text |
| `textMuted` | `#64748B` | Secondary text |
| `border` | `#FED7AA` / `#F1F5F9` | Warm borders on cream / neutral borders on cards |

All foreground/background pairs meet WCAG 4.5:1 for text and 3:1 for large UI glyphs.

### Typography

- **Family:** Plus Jakarta Sans via `@expo-google-fonts/plus-jakarta-sans` + `expo-font` (new dependency).
- **Scale:** 12 / 14 / 16 / 18 / 22 / 28 / 34. Body minimum 14, inputs 16.
- **Weights:** 800 (screen titles, hero numbers), 700 (card titles, buttons), 600 (labels, badges), 400 (body).
- Tabular/monospace styling (`fontVariant: ['tabular-nums']`) for prices, plates, timers.

### Visual style

- Vibrant block-based: white cards (radius 16, soft shadow `shadowOpacity ~0.06`, elevation 2) on warm cream; bold color-soft tiles for stats; saffron gradient (`#EA580C → #F97316`, expo-linear-gradient) for the home hero card and primary buttons.
- Pill badges with `*Soft` backgrounds + strong-color text and a leading icon (color never the only indicator).
- Press feedback: scale 0.97 + opacity, 150ms (Reanimated or `Pressable` style function).
- Micro-animations: 150–300ms, ease-out enter; staggered list entrance (~40ms/item); animated SVG progress ring (`react-native-svg`, already installed).
- Icons: `MaterialCommunityIcons` (`@expo/vector-icons`) exclusively. No emojis.
- Touch targets ≥ 44pt; safe-area aware headers and bottom bar (`react-native-safe-area-context`).

## Navigation (expo-router)

```
app/
  _layout.tsx            Root stack; fonts + AuthProvider + onboarding gate
  index.tsx              Redirect → /onboarding | /(auth)/login | /(tabs)
  onboarding.tsx         3-slide carousel; "Get Started" → login; persisted flag
  (auth)/
    _layout.tsx
    login.tsx
    signup.tsx
  (tabs)/
    _layout.tsx          Custom bottom bar, center FAB
    index.tsx            Home dashboard
    plans.tsx            Subscription plans
    add-car.tsx          Add-vehicle wizard (center FAB target)
    history.tsx          Service history
    profile.tsx          Profile
  cleaning-status.tsx    Stack push (live status detail); param: vehicleId
  rating.tsx             Stack push; param: serviceId
  complaint.tsx          Stack push
  photos.tsx             Stack push (before/after gallery); param: serviceId
  notifications.tsx      Stack push (bell icon in Home header)
  schedule.tsx           Stack push (pause/vacation + reschedule; from Profile and Home)
```

- Tab bar: Home · Plans · [➕ saffron circular FAB, elevated] · History · Profile. White bar, safe-area padded, labels + icons, active = primary.
- Auth gating stays in root `_layout.tsx` driven by `AuthContext` (pattern already present). Onboarding-seen flag in AsyncStorage; shown only before first login.
- **Delete:** `app/(dashboard)/` (entire group), `app/modal.tsx`, template leftovers (`hello-wave`, `parallax-scroll-view`, etc. — anything unused after rebuild).

## Data Layer (backend-ready)

### `types/api.ts` — data contracts (single source of truth)

```ts
User            { id, name, email, phone, role: 'owner'|'cleaner'|'society_admin',
                  avatarInitials, societyId, societyName }
Vehicle         { id, ownerId, name, registrationNumber, type: 'sedan'|'suv'|'hatchback'|'bike',
                  societyName, parkingSlot, healthScore, imageUrl? }
CleaningJob     { id, vehicleId, status: 'waiting'|'cleaning'|'completed',
                  progress (0-100), cleaner: Cleaner, startTime, estimatedEnd,
                  services: string[], steps: CleaningStep[] }
CleaningStep    { label, time, done }
Cleaner         { id, name, rating, phone }
SubscriptionPlan{ id, name, pricePerMonthInr, popular, features: string[] }
UserSubscription{ planId, planName, pricePerMonthInr, active, daysRemaining, features }
ServiceRecord   { id, vehicleId, dateIso, time, type, status: 'completed'|'missed', rating (0-5), cleanerName }
ComplaintIssue  { id, label, icon }
Complaint       { id, issueId, description, vehicleId, createdAtIso, status: 'open'|'resolved' }
RatingSubmission{ serviceId, stars (1-5), tags: string[], comment? }
MonthlyStats    { nextCleanTime, nextCleanDay, avgRating, washesThisMonth, missedThisMonth, streakDays }
WashPhotoSet    { id, serviceId, beforeUrl, afterUrl, takenAtIso }
AppNotification { id, type: 'arrival'|'completed'|'photos'|'billing'|'general',
                  title, body, createdAtIso, read, serviceId? }
ScheduleState   { preferredSlot: '6-8 AM'|'8-10 AM'|'4-6 PM', pausedFromIso?, pausedUntilIso?, isPaused }
ApiResponse<T>  { data: T } | { error: { code: string, message: string } }
```

### Service contracts — `services/contracts.ts`

```ts
AuthService          login(email, password) → Session; signup(...); logout(); restoreSession()
VehicleService       list(); add(input: NewVehicleInput); remove(vehicleId); getSocieties()
CleaningService      getActiveJob(vehicleId)
SubscriptionService  getPlans(); getCurrent(); subscribe(planId)
HistoryService       list(vehicleId?); getPhotos(serviceId)
FeedbackService      getComplaintIssues(); submitComplaint(input); submitRating(input)
StatsService         getMonthlyStats()
NotificationService  list(); markRead(id); markAllRead(); unreadCount()
ScheduleService      get(); pause(fromIso, untilIso); resume(); setPreferredSlot(slot)
```

All methods return `Promise<ApiResponse<T>>`.

### Mock implementation — `services/mock/`

- Seed data ported from web `lib/mock-data.ts`, Indianized (₹499/₹999/₹1499 plans, MH/DL plates, Indian cleaner names, society names).
- Simulated latency 300–600ms per call.
- Mutations (add vehicle, subscribe, rate, complain) persist to AsyncStorage so they survive restarts.
- Auth mock: any email + password ≥ 6 chars succeeds (parity with web); fake token persisted.

### Wiring — `services/index.ts`

Factory exporting service singletons. `EXPO_PUBLIC_API_MODE=mock|real` selects implementation (defaults to `mock` when unset); only `mock` exists now. Real backend later = implement the same interfaces (axios) + flip flag. UI imports only from `services` and `types/api` — never mock files directly.

`context/AuthContext.tsx` is rewritten in TypeScript around `AuthService` (no more direct axios call to a dead URL).

## Screens (feature parity with web app)

| Screen | Content |
|---|---|
| Onboarding | 3 swipeable slides: verified cleaners / live tracking & photos / daily shine plans. Skip + Get Started. Dot indicators. |
| Login / Signup | Brand header, email + password (show/hide toggle), inline validation on blur, loading state on submit, cross-links. Signup: name, email, phone, password. |
| Home | Greeting + notification bell (unread badge) + profile chip; vehicle switcher chips when user has 2+ vehicles; hero card for selected vehicle (saffron gradient: name/plate, live status badge, progress ring, cleaner + ETA → taps to cleaning-status); paused banner (→ schedule) when vacation mode on; 4 stat tiles (next clean, avg rating → history, washes this month, streak); recent activity (last 3 records → history). Empty state when no vehicle: "Add your car" CTA → add-car. |
| Cleaning status | Large animated progress ring (180), status + ETA; cleaner card (initials avatar, rating, call/message buttons — visual only); 5-step timeline (assigned→arrived→cleaning→finishing→completed); before/after photos card → photos screen once job completed. |
| Add car (wizard) | 4 steps with progress indicator: type (sedan/SUV/hatchback/bike cards) → details (registration number, optional name) → location (society picker + parking slot) → confirm summary → submit → success → home. Back per step. Re-enterable any time to add more vehicles. |
| Photos | Before/after gallery for a service: side-by-side pairs with date/type header, full-width tap-to-zoom view. Mock images bundled in assets. |
| Notifications | Reverse-chron list (arrival, completed, photos-ready, billing), unread dot + bold title, tap → relevant screen (status/photos/plans), mark-all-read. Empty state. |
| Schedule | Preferred time-slot picker (6–8 AM / 8–10 AM / 4–6 PM); pause/vacation mode: date-range pick (from/until), active-pause banner with resume button; confirmation dialogs on pause/resume. |
| Plans | 3 plan cards (₹499 Daily / ₹999 Premium "Most Popular" / ₹1499 Elite), feature lists, current-plan state, subscribe CTA with loading + success feedback. |
| History | Records grouped by date; vehicle filter when 2+ vehicles; type, time, cleaner, status badge (completed/missed), star display; per-record actions: rate (if unrated) → rating screen, view photos → photos screen. Empty state. |
| Rating | Service summary, 1–5 star picker (large targets), quick tag chips (e.g. "Sparkling clean", "On time"), optional comment, submit → success → back. |
| Complaint | Issue grid from `ComplaintIssue[]`, description textarea, vehicle context, submit with confirmation → success state. |
| Profile | Avatar + name/email/phone; my vehicles list (cards, + add → add-car, remove with confirm); subscription summary (plan, days remaining → plans); Schedule & Pause row → schedule; menu rows for Help & Support / About (static, non-navigating in this phase); logout (confirm dialog). |

## Error & Empty States

- Every service call renders: loading (skeleton/shimmer blocks, not spinners, for >300ms), error (message + retry button), empty (icon + line + CTA).
- Form errors inline below fields, on blur. Submit buttons disable + show spinner during async.

## Component Inventory (`components/`)

`Screen` (safe-area + bg wrapper), `AppHeader` (back + title), `Card`, `GradientCard`, `PrimaryButton`/`SecondaryButton`, `StatTile`, `Badge` (status pill), `ProgressRing` (SVG, animated), `StepIndicator` (wizard), `TimelineStep`, `StarRating` (display + input modes), `TextField` (label, error, helper), `SelectCard`, `EmptyState`, `Skeleton`, `ListItemCard`, `PlanCard`, `OnboardingSlide`, `VehicleSwitcher` (chips), `PhotoComparePair` (before/after), `NotificationRow`, `SlotPicker`, `NotificationBell` (header icon + unread badge). Existing dark-theme components (GlassCard, GradientBackground, etc.) are replaced and removed.

## Dependencies

- **Add:** `@expo-google-fonts/plus-jakarta-sans`.
- **Remove:** `axios` (no real network in UI-only phase; real impl adds it back), `react-native-linear-gradient` (duplicate of expo-linear-gradient), `react-native-vector-icons` (duplicate of @expo/vector-icons).
- Everything else needed is already installed (reanimated, svg, expo-linear-gradient, expo-blur, async-storage, haptics).

## Verification

No test runner is configured and the deliverable is UI + mocks, so per-task verification is:
1. `npx tsc --noEmit` clean.
2. `npx expo lint` clean.
3. Manual smoke run via `npx expo start` (Expo Go / web): onboarding → signup → add car → home (switch vehicle, bell) → status → photos → notifications → plans → history → rating → complaint → schedule (pause/resume) → profile → logout.

## Out of Scope (Phase 2 candidates)

- Real backend; real push notifications (notifications screen is mock-fed); real photo capture/upload (gallery uses bundled mock images); maps/GPS tracking.
- Payments & billing history (mock invoices, UPI/card methods).
- Refer & earn (referral codes, credits).
- Add-on services booking (one-time deep clean, ceramic coating).
- Streak rewards/gamification beyond the streak stat tile.
- Help & FAQ content screens (Profile rows stay static).
- i18n/Hindi, dark mode, tablet layouts.
- Cleaner and society-admin experiences (the `role` field in `User` reserves space for them).
- Landing-page marketing content beyond the 3 onboarding slides.
