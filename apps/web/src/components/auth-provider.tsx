'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  apiRequest,
  getAccessToken,
  refreshAccessToken,
  setAccessToken,
} from '../lib/api-client';

export interface AuthUserProfile {
  id: string;
  email: string;
  phone?: string | null;
  emailVerifiedAt?: string | null;
  status: string;
  kycStatus: string;
  kycTier: number;
  kycRejectionReason?: string | null;
  referralCode: string;
  primaryCurrency: string;
  withdrawalHoldUntil?: string | null;
  riskTolerance?: string | null;
  suitabilityCompletedAt?: string | null;
  suitabilityProfile?: Record<string, unknown> | null;
  beneficiary?: { name: string; relationship: string; email?: string; phone?: string } | null;
  taxResidency?: string | null;
  hasTaxId?: boolean;
  twoFactorEnabled: boolean;
  roles: string[];
  profile?: {
    firstName: string;
    lastName: string;
    dateOfBirth?: string | null;
    gender?: string | null;
    nationality?: string | null;
    address?: Record<string, string> | null;
  } | null;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export type LoginResult =
  | { requiresTwoFactor: true; twoFactorToken: string }
  | { requiresTwoFactor: false; user: AuthUserProfile };

interface ToastItem {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}

interface AuthContextValue {
  user: AuthUserProfile | null;
  isLoading: boolean;
  isAdmin: boolean;
  unreadNotifications: number;
  refreshUser: () => Promise<AuthUserProfile | null>;
  refreshUnreadCount: () => Promise<void>;
  login: (email: string, password: string, totpCode?: string) => Promise<LoginResult>;
  completeTwoFactor: (twoFactorToken: string, code: string) => Promise<AuthUserProfile>;
  logout: () => Promise<void>;
  toast: (title: string, type?: 'success' | 'error' | 'info') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 20_000,
          },
        },
      }),
  );

  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((title: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const res = await apiRequest<{ unread: number }>('/notifications/unread-count');
      setUnreadNotifications(res.unread);
    } catch {
      // ignore background poll error
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiRequest<AuthUserProfile>('/users/me');
      setUser(me);
      setAccessToken(getAccessToken(), me.roles);
      void refreshUnreadCount();
      return me;
    } catch {
      setUser(null);
      setAccessToken(null);
      return null;
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const hasHint = typeof document !== 'undefined' && document.cookie.includes('ti_auth=1');
      if (hasHint || getAccessToken()) {
        const token = getAccessToken() || (await refreshAccessToken());
        if (token && mounted) {
          await refreshUser();
        }
      }
      if (mounted) setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [refreshUser]);

  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      void refreshUnreadCount();
    }, 30_000);
    return () => clearInterval(timer);
  }, [user, refreshUnreadCount]);

  const login = useCallback(
    async (email: string, password: string, totpCode?: string): Promise<LoginResult> => {
      const res = await apiRequest<
        | { requiresTwoFactor: true; twoFactorToken: string }
        | {
          requiresTwoFactor: false;
          accessToken: string;
          user: { roles: string[] };
        }
      >('/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email, password, ...(totpCode ? { totpCode } : {}) }),
      });

      if (res.requiresTwoFactor) {
        return { requiresTwoFactor: true, twoFactorToken: res.twoFactorToken };
      }

      setAccessToken(res.accessToken, res.user.roles);
      const profile = await refreshUser();
      if (!profile) {
        throw new Error('Failed to load authenticated profile');
      }
      return { requiresTwoFactor: false, user: profile };
    },
    [refreshUser],
  );

  const completeTwoFactor = useCallback(
    async (twoFactorToken: string, code: string): Promise<AuthUserProfile> => {
      const res = await apiRequest<{
        accessToken: string;
        user: { roles: string[] };
      }>('/auth/login/2fa', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ twoFactorToken, code }),
      });
      setAccessToken(res.accessToken, res.user.roles);
      const profile = await refreshUser();
      if (!profile) throw new Error('Failed to load profile');
      return profile;
    },
    [refreshUser],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore if already expired
    }
    setAccessToken(null);
    setUser(null);
    setUnreadNotifications(0);
    queryClient.clear();
  }, [queryClient]);

  const isAdmin = Boolean(
    user?.roles?.some((r) => ['SUPER_ADMIN', 'ADMIN', 'COMPLIANCE', 'SUPPORT'].includes(r)),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          user,
          isLoading,
          isAdmin,
          unreadNotifications,
          refreshUser,
          refreshUnreadCount,
          login,
          completeTwoFactor,
          logout,
          toast,
        }}
      >
        {children}

        {/* Toast Stack */}
        {toasts.length > 0 && (
          <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`pointer-events-auto px-4 py-3 rounded-xl border text-xs font-semibold shadow-2xl backdrop-blur-md ${t.type === 'error'
                    ? 'bg-red-950/90 border-[#E82127] text-red-100'
                    : t.type === 'success'
                      ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-100'
                      : 'bg-[#18181E]/95 border-zinc-700 text-white'
                  }`}
              >
                {t.title}
              </div>
            ))}
          </div>
        )}
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AppProviders');
  }
  return ctx;
}

