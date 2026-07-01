import { supabase } from './client';
import type { CleaningService } from '../contracts';
import type { CleaningJob, ApiResult } from '@/types/api';

export const supabaseCleaningService: CleaningService = {
  async getActiveJob(vehicleId: string): Promise<ApiResult<CleaningJob | null>> {
    const { data, error } = await supabase.from('cleaning_jobs')
      .select('*, profiles(*)')
      .eq('vehicle_id', vehicleId)
      .order('created_at', { ascending: false })
      .maybeSingle();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    if (!data) return { data: null };

    return {
      data: {
        id: data.id,
        vehicleId: data.vehicle_id,
        status: data.status,
        progress: data.progress,
        cleaner: {
          id: data.profiles?.id || 'cln-001',
          name: data.profiles?.name || 'Assigned Cleaner',
          rating: 4.8,
          phone: data.profiles?.phone || ''
        },
        startTime: data.start_time || '',
        estimatedEnd: data.estimated_end || '',
        services: data.services,
        steps: data.steps
      }
    };
  }
};
