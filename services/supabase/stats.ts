import { supabase } from './client';
import type { StatsService } from '../contracts';
import type { MonthlyStats, ApiResult } from '@/types/api';

export const supabaseStatsService: StatsService = {
  async getMonthlyStats(): Promise<ApiResult<MonthlyStats>> {
    const { data: washes } = await supabase.from('service_records').select('id', { count: 'exact' }).eq('status', 'completed');
    const { data: missed } = await supabase.from('service_records').select('id', { count: 'exact' }).eq('status', 'missed');
    
    return {
      data: {
        nextCleanTime: '7:15 AM',
        nextCleanDay: 'Tomorrow',
        avgRating: 4.8,
        washesThisMonth: washes?.length || 0,
        missedThisMonth: missed?.length || 0,
        streakDays: 8
      }
    };
  }
};
