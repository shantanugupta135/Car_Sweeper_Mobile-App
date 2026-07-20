# Interior Cleaning Day Customization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a feature allowing Premium and Elite plan consumers to select their weekly interior cleaning day, handling month-over-month transitions where the choice is saved as pending if an interior wash has already occurred during the current month.

**Architecture:** We will add `interior_clean_day` and `pending_interior_clean_day` to the `schedules` table. When updating the schedule, the service layer will check for completed interior cleans (`type IN ('Interior Clean', 'Full Service')`) in the current month using the `service_records` table to determine whether the change is applied immediately or saved as pending for next month.

**Tech Stack:** React Native, Expo, Supabase, PostgreSQL, i18next

## Global Constraints

* Only Premium and Elite subscription plans support choosing an interior cleaning day.
* If a clean has already occurred this month, changes take effect on the 1st of next month.
* Default interior clean day is Sunday.

---

### Task 1: Database Migration Schema

**Files:**
- Create: `supabase/migrations/20260720010000_interior_clean_days.sql`

**Interfaces:**
- Produces: `interior_clean_day` and `pending_interior_clean_day` columns in the `schedules` table.

- [ ] **Step 1: Create the SQL migration file**

Write the SQL to add the columns to the `schedules` table with check constraints and defaults:

```sql
-- Create migration file
ALTER TABLE schedules
ADD COLUMN interior_clean_day TEXT CHECK (interior_clean_day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')) DEFAULT 'Sunday',
ADD COLUMN pending_interior_clean_day TEXT CHECK (pending_interior_clean_day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'));
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/20260720010000_interior_clean_days.sql
git commit -m "migration: add interior cleaning day columns to schedules"
```

---

### Task 2: API Types and Service Contracts

**Files:**
- Modify: `types/api.ts`
- Modify: `services/contracts.ts`

**Interfaces:**
- Produces: Updated `ScheduleState` type and `ScheduleService` interface with `updateInteriorDay`.

- [ ] **Step 1: Update ScheduleState in `types/api.ts`**

