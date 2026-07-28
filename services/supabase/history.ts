import { supabase } from './client';
import { toServiceRecord } from './mappers';
import type { HistoryService } from '../contracts';
import type { ServiceRecord, WashPhotoSet, ApiResult } from '@/types/api';

export const supabaseHistoryService: HistoryService = {
  async list(vehicleId?: string): Promise<ApiResult<ServiceRecord[]>> {
    let query = supabase.from('service_records').select('*');
    if (vehicleId) query = query.eq('vehicle_id', vehicleId);

    const { data, error } = await query.order('date_iso', { ascending: false });
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };

    // Rows are snake_case — casting them straight to ServiceRecord left
    // dateIso, cleanerName and vehicleId undefined on the history screen.
    return { data: (data ?? []).map(toServiceRecord) };
  },

  async getPhotos(serviceId: string): Promise<ApiResult<WashPhotoSet | null>> {
    const { data, error } = await supabase.from('wash_photo_sets')
      .select('*')
      .eq('service_id', serviceId)
      .maybeSingle();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    if (!data) return { data: null };

    return {
      data: {
        id: data.id,
        serviceId: data.service_id,
        beforeUrl: data.before_url,
        afterUrl: data.after_url,
        takenAtIso: data.taken_at_iso
      }
    };
  }
};
