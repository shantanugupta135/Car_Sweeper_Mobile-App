import { supabase } from './client';
import { toCleaningJob } from './mappers';
import type { CleaningService } from '../contracts';
import type { CleaningJob, ApiResult } from '@/types/api';

export const supabaseCleaningService: CleaningService = {
  /**
   * The vehicle's job for today.
   *
   * Previously this ordered every job the vehicle had ever had and called
   * `.maybeSingle()`, which raises "multiple rows returned" as soon as a second
   * day's job exists — i.e. from day two onwards, for every subscriber.
   */
  async getActiveJob(vehicleId: string): Promise<ApiResult<CleaningJob | null>> {
    const today = new Date().toISOString().slice(0, 10);

    const { data, error } = await supabase
      .from('cleaning_jobs')
      .select('*, profiles!cleaning_jobs_cleaner_id_fkey(id, name, phone, rating)')
      .eq('vehicle_id', vehicleId)
      .eq('created_at', today)
      .order('progress', { ascending: false })
      .limit(1);

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    if (!data || data.length === 0) return { data: null };

    return { data: toCleaningJob(data[0]) };
  },
};
