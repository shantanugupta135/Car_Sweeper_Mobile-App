import { supabase } from './client';
import type { StatsService } from '../contracts';
import type { MonthlyStats, ApiResult } from '@/types/api';

function startOfMonthIso(): string {
  const date = new Date();
  date.setDate(1);
  return date.toISOString().slice(0, 10);
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const supabaseStatsService: StatsService = {
  /**
   * Month-to-date figures for the home dashboard.
   *
   * The previous version counted every service record ever written rather than
   * the current month, and hardcoded the rating, next-clean time and streak.
   * RLS already scopes service_records to the signed-in owner's vehicles.
   */
  async getMonthlyStats(): Promise<ApiResult<MonthlyStats>> {
    const monthStart = startOfMonthIso();

    const [{ data: monthRecords, error }, { data: schedule }, { data: recent }] = await Promise.all([
      supabase.from('service_records').select('status, rating, date_iso').gte('date_iso', monthStart),
      supabase.from('schedules').select('preferred_slot').limit(1).maybeSingle(),
      supabase
        .from('service_records')
        .select('date_iso, status')
        .gte('date_iso', isoDaysAgo(60))
        .order('date_iso', { ascending: false }),
    ]);

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };

    const records = monthRecords ?? [];
    const completed = records.filter((r) => r.status === 'completed');
    const missed = records.filter((r) => r.status === 'missed');

    const rated = completed.filter((r) => (r.rating ?? 0) > 0);
    const avgRating =
      rated.length > 0
        ? Number((rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / rated.length).toFixed(1))
        : 0;

    // Streak: consecutive days with a completed wash, counting back from today
    // (or from yesterday when today's wash has not happened yet).
    const completedDays = new Set(
      (recent ?? []).filter((r) => r.status === 'completed').map((r) => r.date_iso)
    );
    const washedToday = completedDays.has(isoDaysAgo(0));
    let streakDays = 0;
    let cursor = washedToday ? 0 : 1;
    while (completedDays.has(isoDaysAgo(cursor))) {
      streakDays += 1;
      cursor += 1;
    }

    const slot = schedule?.preferred_slot ?? '6-8 AM';
    const [slotStart] = slot.split('-');
    const meridiem = slot.includes('PM') ? 'PM' : 'AM';

    return {
      data: {
        nextCleanTime: `${slotStart.trim()} ${meridiem}`,
        nextCleanDay: washedToday ? 'Tomorrow' : 'Today',
        avgRating,
        washesThisMonth: completed.length,
        missedThisMonth: missed.length,
        streakDays,
      },
    };
  },
};
