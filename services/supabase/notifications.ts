import { supabase } from './client';
import type { NotificationService } from '../contracts';
import type { AppNotification, ApiResult } from '@/types/api';

export const supabaseNotificationService: NotificationService = {
  async list(): Promise<ApiResult<AppNotification[]>> {
    const { data, error } = await supabase.from('notifications')
      .select('*')
      .order('created_at_iso', { ascending: false });

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    
    const mapped = data.map(n => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      createdAtIso: n.created_at_iso,
      read: n.read,
      serviceId: n.service_id,
      userId: n.user_id
    }));
    return { data: mapped as AppNotification[] };
  },

  async markRead(id: string): Promise<ApiResult<true>> {
    const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id);
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: true };
  },

  async markAllRead(): Promise<ApiResult<true>> {
    const { error } = await supabase.from('notifications').update({ read: true }).eq('read', false);
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: true };
  },

  async unreadCount(): Promise<ApiResult<number>> {
    const { data, error } = await supabase.from('notifications').select('id').eq('read', false);
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: data.length };
  }
};
