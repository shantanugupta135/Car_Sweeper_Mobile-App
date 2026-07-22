import { supabase } from './client';
import type { AuthService } from '../contracts';
import type { Session, User, ApiResult } from '@/types/api';

export const supabaseAuthService: AuthService = {
  async sendOtp(phone: string): Promise<ApiResult<boolean>> {
    try {
      const { data, error } = await supabase.functions.invoke('auth-otp', {
        body: { action: 'send', phone }
      });
      if (error || data.error) return { error: { code: 'OTP_ERROR', message: error?.message || data.error.message } };
      return { data: true };
    } catch (err: any) {
      return { error: { code: 'EXCEPTION', message: err.message } };
    }
  },

  async verifyOtp(phone: string, otp: string): Promise<ApiResult<{ session: Session; isNewUser: boolean }>> {
    try {
      const { data, error } = await supabase.functions.invoke('auth-otp', {
        body: { action: 'verify', phone, otp }
      });
      if (error || data.error) return { error: { code: 'VERIFICATION_ERROR', message: error?.message || data.error.message } };
      
      await supabase.auth.setSession({
        access_token: data.session.token,
        refresh_token: ''
      });

      return { data: { session: data.session, isNewUser: data.isNewUser } };
    } catch (err: any) {
      return { error: { code: 'EXCEPTION', message: err.message } };
    }
  },

  async googleLogin(): Promise<ApiResult<{ session: Session; isNewUser: boolean }>> {
    return { error: { code: 'NOT_IMPLEMENTED', message: 'Google Auth is out of scope for Phase 2' } };
  },

  async logout(): Promise<void> {
    await supabase.auth.signOut();
  },

  async restoreSession(): Promise<Session | null> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    return {
      token: session.access_token,
      user: (profile as User) ?? { id: session.user.id, phone: session.user.phone }
    };
  },

  async completeOnboarding(userUpdates: Partial<User>): Promise<ApiResult<Session>> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { error: { code: 'NO_SESSION', message: 'No active session found' } };
    
    const { error } = await supabase.from('profiles').upsert({
      id: session.user.id,
      ...userUpdates
    });
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    return { data: { token: session.access_token, user: profile as User } };
  },

  async registerPushToken(token: string): Promise<ApiResult<void>> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { error: { code: 'NO_SESSION', message: 'No active session found' } };
    
    const { error } = await supabase.from('profiles').update({
      expo_push_token: token
    }).eq('id', session.user.id);

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: undefined };
  }
};
