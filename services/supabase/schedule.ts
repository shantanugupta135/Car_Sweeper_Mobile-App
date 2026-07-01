import { supabase } from './client';
import type { ScheduleService } from '../contracts';
import type { ScheduleState, TimeSlot, ApiResult } from '@/types/api';

export const supabaseScheduleService: ScheduleService = {
  async get(): Promise<ApiResult<ScheduleState>> {
    const { data, error } = await supabase.from('schedules').select('*').maybeSingle();
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    if (!data) return { data: { preferredSlot: '6-8 AM', isPaused: false } };
    
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        pausedFromIso: data.paused_from_iso,
        pausedUntilIso: data.paused_until_iso,
        isPaused: data.is_paused
      }
    };
  },

  async pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>> {
    const { data, error } = await supabase.from('schedules').upsert({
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
        isPaused: data.is_paused
      }
    };
  },

  async resume(): Promise<ApiResult<ScheduleState>> {
    const { data, error } = await supabase.from('schedules').upsert({
      paused_from_iso: null,
      paused_until_iso: null,
      is_paused: false,
      preferred_slot: '6-8 AM'
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        isPaused: data.is_paused
      }
    };
  },

  async setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>> {
    const { data, error } = await supabase.from('schedules').upsert({
      preferred_slot: slot,
      is_paused: false
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        preferredSlot: data.preferred_slot as TimeSlot,
        isPaused: data.is_paused
      }
    };
  }
};
