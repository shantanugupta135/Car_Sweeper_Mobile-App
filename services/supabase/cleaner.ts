import { supabase } from './client';
import type { CleanerService } from '../contracts';
import type { CleanerSocietyTask, CleanerJob, ApiResult } from '@/types/api';

export const supabaseCleanerService: CleanerService = {
  async getTasks(): Promise<ApiResult<CleanerSocietyTask[]>> {
    const { data, error } = await supabase.from('cleaning_jobs')
      .select('*, vehicles(*, societies(*))');

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };

    const jobsMap: Record<string, CleanerJob[]> = {};
    data.forEach(item => {
      const socName = item.vehicles?.societies?.name || 'General';
      if (!jobsMap[socName]) jobsMap[socName] = [];
      jobsMap[socName].push({
        id: item.id,
        vehicleName: item.vehicles?.name || 'Unknown Car',
        plate: item.vehicles?.registration_number || '',
        slot: item.vehicles?.parking_slot || '',
        societyName: socName,
        requiresInterior: item.services.includes('Interior Clean'),
        status: item.status === 'completed' ? 'completed' : 'pending',
        stepsDone: {},
        beforeUri: null,
        afterUri: null
      });
    });

    const tasks = Object.entries(jobsMap).map(([title, data]) => ({
      title,
      data
    }));

    return { data: tasks };
  },

  async saveDraft(jobId: string, updates: Partial<CleanerJob>): Promise<ApiResult<void>> {
    return { data: undefined };
  },

  async getDraft(jobId: string): Promise<ApiResult<Partial<CleanerJob> | null>> {
    return { data: null };
  },

  async completeJob(jobId: string): Promise<ApiResult<boolean>> {
    const { error } = await supabase.from('cleaning_jobs').update({
      status: 'completed',
      progress: 100
    }).eq('id', jobId);

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: true };
  },

  async syncOfflineJobs(): Promise<ApiResult<{ successCount: number }>> {
    try {
      const { data, error } = await supabase.functions.invoke('sync-cleaner-offline', {
        body: { jobs: [] }
      });
      if (error) return { error: { code: 'SYNC_ERROR', message: error.message } };
      return { data: { successCount: data.successCount } };
    } catch (err: any) {
      return { error: { code: 'EXCEPTION', message: err.message } };
    }
  }
};
