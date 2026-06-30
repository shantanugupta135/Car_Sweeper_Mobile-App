import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '@/services';
import type { User } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sendOtp: (phone: string) => Promise<string | null>;
  verifyOtp: (phone: string, otp: string) => Promise<{ error: string | null; isNewUser: boolean }>;
  googleLogin: () => Promise<{ error: string | null; isNewUser: boolean }>;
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
        if (res.error) return { error: res.error.message, isNewUser: false };
        setUser(res.data.session.user);
        return { error: null, isNewUser: res.data.isNewUser };
      },
      async googleLogin() {
        const res = await authService.googleLogin();
        if (res.error) return { error: res.error.message, isNewUser: false };
        setUser(res.data.session.user);
        return { error: null, isNewUser: res.data.isNewUser };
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
