'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Laptop, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { SkeletonRows } from '../../../components/ui/primitives';

interface SessionRow {
  id: string;
  deviceName: string;
  ipAddress: string | null;
  isCurrent: boolean;
  lastUsedAt: string;
}

export default function SecurityPage() {
  const queryClient = useQueryClient();
  const { user, refreshUser, toast } = useAuth();

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [setupData, setSetupData] = useState<{
    qrCodeDataUrl: string;
    manualEntryKey: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disableForm, setDisableForm] = useState({ password: '', code: '' });

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: () => apiRequest<SessionRow[]>('/users/me/sessions'),
  });

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/users/me/password', {
        method: 'PUT',
        body: JSON.stringify(passwords),
      });
      setPasswords({ currentPassword: '', newPassword: '' });
      await refreshUser();
      toast(res.message, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Password change failed', 'error');
    }
  };

  const handleStart2fa = async () => {
    const res = await apiRequest<{ qrCodeDataUrl: string; manualEntryKey: string }>('/auth/2fa/setup', {
      method: 'POST',
    });
    setSetupData(res);
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ backupCodes: string[]; message: string }>('/auth/2fa/verify', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode }),
      });
      setBackupCodes(res.backupCodes);
      setSetupData(null);
      setVerifyCode('');
      await refreshUser();
      toast(res.message, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Invalid TOTP code', 'error');
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify(disableForm),
      });
      setDisableForm({ password: '', code: '' });
      await refreshUser();
      toast(res.message, 'info');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Failed to disable 2FA', 'error');
    }
  };

  const revokeSession = async (id: string) => {
    await apiRequest(`/users/me/sessions/${id}`, { method: 'DELETE' });
    await queryClient.invalidateQueries({ queryKey: ['my-sessions'] });
    toast('Session revoked', 'info');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Security, 2FA &amp; Active Sessions</h1>
        <p className="text-xs text-zinc-400">
          Protect your funds with authenticator 2FA, session revocation, and automatic 24h withdrawal cooldowns
        </p>
      </div>

      {/* TOTP 2FA */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-[#E82127] shrink-0" />
            <h2 className="font-bold text-base text-white">Two-Factor Authentication (TOTP)</h2>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold ${
              user?.twoFactorEnabled
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-zinc-800 text-zinc-400'
            }`}
          >
            {user?.twoFactorEnabled ? 'ENABLED' : 'NOT ENABLED'}
          </span>
        </div>

        {backupCodes && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs">
            <div className="font-bold text-emerald-300">
              Save Your Single-Use Backup Codes (Shown Once):
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-white">
              {backupCodes.map((c) => (
                <div key={c} className="p-2 rounded bg-black/50 text-center">
                  {c}
                </div>
              ))}
            </div>
          </div>
        )}

        {user?.twoFactorEnabled ? (
          <form onSubmit={handleDisable2fa} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2">
            <input
              required
              type="password"
              placeholder="Current Password"
              value={disableForm.password}
              onChange={(e) => setDisableForm((p) => ({ ...p, password: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <input
              required
              placeholder="6-digit TOTP or backup code"
              value={disableForm.code}
              onChange={(e) => setDisableForm((p) => ({ ...p, code: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E82127]/20 border border-[#E82127]/40 text-[#FF3B41] text-xs font-bold"
            >
              Disable 2FA (24h Hold)
            </button>
          </form>
        ) : setupData ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center pt-2">
            <div className="flex flex-col items-center sm:items-start space-y-2 text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={setupData.qrCodeDataUrl}
                alt="TOTP QR Code"
                className="w-40 h-40 rounded-xl bg-white p-2"
              />
              <div className="text-zinc-400 text-center sm:text-left break-all">
                Manual key: <code className="text-white font-mono">{setupData.manualEntryKey}</code>
              </div>
            </div>
            <form onSubmit={handleVerify2fa} className="space-y-3">
              <label className="block text-xs font-semibold text-zinc-300">
                Enter 6-digit Authenticator Code
              </label>
              <input
                required
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="123456"
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              />
              <button type="submit" className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold">
                Verify &amp; Activate 2FA
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={handleStart2fa}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <ShieldCheck size={15} /> Enable Authenticator 2FA
          </button>
        )}
      </div>

      {/* Password Change */}
      <form
        onSubmit={handleChangePassword}
        className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4"
      >
        <h2 className="font-bold text-base text-white flex items-center gap-2">
          <Lock size={17} className="text-[#E82127] shrink-0" /> Change Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            type="password"
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <input
            required
            type="password"
            placeholder="New Password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <button type="submit" className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#18181E] border border-zinc-700 text-xs font-bold text-white hover:border-[#E82127]">
            Update Password
          </button>
        </div>
      </form>

      {/* Active Sessions */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white flex items-center gap-2">
          <Laptop size={17} className="text-[#E82127] shrink-0" /> Active Sessions
        </h2>
        {isLoading ? (
          <SkeletonRows count={2} />
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white break-words">
                    {s.deviceName} {s.isCurrent && <span className="text-emerald-400">(Current)</span>}
                  </div>
                  <div className="text-zinc-400 break-words">
                    IP: {s.ipAddress || 'Unknown'} · Last active {new Date(s.lastUsedAt).toLocaleString()}
                  </div>
                </div>
                {!s.isCurrent && (
                  <button
                    onClick={() => revokeSession(s.id)}
                    aria-label="Revoke session"
                    className="min-w-[40px] min-h-[40px] p-2 rounded-lg border border-zinc-700 text-zinc-300 hover:text-[#FF3B41] flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

