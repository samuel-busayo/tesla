'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Mail } from 'lucide-react';
import { TeslaBrandLogo } from '../components/tesla-brand-logo';
import { AuthBackHomeLink } from '../components/auth-back-link';
import { apiRequest } from '../../lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email }),
      });
      setSentMessage(res.message);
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
          <h1 className="text-2xl font-extrabold">Reset Password</h1>
          <p className="text-xs text-zinc-400">
            Enter your registered email to receive a 1-hour password reset link.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          {sentMessage ? (
            <div className="space-y-4 text-center">
              <Mail size={32} className="text-emerald-400 mx-auto" />
              <p className="text-xs text-zinc-200">{sentMessage}</p>
              <Link href="/reset-password" className="block text-xs text-[#E82127] font-bold underline">
                Have a token? Enter reset code
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full bg-[#E82127] text-white font-bold text-xs"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-zinc-400">
          <Link href="/login" className="text-[#E82127] font-bold hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

