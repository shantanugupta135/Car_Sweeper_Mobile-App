import { supabase } from './client';
import type { ScheduleService } from '../contracts';
import type { ScheduleState, TimeSlot, ApiResult } from '@/types/api';

export const supabaseScheduleService: ScheduleService = {
  async get(): Promise<ApiResult<ScheduleState>> {
    const { data, error } = await supabase.from('schedules').select('*').maybeSingle();
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    
    let activeDay = 'Sunday';
    let pendingDay: string | null = null;
    let schedule = data;

    if (!schedule) {
      // Create a default schedule for the user's first vehicle
      const { data: vehicle } = await supabase.from('vehicles').select('id').limit(1).maybeSingle();
      if (vehicle) {
        const { data: newSchedule, error: insertError } = await supabase.from('schedules').insert({
          vehicle_id: vehicle.id,
          preferred_slot: '6-8 AM',
          is_paused: false,
          interior_clean_day: 'Sunday'
        }).select().single();
        if (!insertError && newSchedule) {
          schedule = newSchedule;
        }
      }
    }

    if (!schedule) {
      return { data: { preferredSlot: '6-8 AM', isPaused: false, interiorCleanDay: 'Sunday', pendingInteriorCleanDay: null } };
    }

    activeDay = schedule.interior_clean_day || 'Sunday';
    pendingDay = schedule.pending_interior_clean_day;

    // Perform self-healing check to promote pending day
    const updatedAt = new Date(schedule.updated_at || new Date());
    const now = new Date();
    if (pendingDay && (updatedAt.getMonth() !== now.getMonth() || updatedAt.getFullYear() !== now.getFullYear())) {
      const { data: updatedData, error: updateError } = await supabase
        .from('schedules')
        .update({
          interior_clean_day: pendingDay,
          pending_interior_clean_day: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', schedule.id)
        .select()
        .single();
        
      if (!updateError && updatedData) {
        activeDay = updatedData.interior_clean_day;
        pendingDay = updatedData.pending_interior_clean_day;
      }
    }

    return {
      data: {
        preferredSlot: schedule.preferred_slot as TimeSlot,
        pausedFromIso: schedule.paused_from_iso,
        pausedUntilIso: schedule.paused_until_iso,
        isPaused: schedule.is_paused,
        interiorCleanDay: activeDay,
        pendingInteriorCleanDay: pendingDay
      }
    };
  },

  async pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>> {
    const { data: vehicle } = await supabase.from('vehicles').select('id').limit(1).single();
    if (!vehicle) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    const { data, error } = await supabase.from('schedules').upsert({
      vehicle_id: vehicle.id,
      paused_from_iso: fromIso,
      paused_until_iso: untilIso,
      is_paused: true,
      preferred_slot: '6-8 AM'
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        pausedFromIso: data.paused_from_iso,
        pausedUntilIso: data.paused_until_iso,
        isPaused: data.is_paused,
        interiorCleanDay: data.interior_clean_day,
        pendingInteriorCleanDay: data.pending_interior_clean_day
      }
    };
  },

  async resume(): Promise<ApiResult<ScheduleState>> {
    const { data: vehicle } = await supabase.from('vehicles').select('id').limit(1).single();
    if (!vehicle) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    const { data, error } = await supabase.from('schedules').upsert({
      vehicle_id: vehicle.id,
      paused_from_iso: null,
      paused_until_iso: null,
      is_paused: false,
      preferred_slot: '6-8 AM'
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        isPaused: data.is_paused,
        interiorCleanDay: data.interior_clean_day,
        pendingInteriorCleanDay: data.pending_interior_clean_day
      }
    };
  },

  async setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>> {
    const { data: vehicle } = await supabase.from('vehicles').select('id').limit(1).single();
    if (!vehicle) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    const { data, error } = await supabase.from('schedules').upsert({
      vehicle_id: vehicle.id,
      preferred_slot: slot,
      is_paused: false
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        isPaused: data.is_paused,
        interiorCleanDay: data.interior_clean_day,
        pendingInteriorCleanDay: data.pending_interior_clean_day
      }
    };
  },

  async updateInteriorDay(day: string): Promise<ApiResult<ScheduleState>> {
    const { data: vehicle } = await supabase.from('vehicles').select('id').limit(1).single();
    if (!vehicle) return { error: { code: 'NO_VEHICLE', message: 'No vehicle registered' } };

    // Check if an interior wash has already occurred this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    const startOfMonthIso = startOfMonth.toISOString().slice(0, 10);

    const { count, error: countError } = await supabase
      .from('service_records')
      .select('*', { count: 'exact', head: true })
      .eq('vehicle_id', vehicle.id)
      .eq('status', 'completed')
      .in('type', ['Interior Clean', 'Full Service'])
      .gte('date_iso', startOfMonthIso);

    if (countError) {
      return { error: { code: 'DB_ERROR', message: countError.message } };
    }

    const washOccurred = count !== null && count > 0;
    const updates: any = {
      vehicle_id: vehicle.id,
      updated_at: new Date().toISOString()
    };

    if (washOccurred) {
      updates.pending_interior_clean_day = day;
    } else {
      updates.interior_clean_day = day;
      updates.pending_interior_clean_day = null;
    }

    const { data, error } = await supabase.from('schedules').upsert(updates).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        pausedFromIso: data.paused_from_iso,
        pausedUntilIso: data.paused_until_iso,
        isPaused: data.is_paused,
        interiorCleanDay: data.interior_clean_day,
        pendingInteriorCleanDay: data.pending_interior_clean_day
      }
    };
  }
};
