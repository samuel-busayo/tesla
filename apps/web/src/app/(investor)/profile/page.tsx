'use client';

import { useState } from 'react';
import { UserCircle, ShieldCheck } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';

export default function ProfilePage() {
  const { user, refreshUser, toast } = useAuth();

  const [profileForm, setProfileForm] = useState({
    firstName: user?.profile?.firstName || '',
    lastName: user?.profile?.lastName || '',
    phone: user?.phone || '',
    nationality: user?.profile?.nationality || 'US',
    primaryCurrency: user?.primaryCurrency || 'USD',
    taxResidency: user?.taxResidency || 'US',
    beneficiaryName: user?.beneficiary?.name || '',
    beneficiaryRelationship: user?.beneficiary?.relationship || '',
    beneficiaryEmail: user?.beneficiary?.email || '',
  });

  const [riskTolerance, setRiskTolerance] = useState<'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE'>(
    (user?.riskTolerance as 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE') || 'MODERATE',
  );
  const [horizon, setHorizon] = useState(
    String(user?.suitabilityProfile?.horizon || 'MEDIUM_TERM'),
  );
  const [sourceOfFunds, setSourceOfFunds] = useState(
    String(user?.suitabilityProfile?.sourceOfFunds || 'EMPLOYMENT_AND_SAVINGS'),
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSuitability, setSavingSuitability] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/users/me', {
        method: 'PUT',
        body: JSON.stringify({
          firstName: profileForm.firstName,
          lastName: profileForm.lastName,
          phone: profileForm.phone,
          nationality: profileForm.nationality,
          primaryCurrency: profileForm.primaryCurrency,
          taxResidency: profileForm.taxResidency,
          ...(profileForm.beneficiaryName && profileForm.beneficiaryRelationship
            ? {
              beneficiary: {
                name: profileForm.beneficiaryName,
                relationship: profileForm.beneficiaryRelationship,
                ...(profileForm.beneficiaryEmail ? { email: profileForm.beneficiaryEmail } : {}),
              },
            }
            : {}),
        }),
      });
      await refreshUser();
      toast('Profile and beneficiary saved', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSuitability = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSuitability(true);
    try {
      await apiRequest('/users/me/suitability', {
        method: 'PUT',
        body: JSON.stringify({
          riskTolerance,
          suitabilityProfile: { horizon, sourceOfFunds },
        }),
      });
      await refreshUser();
      toast('Investor risk & suitability profile updated', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Update failed', 'error');
    } finally {
      setSavingSuitability(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Investor Profile &amp; Risk Suitability</h1>
        <p className="text-xs text-zinc-400">
          Manage personal details, primary currency, tax residency, next-of-kin beneficiary, and risk mandate
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4"
      >
        <h2 className="font-bold text-base text-white flex items-center gap-2">
          <UserCircle size={18} className="text-[#E82127] shrink-0" /> Personal, Tax &amp; Beneficiary Details
        </h2>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">First Name</label>
            <input
              required
              value={profileForm.firstName}
              onChange={(e) => setProfileForm((p) => ({ ...p, firstName: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Last Name</label>
            <input
              required
              value={profileForm.lastName}
              onChange={(e) => setProfileForm((p) => ({ ...p, lastName: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Primary Display Currency</label>
            <select
              value={profileForm.primaryCurrency}
              onChange={(e) => setProfileForm((p) => ({ ...p, primaryCurrency: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="NGN">NGN (₦)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Tax Residency Country</label>
            <input
              value={profileForm.taxResidency}
              onChange={(e) => setProfileForm((p) => ({ ...p, taxResidency: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Beneficiary Full Name</label>
            <input
              value={profileForm.beneficiaryName}
              onChange={(e) => setProfileForm((p) => ({ ...p, beneficiaryName: e.target.value }))}
              placeholder="Next of kin"
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Beneficiary Relationship</label>
            <input
              value={profileForm.beneficiaryRelationship}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, beneficiaryRelationship: e.target.value }))
              }
              placeholder="Spouse / Sibling / Parent"
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold"
        >
          {savingProfile ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <form
        onSubmit={handleSaveSuitability}
        className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4"
      >
        <h2 className="font-bold text-base text-white flex items-center gap-2">
          <ShieldCheck size={18} className="text-emerald-400 shrink-0" /> Investor Risk &amp; Suitability Questionnaire
        </h2>

        <div className="grid sm:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Risk Tolerance</label>
            <select
              value={riskTolerance}
              onChange={(e) =>
                setRiskTolerance(e.target.value as 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE')
              }
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              <option value="CONSERVATIVE">Conservative</option>
              <option value="MODERATE">Moderate</option>
              <option value="AGGRESSIVE">Aggressive</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Investment Horizon</label>
            <select
              value={horizon}
              onChange={(e) => setHorizon(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              <option value="SHORT_TERM">Short Term (&lt; 6 mos)</option>
              <option value="MEDIUM_TERM">Medium Term (6–24 mos)</option>
              <option value="LONG_TERM">Long Term (2+ years)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Source of Funds</label>
            <select
              value={sourceOfFunds}
              onChange={(e) => setSourceOfFunds(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              <option value="EMPLOYMENT_AND_SAVINGS">Employment &amp; Savings</option>
              <option value="BUSINESS_INCOME">Business Income</option>
              <option value="INVESTMENT_PROCEEDS">Investment Proceeds</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingSuitability}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#18181E] border border-zinc-700 text-white text-xs font-bold hover:border-[#E82127]"
        >
          {savingSuitability ? 'Updating...' : 'Update Suitability Profile'}
        </button>
      </form>
    </div>
  );
}

