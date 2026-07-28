import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '@/services';
import type { Role, User } from '@/types/api';

/** Result of an auth attempt — `role` drives which tab tree the caller enters. */
export interface SignInResult {
  error: string | null;
  isNewUser: boolean;
  role: Role;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sendOtp: (phone: string) => Promise<string | null>;
  verifyOtp: (phone: string, otp: string) => Promise<SignInResult>;
  googleLogin: () => Promise<SignInResult>;
  completeOnboarding: (userUpdates: Partial<User>) => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService
      .restoreSession()
      .then((session) => setUser(session?.user ?? null))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async sendOtp(phone) {
        const res = await authService.sendOtp(phone);
        if (res.error) return res.error.message;
        return null;
      },
      async verifyOtp(phone, otp) {
        const res = await authService.verifyOtp(phone, otp);
        if (res.error) return { error: res.error.message, isNewUser: false, role: 'owner' };
        setUser(res.data.session.user);
        return {
          error: null,
          isNewUser: res.data.isNewUser,
          role: res.data.session.user.role,
        };
      },
      async googleLogin() {
        const res = await authService.googleLogin();
        if (res.error) return { error: res.error.message, isNewUser: false, role: 'owner' };
        setUser(res.data.session.user);
        return {
          error: null,
          isNewUser: res.data.isNewUser,
          role: res.data.session.user.role,
        };
      },
      async completeOnboarding(userUpdates) {
        const res = await authService.completeOnboarding(userUpdates);
        if (res.error) return res.error.message;
        setUser(res.data.user);
        return null;
      },
      async logout() {
        await authService.logout();
        setUser(null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
