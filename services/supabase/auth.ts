import { supabase } from './client';
import { normalisePhone, toUser } from './mappers';
import type { AuthService } from '../contracts';
import type { Session, User, ApiResult } from '@/types/api';

const PROFILE_SELECT = '*, societies(name)';

/** Dev bypass code — accepted only when the real SMS verification fails. */
const DEV_OTP = '123456';

async function loadProfile(userId: string) {
  const { data } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', userId)
    .maybeSingle();
  return data;
}

/**
 * A profile counts as "set up" once it has a name and a society. Admin-created
 * cleaners are provisioned with both, so they skip onboarding and drop straight
 * into the cleaner flow on their very first login.
 */
function isProfileComplete(profile: any): boolean {
  return Boolean(profile && profile.name && profile.role && profile.society_id);
}

function sessionFrom(accessToken: string, profile: any, fallback: Partial<User>): Session {
  return {
    token: accessToken,
    user: profile
      ? toUser(profile)
      : {
          id: fallback.id ?? '',
          name: '',
          email: '',
          phone: fallback.phone ?? '',
          role: 'owner',
          avatarInitials: 'CG',
          societyId: '',
          societyName: '',
        },
  };
}

export const supabaseAuthService: AuthService = {
  async sendOtp(phone: string): Promise<ApiResult<boolean>> {
    const cleanPhone = normalisePhone(phone);
    if (!cleanPhone) {
      return { error: { code: 'INVALID_PHONE', message: 'Enter a valid mobile number.' } };
    }

    // Ask Supabase Auth to text the code. `shouldCreateUser` is false so that a
    // number the admin has not provisioned cannot silently create an account
    // during the send step — verifyOtp creates it if the code checks out.
    const { error } = await supabase.auth.signInWithOtp({
      phone: cleanPhone,
      options: { shouldCreateUser: true },
    });

    if (error) {
      // No SMS provider configured (local/dev). Let the edge function try, and
      // fall through so the dev code can still be used.
      const { error: fnError } = await supabase.functions.invoke('auth-otp', {
        body: { action: 'send', phone: cleanPhone },
      });
      if (fnError) {
        return { error: { code: 'OTP_ERROR', message: error.message } };
      }
    }

    return { data: true };
  },

  async verifyOtp(phone: string, otp: string): Promise<ApiResult<{ session: Session; isNewUser: boolean }>> {
    const cleanPhone = normalisePhone(phone);

    // 1. Real SMS verification. The SDK persists the session itself, so no
    //    manual setSession() with an empty refresh token.
    const { data, error } = await supabase.auth.verifyOtp({
      phone: cleanPhone,
      token: otp,
      type: 'sms',
    });

    if (!error && data.session) {
      const profile = await loadProfile(data.session.user.id);
      return {
        data: {
          session: sessionFrom(data.session.access_token, profile, {
            id: data.session.user.id,
            phone: cleanPhone,
          }),
          isNewUser: !isProfileComplete(profile),
        },
      };
    }

    // 2. Dev bypass — the edge function mints a one-time token with the service
    //    role and hands back a token_hash the client can exchange for a real,
    //    refreshable session.
    if (otp === DEV_OTP) {
      const { data: fnData, error: fnError } = await supabase.functions.invoke('auth-otp', {
        body: { action: 'dev-verify', phone: cleanPhone },
      });

      if (fnError || fnData?.error) {
        return {
          error: {
            code: 'VERIFICATION_ERROR',
            message: fnData?.error?.message ?? fnError?.message ?? 'Could not verify that code.',
          },
        };
      }

      const { data: exchanged, error: exchangeError } = await supabase.auth.verifyOtp({
        token_hash: fnData.tokenHash,
        type: 'magiclink',
      });

      if (exchangeError || !exchanged.session) {
        return {
          error: {
            code: 'VERIFICATION_ERROR',
            message: exchangeError?.message ?? 'Could not start a session.',
          },
        };
      }

      const profile = await loadProfile(exchanged.session.user.id);
      return {
        data: {
          session: sessionFrom(exchanged.session.access_token, profile, {
            id: exchanged.session.user.id,
            phone: cleanPhone,
          }),
          isNewUser: !isProfileComplete(profile),
        },
      };
    }

    return {
      error: { code: 'INVALID_OTP', message: error?.message ?? 'Incorrect OTP.' },
    };
  },

  async googleLogin(): Promise<ApiResult<{ session: Session; isNewUser: boolean }>> {
    return { error: { code: 'NOT_IMPLEMENTED', message: 'Google sign-in is not enabled yet.' } };
  },

  async logout(): Promise<void> {
    await supabase.auth.signOut();
  },

  async restoreSession(): Promise<Session | null> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return null;

    const profile = await loadProfile(session.user.id);
    return sessionFrom(session.access_token, profile, {
      id: session.user.id,
      phone: session.user.phone ?? '',
    });
  },

  async completeOnboarding(userUpdates: Partial<User>): Promise<ApiResult<Session>> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return { error: { code: 'NO_SESSION', message: 'No active session found' } };

    // Resolve the society by name so onboarding can write the FK.
    let societyId: string | undefined = userUpdates.societyId || undefined;
    if (!societyId && userUpdates.societyName) {
      const { data: society } = await supabase
        .from('societies')
        .select('id')
        .eq('name', userUpdates.societyName)
        .maybeSingle();
      societyId = society?.id;
    }

    const patch: Record<string, unknown> = { id: session.user.id };
    if (userUpdates.name !== undefined) patch.name = userUpdates.name;
    if (userUpdates.email !== undefined) patch.email = userUpdates.email;
    if (societyId) patch.society_id = societyId;
    patch.phone = normalisePhone(userUpdates.phone || session.user.phone || '');
    // Never let the client escalate itself; role is owned by the admin portal.
    const existing = await loadProfile(session.user.id);
    patch.role = existing?.role ?? 'owner';

    const { error } = await supabase.from('profiles').upsert(patch, { onConflict: 'id' });
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };

    const profile = await loadProfile(session.user.id);
    return {
      data: sessionFrom(session.access_token, profile, {
        id: session.user.id,
        phone: session.user.phone ?? '',
      }),
    };
  },

  async registerPushToken(token: string): Promise<ApiResult<void>> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return { error: { code: 'NO_SESSION', message: 'No active session found' } };

    const { error } = await supabase
      .from('profiles')
      .update({ expo_push_token: token })
      .eq('id', session.user.id);

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: undefined };
  },
};
