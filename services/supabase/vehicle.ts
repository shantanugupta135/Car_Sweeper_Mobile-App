import { supabase } from './client';
import type { VehicleService } from '../contracts';
import type { Vehicle, NewVehicleInput, ApiResult } from '@/types/api';

export const supabaseVehicleService: VehicleService = {
  async list(): Promise<ApiResult<Vehicle[]>> {
    const { data, error } = await supabase.from('vehicles')
      .select('*, societies(name)')
      .order('created_at', { ascending: false });

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    
    const mapped = data.map(v => ({
      ...v,
      societyName: v.societies?.name || ''
    }));
    return { data: mapped };
  },

  async add(input: NewVehicleInput): Promise<ApiResult<Vehicle>> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: { code: 'NO_USER', message: 'Not authenticated' } };

    const { data: soc } = await supabase.from('societies').select('id').eq('name', input.societyName).single();
    if (!soc) return { error: { code: 'SOCIETY_NOT_FOUND', message: 'Society name not recognized' } };

    const { data, error } = await supabase.from('vehicles').insert({
      owner_id: user.id,
      name: input.name || `${input.type.toUpperCase()}`,
      registration_number: input.registrationNumber,
      type: input.type,
      society_id: soc.id,
      parking_slot: input.parkingSlot
    }).select('*, societies(name)').single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: { ...data, societyName: data.societies?.name || '' } };
  },

  async remove(vehicleId: string): Promise<ApiResult<true>> {
    const { error } = await supabase.from('vehicles').delete().eq('id', vehicleId);
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: true };
  },

  async getSocieties(): Promise<ApiResult<string[]>> {
    const { data, error } = await supabase.from('societies').select('name');
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: data.map(s => s.name) };
  }
};