Open [types/api.ts](file:///d:/carSweeper/sweeper-clean-expoapp/types/api.ts) and add the new fields to `ScheduleState`:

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

- [ ] **Step 2: Update ScheduleService in `services/contracts.ts`**

Open [services/contracts.ts](file:///d:/carSweeper/sweeper-clean-expoapp/services/contracts.ts) and add the new method to the `ScheduleService` interface:

```typescript
export interface ScheduleService {
  get(): Promise<ApiResult<ScheduleState>>;
  pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>>;
  resume(): Promise<ApiResult<ScheduleState>>;
  setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>>;
  updateInteriorDay(day: string): Promise<ApiResult<ScheduleState>>;
}
```

- [ ] **Step 3: Commit**

```bash
git add types/api.ts services/contracts.ts
git commit -m "feat: add interior clean day type definitions and contracts"
```

---

### Task 3: Localization Keys

**Files:**
- Modify: `services/i18n.ts`

**Interfaces:**
- Produces: Translation resources in English (`en`) and Hindi (`hi`).

- [ ] **Step 1: Add translation keys**

Open [services/i18n.ts](file:///d:/carSweeper/sweeper-clean-expoapp/services/i18n.ts) and add the translations under the `schedule` namespace for both `en` and `hi`:

In English (`en`):
```typescript
      schedule: {
        title: 'Schedule & Pause',
        subtitle: 'Control when we clean',
        preferredSlot: 'Preferred time slot',
        vacationMode: 'Vacation mode',
        servicePaused: 'Service paused',
        pausedBanner: 'Service paused — tap to manage',
        pauseBtn: 'Pause Service',
        resumeBtn: 'Resume Service',
        confirmPauseTitle: 'Pause service?',
        confirmPauseMsg: 'Cleaning will be paused until {{date}}.',
        confirmResumeTitle: 'Resume service?',
        confirmResumeMsg: 'Daily cleaning will restart from tomorrow morning.',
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
          Sunday: 'Sunday',
        }
      }
```

In Hindi (`hi`):
```typescript
      schedule: {
        title: 'शेड्यूल और रोकें',
        subtitle: 'नियंत्रित करें कि हम कब सफाई करते हैं',
        preferredSlot: 'पसंदीदा समय स्लॉट',
        vacationMode: 'छुट्टी मोड',
        servicePaused: 'सेवा रुकी हुई है',
        pausedBanner: 'सेवा रुकी हुई है — प्रबंधित करने के लिए टैप करें',
        pauseBtn: 'सेवा रोकें',
        resumeBtn: 'सेवा फिर से शुरू करें',
        confirmPauseTitle: 'सेवा रोकें?',
        confirmPauseMsg: 'सफाई {{date}} तक रोक दी जाएगी।',
        confirmResumeTitle: 'सेवा फिर से शुरू करें?',
        confirmResumeMsg: 'दैनिक सफाई कल सुबह से फिर से शुरू हो जाएगी।',
        interiorCleanDay: 'इंटीरियर सफाई का दिन',
        interiorCleanDaySubtitle: 'चुनें कि सप्ताह के किस दिन इंटीरियर की सफाई करानी है',
        pendingNotice: 'इस महीने एक इंटीरियर सफाई पहले ही हो चुकी है। आपकी नई पसंद ({{day}}) अगले महीने की 1 तारीख से प्रभावी होगी।',
        confirmChangeTitle: 'सफाई का दिन बदलें?',
        confirmChangeMsg: 'क्या आप अपने साप्ताहिक इंटीरियर सफाई के दिन को {{day}} में बदलना चाहते हैं?',
        days: {
          Monday: 'सोमवार',
          Tuesday: 'मंगलवार',
          Wednesday: 'बुधवार',
          Thursday: 'गुरुवार',
          Friday: 'शुक्रवार',
          Saturday: 'शनिवार',
          Sunday: 'रविवार',
        }
      }
```

- [ ] **Step 2: Commit**

```bash
git add services/i18n.ts
git commit -m "feat: add schedule translations for interior cleaning day"
```

---

### Task 4: Mock Service Logic Implementation

**Files:**
- Modify: `services/mock/seed.ts`
- Modify: `services/mock/services.ts`

**Interfaces:**
- Consumes: Updated `ScheduleState` model.
- Produces: Mock schedule operations with month-over-month promotion and interior wash completion checks.

- [ ] **Step 1: Seed default values**

Open [services/mock/seed.ts](file:///d:/carSweeper/sweeper-clean-expoapp/services/mock/seed.ts) and add the defaults to `seedSchedule`:

```typescript
export const seedSchedule: ScheduleState = {
  preferredSlot: '6-8 AM',
  isPaused: false,
  interiorCleanDay: 'Sunday',
  pendingInteriorCleanDay: null,
};
```

- [ ] **Step 2: Implement mock logic for get() and updateInteriorDay()**

Open [services/mock/services.ts](file:///d:/carSweeper/sweeper-clean-expoapp/services/mock/services.ts) and update the `mockScheduleService`:

1. Update `get()`:
```typescript
  async get() {
    await delay();
    const db = await getDb();
    
    // Promote pending interior clean day if we are in a new calendar month
    const now = new Date();
    const currentMonthStr = now.toISOString().slice(0, 7); // YYYY-MM
    const lastUpdatedRaw = await AsyncStorage.getItem('carsglow_schedule_last_updated_month');
    
    if (db.schedule.pendingInteriorCleanDay && lastUpdatedRaw && lastUpdatedRaw !== currentMonthStr) {
      await mutateDb((d) => {
        d.schedule.interiorCleanDay = d.schedule.pendingInteriorCleanDay;
        d.schedule.pendingInteriorCleanDay = null;
      });
      await AsyncStorage.setItem('carsglow_schedule_last_updated_month', currentMonthStr);
    } else if (!lastUpdatedRaw) {
      await AsyncStorage.setItem('carsglow_schedule_last_updated_month', currentMonthStr);
    }
    
    return ok(db.schedule);
  },
```

2. Add `updateInteriorDay()`:
```typescript
  async updateInteriorDay(day) {
    await delay();
    const db = await getDb();
    
    // Check if an interior wash already occurred this month
    const now = new Date();
    const currentMonthPrefix = now.toISOString().slice(0, 7); // YYYY-MM
    
    const interiorCleanCompletedThisMonth = db.history.some(
      (record) =>
        record.status === 'completed' &&
        (record.type === 'Interior Clean' || record.type === 'Full Service') &&
        record.dateIso.startsWith(currentMonthPrefix)
    );
    
    await mutateDb((d) => {
      if (interiorCleanCompletedThisMonth) {
        d.schedule.pendingInteriorCleanDay = day;
      } else {
        d.schedule.interiorCleanDay = day;
        d.schedule.pendingInteriorCleanDay = null;
      }
    });
    
    // Store current month as last updated month
    await AsyncStorage.setItem('carsglow_schedule_last_updated_month', currentMonthPrefix);
    
    return ok(db.schedule);
  },
```

- [ ] **Step 3: Commit**

```bash
git add services/mock/seed.ts services/mock/services.ts
git commit -m "feat: implement mock schedule service logic for interior day selection"
```

---

### Task 5: Supabase Service Logic Implementation

**Files:**
- Modify: `services/supabase/schedule.ts`

**Interfaces:**
- Consumes: Supabase database and current session context.
- Produces: Supabase schedule service operations.

- [ ] **Step 1: Implement get() and updateInteriorDay() in `services/supabase/schedule.ts`**

Open [services/supabase/schedule.ts](file:///d:/carSweeper/sweeper-clean-expoapp/services/supabase/schedule.ts). 
Update `get()` and add `updateInteriorDay(day)`:

```typescript
  async get(): Promise<ApiResult<ScheduleState>> {
    const { data, error } = await supabase.from('schedules').select('*').maybeSingle();
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    if (!data) return { data: { preferredSlot: '6-8 AM', isPaused: false, interiorCleanDay: 'Sunday', pendingInteriorCleanDay: null } };
    
    let activeDay = data.interior_clean_day;
    let pendingDay = data.pending_interior_clean_day;
    
    // Perform self-healing check to promote pending day
    const updatedAt = new Date(data.updated_at || new Date());
    const now = new Date();
    if (pendingDay && (updatedAt.getMonth() !== now.getMonth() || updatedAt.getFullYear() !== now.getFullYear())) {
      const { data: updatedData, error: updateError } = await supabase
        .from('schedules')
        .update({
          interior_clean_day: pendingDay,
          pending_interior_clean_day: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', data.id)
        .select()
        .single();
        
      if (!updateError && updatedData) {
        activeDay = updatedData.interior_clean_day;
        pendingDay = updatedData.pending_interior_clean_day;
      }
    }

    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        pausedFromIso: data.paused_from_iso,
        pausedUntilIso: data.paused_until_iso,
        isPaused: data.is_paused,
        interiorCleanDay: activeDay,
        pendingInteriorCleanDay: pendingDay
      }
    };
  },
```

```typescript
  async updateInteriorDay(day: string): Promise<ApiResult<ScheduleState>> {
    // 1. Fetch current schedule to find vehicle_id
    const { data: schedule, error: fetchError } = await supabase.from('schedules').select('*').maybeSingle();
    if (fetchError || !schedule) {
      return { error: { code: 'DB_ERROR', message: fetchError?.message || 'Schedule not found' } };
    }

    // 2. Check if an interior wash has already occurred this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    const startOfMonthIso = startOfMonth.toISOString().slice(0, 10);

    const { count, error: countError } = await supabase
      .from('service_records')
      .select('*', { count: 'exact', head: true })
      .eq('vehicle_id', schedule.vehicle_id)
      .eq('status', 'completed')
      .in('type', ['Interior Clean', 'Full Service'])
      .gte('date_iso', startOfMonthIso);

    if (countError) {
      return { error: { code: 'DB_ERROR', message: countError.message } };
    }

    const washOccurred = count !== null && count > 0;

    // 3. Update active day or pending day based on whether a wash occurred
    const updates: any = {
      updated_at: new Date().toISOString()
    };

    if (washOccurred) {
      updates.pending_interior_clean_day = day;
    } else {
      updates.interior_clean_day = day;
      updates.pending_interior_clean_day = null;
    }

    const { data: updatedSchedule, error: updateError } = await supabase
      .from('schedules')
      .update(updates)
      .eq('id', schedule.id)
      .select()
      .single();

    if (updateError || !updatedSchedule) {
      return { error: { code: 'DB_ERROR', message: updateError?.message || 'Failed to update schedule' } };
    }

    return {
      data: {
        preferredSlot: updatedSchedule.preferred_slot as TimeSlot,
        pausedFromIso: updatedSchedule.paused_from_iso,
        pausedUntilIso: updatedSchedule.paused_until_iso,
        isPaused: updatedSchedule.is_paused,
        interiorCleanDay: updatedSchedule.interior_clean_day,
        pendingInteriorCleanDay: updatedSchedule.pending_interior_clean_day
      }
    };
  }
```

- [ ] **Step 2: Commit**

```bash
git add services/supabase/schedule.ts
git commit -m "feat: implement Supabase schedule service logic for interior day selection"
```

---

### Task 6: UI Implementation

**Files:**
- Modify: `app/schedule.tsx`

**Interfaces:**
- Consumes: `scheduleService` and `subscriptionService`.

- [ ] **Step 1: Update Schedule page UI and handler**

Open [app/schedule.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/schedule.tsx).
Implement the new layout, fetching active subscription on mount and displaying the interior clean day selector:

```typescript
import React, { useState, useEffect } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { SlotPicker } from '@/components/SlotPicker';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { scheduleService, subscriptionService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';
import type { TimeSlot, UserSubscription } from '@/types/api';

const PAUSE_PRESETS = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEEKDAY_ABBRS: Record<string, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function Schedule() {
  const { t } = useTranslation();
  const schedule = useApi(() => scheduleService.get());
  const subscription = useApi(() => subscriptionService.getCurrent());
  const [pauseDays, setPauseDays] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const setSlot = async (slot: TimeSlot) => {
    setBusy(true);
    await scheduleService.setPreferredSlot(slot);
    await schedule.refetch();
    setBusy(false);
  };

  const selectDay = async (day: string) => {
    Alert.alert(
      t('schedule.confirmChangeTitle'),
      t('schedule.confirmChangeMsg', { day: t(`schedule.days.${day}`) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.done'),
          onPress: async () => {
            setBusy(true);
            const res = await scheduleService.updateInteriorDay(day);
            if (res.error) {
              Alert.alert('Error', res.error.message);
            } else {
              await schedule.refetch();
            }
            setBusy(false);
          },
        },
      ]
    );
  };

  const pause = () => {
    if (pauseDays === null) return;
    Alert.alert(t('schedule.confirmPauseTitle'), t('schedule.confirmPauseMsg', { date: isoInDays(pauseDays) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: 'Pause',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          await scheduleService.pause(isoInDays(0), isoInDays(pauseDays));
          await schedule.refetch();
          setPauseDays(null);
          setBusy(false);
        },
      },
    ]);
  };

  const resume = () => {
    Alert.alert(t('schedule.confirmResumeTitle'), t('schedule.confirmResumeMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: 'Resume',
        onPress: async () => {
          setBusy(true);
          await scheduleService.resume();
          await schedule.refetch();
          setBusy(false);
        },
      },
    ]);
  };

  // Determine if active subscription supports interior wash (Premium or Elite)
  const supportsInterior =
    subscription.data?.active &&
    (subscription.data?.planId === 'premium' || subscription.data?.planId === 'elite');

  const loading = schedule.loading || subscription.loading;
  const error = schedule.error || subscription.error;

  return (
    <Screen>
      <AppHeader title={t('schedule.title')} subtitle={t('schedule.subtitle')} />

      {loading ? (
        <>
          <Skeleton height={120} />
          <Skeleton height={160} />
          <Skeleton height={140} />
        </>
      ) : error ? (
        <EmptyState icon="wifi-off" title={t('liveStatus.errLoadStatus')} message={error} actionLabel={t('common.retry')} onAction={() => { schedule.refetch(); subscription.refetch(); }} />
      ) : schedule.data ? (
        <>
          <Text style={styles.sectionTitle}>{t('schedule.preferredSlot')}</Text>
          <SlotPicker value={schedule.data.preferredSlot} onChange={setSlot} />

          {supportsInterior && (
            <>
              <Text style={[styles.sectionTitle, styles.sectionGap]}>{t('schedule.interiorCleanDay')}</Text>
              <Card>
                <Text style={styles.cardSubtitle}>{t('schedule.interiorCleanDaySubtitle')}</Text>
                <View style={styles.daysRow}>
                  {WEEKDAYS.map((day) => {
                    const isActive = schedule.data.interiorCleanDay === day;
                    const isPending = schedule.data.pendingInteriorCleanDay === day;
                    const isSelected = isActive || isPending;
                    const abbr = WEEKDAY_ABBRS[day];

                    return (
                      <Pressable
                        key={day}
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${day}`}
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => selectDay(day)}
                        disabled={busy}
                        style={[
                          styles.dayButton,
                          isActive && styles.dayButtonActive,
                          isPending && styles.dayButtonPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isActive && styles.dayTextActive,
                            isPending && styles.dayTextPending,
                          ]}
                        >
                          {abbr}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {schedule.data.pendingInteriorCleanDay && (
                  <View style={styles.noticeContainer}>
                    <MaterialCommunityIcons name="information" size={18} color={colors.info} />
                    <Text style={styles.noticeText}>
                      {t('schedule.pendingNotice', { day: t(`schedule.days.${schedule.data.pendingInteriorCleanDay}`) })}
                    </Text>
                  </View>
                )}
              </Card>
            </>
          )}

          <Text style={[styles.sectionTitle, styles.sectionGap]}>{t('schedule.vacationMode')}</Text>
          {schedule.data.isPaused ? (
            <Card style={styles.pausedCard}>
              <MaterialCommunityIcons name="pause-circle" size={28} color={colors.warning} />
              <View style={styles.pausedBody}>
                <Text style={styles.pausedTitle}>{t('schedule.servicePaused')}</Text>
                <Text style={styles.pausedSub}>
                  {schedule.data.pausedFromIso} → {schedule.data.pausedUntilIso}
                </Text>
              </View>
              <SecondaryButton title={t('schedule.resumeBtn')} onPress={resume} disabled={busy} icon="play" />
            </Card>
          ) : (
            <Card>
              <Text style={styles.pauseHint}>
                Going out of town? Pause daily cleaning and resume any time. Unused days are not billed.
              </Text>
              <View style={styles.presetRow}>
                {PAUSE_PRESETS.map((p) => {
                  const selected = pauseDays === p.days;
                  return (
                    <Pressable
                      key={p.days}
                      accessibilityRole="button"
                      accessibilityLabel={`Pause for ${p.label}`}
                      accessibilityState={{ selected }}
                      onPress={() => setPauseDays(p.days)}
                      style={[styles.preset, selected && styles.presetSelected]}
                    >
                      <Text style={[styles.presetText, selected && styles.presetTextSelected]}>{p.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <PrimaryButton title={t('schedule.pauseBtn')} onPress={pause} disabled={pauseDays === null || busy} icon="pause" />
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  sectionGap: { marginTop: 28 },
  pausedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.warningSoft, borderColor: colors.warningSoft },
  pausedBody: { flex: 1 },
  pausedTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  pausedSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2, fontVariant: ['tabular-nums'] },
  pauseHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, lineHeight: 19, marginBottom: 14 },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  preset: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  presetText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  presetTextSelected: { color: colors.primary },
  cardSubtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginBottom: 16 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4, marginBottom: 12 },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  dayButtonPending: { borderColor: colors.info, backgroundColor: colors.infoSoft },
  dayText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  dayTextActive: { color: colors.primary },
  dayTextPending: { color: colors.info },
  noticeContainer: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.infoSoft,
    borderColor: colors.infoSoft,
    borderWidth: 1,
    padding: 10,
    borderRadius: radius.md,
    marginTop: 8,
  },
  noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.info, lineHeight: 16 },
});
```

- [ ] **Step 2: Commit**

```bash
git add app/schedule.tsx
git commit -m "feat: build interior clean day picker UI on schedule screen"
```
