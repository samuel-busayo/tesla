'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import { registerSchema } from '../../lib/validation';
import { TeslaBrandLogo } from '../components/tesla-brand-logo';
import { AuthBackHomeLink } from '../components/auth-back-link';
import { ApiClientError, apiRequest } from '../../lib/api-client';
import { useAuth } from '../../components/auth-provider';

type RegisterFormValues = z.infer<typeof registerSchema> & {
  primaryCurrency: 'USD' | 'EUR' | 'GBP' | 'NGN';
};

const fullRegisterSchema = registerSchema.extend({
  primaryCurrency: z.enum(['USD', 'EUR', 'GBP', 'NGN']).default('USD'),
});

const TERMS = [
  { text: 'I confirm I am 18 years of age or older' },
  { text: 'I agree to the Terms of Use & Privacy Policy' },
  { text: 'I acknowledge the Curated Fund Risk Disclosure' },
];

function RegisterInner() {
  const searchParams = useSearchParams();
  const { toast } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [checkedTerms, setCheckedTerms] = useState<Record<number, boolean>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(fullRegisterSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      referralCode: searchParams.get('ref') || '',
      primaryCurrency: 'USD',
    },
  });

  const allTermsChecked = TERMS.every((_, i) => checkedTerms[i]);

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    if (!allTermsChecked) {
      setServerError('Please accept all eligibility and risk disclosure terms.');
      return;
    }

    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          email: values.email,
          password: values.password,
          firstName: values.firstName,
          lastName: values.lastName,
          primaryCurrency: values.primaryCurrency,
          ...(values.phone ? { phone: values.phone } : {}),
          ...(values.referralCode ? { referralCode: values.referralCode } : {}),
        }),
      });
      setCreatedEmail(values.email);
      toast('Account created! Please verify your email.', 'success');
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Registration failed');
    }
  };

  return (
    <div className="min-h-dvh bg-[#0A0A0C] text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(500px,90vw)] h-[min(500px,90vw)] bg-[#E82127]/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="w-full max-w-lg relative z-10 space-y-5 sm:space-y-6 py-2">
        <AuthBackHomeLink />

        <div className="text-center space-y-3 flex flex-col items-center">
          <TeslaBrandLogo size="lg" />
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white pt-2">
            Create Your Account
          </h1>
          <p className="text-xs text-zinc-400">
            Multi-currency USD, EUR, GBP & NGN curated fund portfolio
          </p>
        </div>

        {createdEmail ? (
          <div className="p-8 rounded-2xl bg-[#121216] border border-emerald-500/40 text-center space-y-4">
            <CheckCircle2 size={36} className="text-emerald-400 mx-auto" />
            <h2 className="text-xl font-extrabold text-white">Verify Your Email</h2>
            <p className="text-xs text-zinc-300 leading-relaxed">
              We created an account for <strong>{createdEmail}</strong> and dispatched a verification token. Open the link from your email (or API console output in development) to activate your account.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/verify-email"
                className="px-6 py-2.5 rounded-full bg-[#E82127] text-white text-xs font-bold"
              >
                Enter Verification Token
              </Link>
              <Link
                href="/login"
                className="px-6 py-2.5 rounded-full border border-zinc-700 text-xs font-bold text-zinc-200"
              >
                Go to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8 rounded-2xl bg-[#121216] border border-zinc-800 shadow-2xl space-y-4">
            {serverError && (
              <div className="p-3 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-300">First Name</label>
                  <input
                    type="text"
                    {...register('firstName')}
                    placeholder="Jane"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3.5 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  />
                  {errors.firstName && (
                    <p className="text-[10px] text-[#FF3B41]">{errors.firstName.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-300">Last Name</label>
                  <input
                    type="text"
                    {...register('lastName')}
                    placeholder="Mercer"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3.5 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  />
                  {errors.lastName && (
                    <p className="text-[10px] text-[#FF3B41]">{errors.lastName.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-zinc-300">Email Address</label>
                  <input
                    type="email"
                    {...register('email')}
                    placeholder="jane@example.com"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3.5 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  />
                  {errors.email && <p className="text-[10px] text-[#FF3B41]">{errors.email.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-300">Base Currency</label>
                  <select
                    {...register('primaryCurrency')}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="NGN">NGN (₦)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-300">Phone (Optional)</label>
                  <input
                    type="tel"
                    {...register('phone')}
                    placeholder="+1 415 555 0100"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3.5 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-300">Referral Code</label>
                  <input
                    type="text"
                    {...register('referralCode')}
                    placeholder="DEMOUSD1"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3.5 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-300">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    placeholder="Min 8 chars, upper, lower, number & symbol"
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white pl-3.5 pr-11 py-2.5 min-h-[44px] focus:outline-none focus:border-[#E82127]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[10px] text-[#FF3B41]">{errors.password.message}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800 space-y-1.5">
                {TERMS.map((t, i) => (
                  <label key={i} className="flex items-start gap-2.5 py-1 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!checkedTerms[i]}
                      onChange={(e) =>
                        setCheckedTerms((prev) => ({ ...prev, [i]: e.target.checked }))
                      }
                      className="accent-[#E82127] w-4 h-4 mt-0.5 rounded shrink-0"
                    />
                    <span>{t.text}</span>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-3.5 rounded-full bg-[#E82127] text-white font-extrabold text-sm hover:bg-[#C4181D] shadow-xl shadow-[#E82127]/30 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
              >
                {isSubmitting ? 'Creating Account...' : 'Create Account'}
                <ArrowRight size={18} />
              </button>
            </form>
          </div>
        )}

        <p className="text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link href="/login" className="text-[#E82127] font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function TeslaRegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A0A0C]" />}>
      <RegisterInner />
    </Suspense>
  );
}
