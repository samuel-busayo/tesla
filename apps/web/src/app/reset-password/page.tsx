'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { TeslaBrandLogo } from '../components/tesla-brand-logo';
import { AuthBackHomeLink } from '../components/auth-back-link';
import { ApiClientError, apiRequest } from '../../lib/api-client';

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ token, newPassword }),
      });
      setDone(res.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#0A0A0C] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5 sm:space-y-6">
        <AuthBackHomeLink />
        <div className="flex flex-col items-center space-y-3 text-center">
          <TeslaBrandLogo size="lg" />
          <h1 className="text-2xl font-extrabold">Set New Password</h1>
        </div>

        <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          {done ? (
            <div className="text-center space-y-4">
              <CheckCircle2 size={32} className="text-emerald-400 mx-auto" />
              <p className="text-xs text-zinc-200">{done}</p>
              <Link
                href="/login"
                className="inline-block px-6 py-2.5 rounded-full bg-[#E82127] text-white text-xs font-bold"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200">
                  {error}
                </div>
              )}
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Reset token"
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
              />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New strong password (8+ chars)"
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full bg-[#E82127] text-white font-bold text-xs"
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A0A0C]" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}

