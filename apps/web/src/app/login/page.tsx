'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { loginSchema } from '../../lib/validation';
import { TeslaBrandLogo } from '../components/tesla-brand-logo';
import { useAuth } from '../../components/auth-provider';
import { ApiClientError, apiRequest } from '../../lib/api-client';

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, completeTwoFactor, toast } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState<string | null>(null);
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [submitting2fa, setSubmitting2fa] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', totpCode: '' },
  });

  const redirectAfterLogin = (roles: string[]) => {
    const nextPath = searchParams.get('next');
    if (nextPath && nextPath.startsWith('/')) {
      router.push(nextPath);
      return;
    }
    const isAdmin = roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'COMPLIANCE', 'SUPPORT'].includes(r));
    router.push(isAdmin ? '/admin' : '/dashboard');
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setNeedsVerifyEmail(null);
    try {
      const result = await login(values.email, values.password, values.totpCode || undefined);
      if (result.requiresTwoFactor) {
        setTwoFactorToken(result.twoFactorToken);
        return;
      }
      toast('Signed in successfully', 'success');
      redirectAfterLogin(result.user.roles);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          setNeedsVerifyEmail(values.email);
        }
      } else {
        setServerError('Unable to sign in. Please check your connection.');
      }
    }
  };

  const onSubmitTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorToken) return;
    setServerError(null);
    setSubmitting2fa(true);
    try {
      const user = await completeTwoFactor(twoFactorToken, twoFactorCode);
      toast('Two-factor authentication verified', 'success');
      redirectAfterLogin(user.roles);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Invalid 2FA code');
    } finally {
      setSubmitting2fa(false);
    }
  };

  const handleResendVerification = async () => {
    if (!needsVerifyEmail) return;
    try {
      await apiRequest('/auth/resend-verification', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email: needsVerifyEmail }),
      });
      toast('Verification link sent. Check API dev logs / email inbox.', 'success');
    } catch {
      toast('Failed to resend verification email', 'error');
    }
  };

  const showDemoQuickFill = process.env.NODE_ENV !== 'production';

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#E82127]/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="w-full max-w-md relative z-10 space-y-6">
        <div className="text-center space-y-3 flex flex-col items-center">
          <TeslaBrandLogo size="lg" />
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white pt-2">
            {twoFactorToken ? 'Two-Factor Verification' : 'Welcome Back'}
          </h1>
          <p className="text-xs text-zinc-400">
            {twoFactorToken
              ? 'Enter the 6-digit code from your authenticator app or a backup code'
              : 'Sign in to access your multi-currency curated portfolio'}
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-2xl bg-[#121216] border border-zinc-800 shadow-2xl space-y-5">
          {serverError && (
            <div className="p-3 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200 space-y-2">
              <p>{serverError}</p>
              {needsVerifyEmail && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="text-[#FF3B41] font-bold underline"
                >
                  Resend verification email
                </button>
              )}
            </div>
          )}

          {twoFactorToken ? (
            <form onSubmit={onSubmitTwoFactor} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-300">
                  Authenticator or Backup Code
                </label>
                <div className="relative">
                  <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    required
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                    placeholder="123456 or ABCD-1234"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white pl-10 pr-4 py-3 focus:outline-none focus:border-[#E82127]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting2fa}
                className="w-full py-3.5 rounded-full bg-[#E82127] text-white font-extrabold text-sm hover:bg-[#C4181D] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting2fa ? 'Verifying...' : 'Verify & Continue'}
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTwoFactorToken(null);
                  setTwoFactorCode('');
                }}
                className="w-full text-xs text-zinc-400 hover:text-white"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-semibold text-zinc-300">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  {...register('email')}
                  placeholder="investor@teslainvest.local"
                  className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                />
                {errors.email && <p className="text-[11px] text-[#FF3B41]">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="password" className="font-semibold text-zinc-300">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-[#E82127] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    placeholder="••••••••"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white pl-4 pr-10 py-3 focus:outline-none focus:border-[#E82127]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="text-[11px] text-[#FF3B41]">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-full bg-[#E82127] text-white font-extrabold text-sm hover:bg-[#C4181D] shadow-xl shadow-[#E82127]/30 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
              >
                {isSubmitting ? 'Signing In...' : 'Sign In to Portal'}
                <ArrowRight size={18} />
              </button>
            </form>
          )}

          {showDemoQuickFill && !twoFactorToken && (
            <div className="pt-2 border-t border-zinc-800 space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                Portfolio Demo Quick-Fill (Dev Only)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setValue('email', 'investor@teslainvest.local');
                    setValue('password', 'Investor@123!');
                  }}
                  className="px-3 py-2 rounded-xl bg-[#18181E] border border-zinc-800 hover:border-zinc-600 text-[11px] font-semibold text-zinc-200"
                >
                  Fill Demo Investor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue('email', 'admin@teslainvest.local');
                    setValue('password', 'Admin@123456!');
                  }}
                  className="px-3 py-2 rounded-xl bg-[#18181E] border border-zinc-800 hover:border-zinc-600 text-[11px] font-semibold text-zinc-200"
                >
                  Fill Demo Admin
                </button>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800/80 flex items-center gap-2.5 text-[11px] text-zinc-400">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
            <span>HTTP-only refresh token rotation & TOTP 2FA protection.</span>
          </div>
        </div>

        <p className="text-center text-xs text-zinc-400">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-[#E82127] font-bold hover:underline">
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function TeslaLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A0A0C]" />}>
      <LoginInner />
    </Suspense>
  );
}
