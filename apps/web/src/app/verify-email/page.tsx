'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { TeslaBrandLogo } from '../components/tesla-brand-logo';
import { AuthBackHomeLink } from '../components/auth-back-link';
import { ApiClientError, apiRequest } from '../../lib/api-client';

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const [token, setToken] = useState(initialToken);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    initialToken ? 'loading' : 'idle',
  );
  const [message, setMessage] = useState('');

  const verify = async (tok: string) => {
    if (!tok.trim()) return;
    setStatus('loading');
    try {
      const res = await apiRequest<{ message: string }>('/auth/verify-email', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ token: tok.trim() }),
      });
      setStatus('success');
      setMessage(res.message);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiClientError ? err.message : 'Verification failed');
    }
  };

  useEffect(() => {
    if (!initialToken) return;
    let cancelled = false;
    apiRequest<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ token: initialToken.trim() }),
    })
      .then((res) => {
        if (!cancelled) {
          setStatus('success');
          setMessage(res.message);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('error');
          setMessage(err instanceof ApiClientError ? err.message : 'Verification failed');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialToken]);

  return (
    <div className="min-h-dvh bg-[#0A0A0C] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5 sm:space-y-6">
        <AuthBackHomeLink />
        <div className="flex flex-col items-center space-y-3 text-center">
          <TeslaBrandLogo size="lg" />
          <h1 className="text-2xl font-extrabold">Email Verification</h1>
        </div>

        <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          {status === 'success' ? (
            <div className="text-center space-y-4">
              <CheckCircle2 size={36} className="text-emerald-400 mx-auto" />
              <p className="text-sm text-zinc-200">{message}</p>
              <Link
                href="/login"
                className="inline-block px-6 py-3 rounded-full bg-[#E82127] text-white text-xs font-bold"
              >
                Continue to Sign In
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void verify(token);
              }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <MailCheck size={16} className="text-[#E82127]" />
                <span>Paste the verification token from your email link.</span>
              </div>
              {status === 'error' && (
                <div className="p-3 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200">
                  {message}
                </div>
              )}
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste verification token"
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full py-3 rounded-full bg-[#E82127] text-white font-bold text-xs"
              >
                {status === 'loading' ? 'Verifying...' : 'Verify Email'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A0A0C]" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
