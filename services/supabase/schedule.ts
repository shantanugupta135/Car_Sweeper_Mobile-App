import { supabase } from './client';
import type { ScheduleService } from '../contracts';
import type { ScheduleState, TimeSlot, ApiResult } from '@/types/api';

const DEFAULT_SLOT: TimeSlot = '6-8 AM';
const DEFAULT_INTERIOR_DAY = 'Sunday';

function toState(row: any): ScheduleState {
  return {
    preferredSlot: (row.preferred_slot ?? DEFAULT_SLOT) as TimeSlot,
    pausedFromIso: row.paused_from_iso ?? undefined,
    pausedUntilIso: row.paused_until_iso ?? undefined,
    isPaused: row.is_paused ?? false,
    interiorCleanDay: row.interior_clean_day ?? DEFAULT_INTERIOR_DAY,
    pendingInteriorCleanDay: row.pending_interior_clean_day ?? null,
  };
}

/**
 * The schedule screen is single-vehicle today, so every call operates on the
 * owner's first vehicle. `.limit(1).maybeSingle()` (not `.single()`) so a fresh
 * account without a vehicle gets a clean error instead of a thrown PostgREST
 * "no rows" failure.
 */
async function primaryVehicleId(): Promise<string | null> {
  const { data } = await supabase
    .from('vehicles')
    .select('id')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

/**
 * Read the schedule for a vehicle, creating the default row if absent.
 * All writes go through `onConflict: 'vehicle_id'`; without it Supabase resolves
 * conflicts on the `id` primary key, so an upsert with no id generated a fresh
 * uuid and tripped the unique constraint on vehicle_id every single time.
 */
async function ensureScheduleRow(vehicleId: string) {
  const { data: existing } = await supabase
    .from('schedules')
    .select('*')
    .eq('vehicle_id', vehicleId)
    .maybeSingle();

  if (existing) return existing;

  const { data: created } = await supabase
    .from('schedules')
    .upsert(
      {
        vehicle_id: vehicleId,
        preferred_slot: DEFAULT_SLOT,
        is_paused: false,
        interior_clean_day: DEFAULT_INTERIOR_DAY,
      },
      { onConflict: 'vehicle_id' }
    )
    .select()
    .single();

  return created;
}

async function patchSchedule(vehicleId: string, patch: Record<string, unknown>) {
  return supabase
    .from('schedules')
    .upsert({ vehicle_id: vehicleId, ...patch, updated_at: new Date().toISOString() }, { onConflict: 'vehicle_id' })
    .select()
    .single();
}

export const supabaseScheduleService: ScheduleService = {
  async get(): Promise<ApiResult<ScheduleState>> {
    const vehicleId = await primaryVehicleId();
    if (!vehicleId) {
      return {
        data: {
          preferredSlot: DEFAULT_SLOT,
          isPaused: false,
          interiorCleanDay: DEFAULT_INTERIOR_DAY,
          pendingInteriorCleanDay: null,
        },
      };
    }

    const schedule = await ensureScheduleRow(vehicleId);
    if (!schedule) {
      return {
        data: {
          preferredSlot: DEFAULT_SLOT,
          isPaused: false,
          interiorCleanDay: DEFAULT_INTERIOR_DAY,
          pendingInteriorCleanDay: null,
        },
      };
    }

    // A deferred interior-day change takes effect once the month rolls over.
    const pendingDay = schedule.pending_interior_clean_day;
    if (pendingDay) {
      const updatedAt = new Date(schedule.updated_at ?? Date.now());
      const now = new Date();
      const monthChanged =
        updatedAt.getMonth() !== now.getMonth() || updatedAt.getFullYear() !== now.getFullYear();

      if (monthChanged) {
        const { data: promoted } = await patchSchedule(vehicleId, {
          interior_clean_day: pendingDay,
          pending_interior_clean_day: null,
        });
        if (promoted) return { data: toState(promoted) };
      }
    }

    return { data: toState(schedule) };
  },

  async pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>> {
    const vehicleId = await primaryVehicleId();
    if (!vehicleId) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    // Read first so pausing does not reset the subscriber's preferred slot.
    const current = await ensureScheduleRow(vehicleId);

    const { data, error } = await patchSchedule(vehicleId, {
      preferred_slot: current?.preferred_slot ?? DEFAULT_SLOT,
      paused_from_iso: fromIso,
      paused_until_iso: untilIso,
      is_paused: true,
    });

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: toState(data) };
  },

  async resume(): Promise<ApiResult<ScheduleState>> {
    const vehicleId = await primaryVehicleId();
    if (!vehicleId) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    const current = await ensureScheduleRow(vehicleId);

    const { data, error } = await patchSchedule(vehicleId, {
      preferred_slot: current?.preferred_slot ?? DEFAULT_SLOT,
      paused_from_iso: null,
      paused_until_iso: null,
      is_paused: false,
    });

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: toState(data) };
  },

  async setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>> {
    const vehicleId = await primaryVehicleId();
    if (!vehicleId) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    // Changing the slot must not silently cancel an active vacation pause.
    const { data, error } = await patchSchedule(vehicleId, { preferred_slot: slot });

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: toState(data) };
  },

  async updateInteriorDay(day: string): Promise<ApiResult<ScheduleState>> {
    const vehicleId = await primaryVehicleId();
    if (!vehicleId) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    await ensureScheduleRow(vehicleId);

    // One interior clean per month: if this month's has already happened the
    // new day is staged and promoted on the 1st.
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    const startOfMonthIso = startOfMonth.toISOString().slice(0, 10);

    const { count, error: countError } = await supabase
      .from('service_records')
      .select('*', { count: 'exact', head: true })
      .eq('vehicle_id', vehicleId)
      .eq('status', 'completed')
      .in('type', ['Interior Clean', 'Full Service'])
      .gte('date_iso', startOfMonthIso);

    if (countError) return { error: { code: 'DB_ERROR', message: countError.message } };

    const washOccurred = (count ?? 0) > 0;
    const patch = washOccurred
      ? { pending_interior_clean_day: day }
      : { interior_clean_day: day, pending_interior_clean_day: null };

    const { data, error } = await patchSchedule(vehicleId, patch);
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: toState(data) };
  },
};
