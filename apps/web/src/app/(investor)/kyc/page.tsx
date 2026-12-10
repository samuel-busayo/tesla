'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, ExternalLink, ShieldCheck } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface KycStatusPayload {
  id: string;
  status: string;
  tier: number;
  rejectionReason?: string | null;
  documents: Array<{
    id: string;
    type: string;
    mimeType: string;
    status: string;
    uploadedAt: string;
    signedUrl: string;
  }>;
}

export default function KycPage() {
  const queryClient = useQueryClient();
  const { refreshUser, toast } = useAuth();
  const [docType, setDocType] = useState('PASSPORT');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    idType: 'PASSPORT',
    idNumber: '',
    country: 'US',
    dateOfBirth: '1992-05-14',
    residentialAddress: '',
    requestedTier: 2,
  });

  const { data: kyc, isLoading } = useQuery({
    queryKey: ['my-kyc-status'],
    queryFn: () => apiRequest<KycStatusPayload>('/kyc/status'),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('type', docType);
      fd.append('file', file);
      await apiRequest('/kyc/documents', {
        method: 'POST',
        isFormData: true,
        body: fd,
      });
      await queryClient.invalidateQueries({ queryKey: ['my-kyc-status'] });
      toast('Document encrypted & uploaded privately', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/kyc/submit', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      await queryClient.invalidateQueries({ queryKey: ['my-kyc-status'] });
      await refreshUser();
      toast('KYC submitted for compliance review', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'KYC submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !kyc) return <SkeletonRows count={4} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">KYC Identity Verification</h1>
          <p className="text-xs text-zinc-400">
            Tier 1 Daily Limit: $5,000 USD · Tier 2 Daily Limit: $250,000 USD
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400">Tier {kyc.tier}</span>
          <StatusBadge status={kyc.status} />
        </div>
      </div>

      {kyc.rejectionReason && (
        <div className="p-4 rounded-2xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200">
          <strong>Declined Reason:</strong> {kyc.rejectionReason}
        </div>
      )}

      {/* Upload Section */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white flex items-start sm:items-center gap-2">
          <Upload size={17} className="text-[#E82127] shrink-0 mt-0.5 sm:mt-0" />
          <span>1. Upload Identity &amp; Address Documents (JPEG, PNG, or PDF up to 10MB)</span>
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="w-full sm:w-auto min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          >
            <option value="PASSPORT">International Passport</option>
            <option value="NATIONAL_ID">National ID</option>
            <option value="DRIVERS_LICENSE">Driver&apos;s License</option>
            <option value="UTILITY_BILL">Utility Bill / Proof of Address</option>
            <option value="SELFIE">Verification Selfie</option>
          </select>

          <label className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#18181E] border border-zinc-700 text-xs font-bold text-white cursor-pointer hover:border-[#E82127] flex items-center justify-center text-center">
            {uploading ? 'Validating magic bytes...' : 'Select File to Upload'}
            <input
              type="file"
              accept="image/png,image/jpeg,application/pdf"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {kyc.documents.length > 0 && (
          <div className="space-y-2 pt-2">
            {kyc.documents.map((doc) => (
              <div
                key={doc.id}
                className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0 break-all">
                  <span className="font-bold text-white">{doc.type}</span>
                  <span className="text-zinc-400 ml-2">({doc.mimeType})</span>
                </div>
                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                  <StatusBadge status={doc.status} />
                  <a
                    href={doc.signedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[36px] inline-flex items-center gap-1 text-[#E82127] font-semibold hover:underline"
                  >
                    Signed Preview <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submission Form */}
      {kyc.status !== 'APPROVED' && (
        <form
          onSubmit={handleSubmitKyc}
          className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4"
        >
          <h2 className="font-bold text-base text-white flex items-center gap-2">
            <ShieldCheck size={17} className="text-[#E82127] shrink-0" />
            2. Submit Compliance Profile
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1 min-w-0">
              <label className="text-xs font-semibold text-zinc-300">Document Type</label>
              <select
                value={form.idType}
                onChange={(e) => setForm((p) => ({ ...p, idType: e.target.value }))}
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              >
                <option value="PASSPORT">PASSPORT</option>
                <option value="NATIONAL_ID">NATIONAL_ID</option>
                <option value="DRIVERS_LICENSE">DRIVERS_LICENSE</option>
              </select>
            </div>
            <div className="space-y-1 min-w-0">
              <label className="text-xs font-semibold text-zinc-300">Document Number</label>
              <input
                required
                minLength={4}
                type="text"
                value={form.idNumber}
                onChange={(e) => setForm((p) => ({ ...p, idNumber: e.target.value }))}
                placeholder="A12345678"
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label className="text-xs font-semibold text-zinc-300">Country</label>
              <input
                required
                type="text"
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label className="text-xs font-semibold text-zinc-300">Date of Birth</label>
              <input
                required
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-300">Residential Address</label>
            <input
              required
              minLength={5}
              type="text"
              value={form.residentialAddress}
              onChange={(e) => setForm((p) => ({ ...p, residentialAddress: e.target.value }))}
              placeholder="742 Evergreen Terrace, Austin, TX"
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || kyc.documents.length === 0}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit for Compliance Review'}
          </button>
        </form>
      )}
    </div>
  );
}

