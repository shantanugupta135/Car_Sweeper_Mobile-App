# Design Spec: Interior Cleaning Day Customization

This document details the design for allowing consumers (owners) on Premium or Elite plans to customize the day of the week on which their vehicle's interior is cleaned.

---

## 1. Requirements & Core Business Logic

1. **Subscription Limitations**:
   * Only consumers with subscription plans that feature interior cleaning (Premium Shield, Elite Shield) are allowed to choose an interior cleaning day.
   * Basic plan users are not allowed to select a day.

2. **Frequency & Timing Constraints**:
   * The selection is limited to **exactly 1 day per week**.
   * The selected day is constant for the entire calendar month.
   * If an interior clean has already been completed in the current calendar month, any change to the day selection will not take effect immediately. Instead, it is saved as a **pending change** that automatically becomes active on the 1st of the next month.
   * If no interior clean has happened yet in the current calendar month, the change applies **immediately** for the rest of the month.

---

## 2. Database Schema Changes

We will introduce two new columns to the `schedules` table in Supabase via a new SQL migration:

```sql
-- migration file: supabase/migrations/20260720010000_interior_clean_days.sql
ALTER TABLE schedules
ADD COLUMN interior_clean_day TEXT CHECK (interior_clean_day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')) DEFAULT 'Sunday',
ADD COLUMN pending_interior_clean_day TEXT CHECK (pending_interior_clean_day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'));
```

### 2.1 Month-over-Month Self-Healing Promotion
To promote pending changes without running heavy cron jobs:
When the schedule is fetched or updated:
* If `pending_interior_clean_day` is not null and the record's `updated_at` (or current system date) is in a new calendar month relative to the last update, we automatically promote `pending_interior_clean_day` to `interior_clean_day` and set `pending_interior_clean_day` to `NULL`.

---

## 3. API & Service Layer Integration

### 3.1 Type Definitions (`types/api.ts`)

We will update the `ScheduleState` model:

```typescript
export interface ScheduleState {
  preferredSlot: TimeSlot;
  pausedFromIso?: string;
  pausedUntilIso?: string;
  isPaused: boolean;
  interiorCleanDay?: string | null;
  pendingInteriorCleanDay?: string | null;
}
```

### 3.2 Service Contracts (`services/contracts.ts`)

We will add a new method to the `ScheduleService` interface:

```typescript
export interface ScheduleService {
  get(): Promise<ApiResult<ScheduleState>>;
  pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>>;
  resume(): Promise<ApiResult<ScheduleState>>;
  setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>>;
  updateInteriorDay(day: string): Promise<ApiResult<ScheduleState>>; // NEW
}
```

### 3.3 Mock Service Implementation (`services/mock/services.ts`)

* **Interior Clean Month Check**:
  To check if an interior wash has already occurred this month, we search the `db.history` array for:
  * `vehicleId` matching the current user's vehicle.
  * `type = 'Interior Clean'` or `type = 'Full Service'` (or any service that contains an interior clean).
  * `status = 'completed'`.
  * `dateIso` matching the current calendar month (e.g. starting with `YYYY-MM`).
* **`updateInteriorDay(day)`**:
  * Perform the check.
  * If a completed wash exists: `db.schedule.pendingInteriorCleanDay = day`.
  * If not: `db.schedule.interiorCleanDay = day` and `db.schedule.pendingInteriorCleanDay = null`.
* **`get()`**:
  * Before returning, check if the current month is different from the last updated month. If a transition occurred, promote the pending day.

### 3.4 Supabase Service Implementation (`services/supabase/schedule.ts`)

* Implement `updateInteriorDay(day)` and `get()` using Supabase JS client logic similar to the mock service.

---

## 4. User Interface Integration (`app/schedule.tsx`)

1. **Information Fetch**:
   * Retrieve schedule using `scheduleService.get()`.
   * Retrieve active subscription using `subscriptionService.getCurrent()`.

2. **Conditional Rendering**:
   * Check if `subscription.active` is true and plan is `premium` or `elite`.
   * If yes, render a card titled **"Interior Cleaning Day"**.
   * If no, hide the card or show a prompt explaining that interior cleaning requires upgrading your plan.

3. **UI Elements**:
   * Standard horizontal selector showing weekdays: `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun` (translating dynamically).
   * Active day highlighted.
   * If `pendingInteriorCleanDay` is present, show a banner under the selector:
     > ℹ️ *An interior clean was already completed this month. Your new preference ({{day}}) will take effect on the 1st of next month.*

4. **Action Confirmation**:
   * Tapping a weekday displays an alert confirmation.
   * On confirmation, invoke `updateInteriorDay(day)`, show success message, and refetch the schedule state.

---

## 5. Localization (`services/i18n.ts`)

Add translations for the new strings under the `schedule` namespace in both English (`en`) and Hindi (`hi`):

```json
schedule: {
  interiorCleanDay: 'Interior cleaning day',
  interiorCleanDaySubtitle: 'Select which day of the week to get your interior cleaned',
  pendingNotice: 'An interior clean has already been done this month. Your new preference ({{day}}) will take effect from the 1st of next month.',
  confirmChangeTitle: 'Change Cleaning Day?',
  confirmChangeMsg: 'Do you want to change your weekly interior clean day to {{day}}?',
  days: {
    Monday: 'Monday',
    Tuesday: 'Tuesday',
    Wednesday: 'Wednesday',
    Thursday: 'Thursday',
    Friday: 'Friday',
    Saturday: 'Saturday',
    Sunday: 'Sunday'
  }
}
```
