'use client';

import Link from 'next/link';
import { Mail, Phone, Clock, ShieldCheck, Send, Building2, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { ApiClientError, apiRequest } from '../../lib/api-client';
import { useAuth } from '../../components/auth-provider';
import { PageHero } from '../../components/marketing-ui';

const OFFICES = [
  {
    name: 'Platform Operations (Demo)',
    loc: 'Austin, TX — Simulated Institutional Desk',
    type: 'Primary HQ',
    sla: '< 4h Response SLA',
  },
  {
    name: 'Multi-Currency Settlement',
    loc: 'USD · EUR · GBP · NGN Ledger Core',
    type: 'FX & Treasury',
    sla: '24/7 Atomic Clearing',
  },
  {
    name: 'Compliance & Maker-Checker Desk',
    loc: 'Tiered KYC Review & >= $50k Dual Sign-Off',
    type: 'Risk & AML',
    sla: 'Daily Audit Window',
  },
];

export default function TeslaContactPage() {
  const { toast } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    topic: 'General Retail Investment',
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiRequest('/contact', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      toast('Inquiry logged in database', 'success');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to submit inquiry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-10 w-full">
        <PageHero
          title="Contact Investor Support"
          subtitle="Reach our Investor Relations, Multi-Currency Settlement, or Compliance & KYC teams directly."
        />

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-5">
              <h2 className="font-extrabold text-xl text-white">Support Channels</h2>
              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E82127]/10 border border-[#E82127]/30 flex items-center justify-center text-[#E82127]">
                    <Phone size={18} />
                  </div>
                  <div>
                    <div className="font-bold text-white text-sm">+1 (800) 555-0194</div>
                    <div className="text-zinc-400">Investor Relations Hotline (Mon–Fri, 08:00–18:00 CT)</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E82127]/10 border border-[#E82127]/30 flex items-center justify-center text-[#E82127]">
                    <Mail size={18} />
                  </div>
                  <div>
                    <div className="font-bold text-white text-sm">support@teslainvest.portfolio.local</div>
                    <div className="text-zinc-400">Compliance, KYC &amp; Mandate Operations Desk</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E82127]/10 border border-[#E82127]/30 flex items-center justify-center text-[#E82127]">
                    <Clock size={18} />
                  </div>
                  <div>
                    <div className="font-bold text-white text-sm">24/7 Automated Ledger Desk</div>
                    <div className="text-zinc-400">Real-time HMAC webhook &amp; settlement monitoring</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3">
              <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
                <Building2 size={17} className="text-[#E82127]" />
                Settlement &amp; Compliance Hubs
              </h3>
              {OFFICES.map((off) => (
                <div key={off.name} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-white gap-2">
                    <span>{off.name}</span>
                    <span className="text-[10px] text-[#FF3B41]">{off.type}</span>
                  </div>
                  <div className="text-zinc-400">{off.loc}</div>
                  <div className="text-[10px] text-emerald-400 font-semibold">{off.sla}</div>
                </div>
              ))}
            </div>

            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-white">
                <KeyRound size={16} className="text-[#E82127]" />
                Portfolio Reviewer Seeded Logins
              </div>
              <p className="text-zinc-400 leading-relaxed">
                Test both the Investor submission flow and Admin operational dashboard after seeding the database:
              </p>
              <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800 font-mono text-[11px] space-y-1">
                <div className="text-zinc-300">Investor: investor@teslainvest.local / Investor@123!</div>
                <div className="text-zinc-300">Admin: admin@teslainvest.local / Admin@123456!</div>
              </div>
              <Link href="/login" className="inline-block text-[#E82127] font-bold hover:underline">
                Open Sign In Page →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 rounded-3xl bg-[#121216] border border-zinc-800 space-y-6">
            <div>
              <h2 className="font-black text-2xl text-white">Send Us a Direct Inquiry</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Our advisory and compliance teams review incoming inquiries in priority order.
              </p>
            </div>

            {submitted ? (
              <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                <h3 className="font-extrabold text-xl text-white">Inquiry Received</h3>
                <p className="text-xs text-zinc-300">
                  Your inquiry has been logged for advisor review and audit tracking.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: '', email: '', phone: '', topic: 'General Retail Investment', message: '' });
                  }}
                  className="px-6 py-2 rounded-full bg-zinc-800 text-xs font-bold text-white"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    type="text"
                    placeholder="Full Name *"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address *"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="tel"
                    placeholder="Phone Number (Optional)"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                  />
                  <select
                    value={form.topic}
                    onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                  >
                    <option>General Retail Investment</option>
                    <option>Institutional Fund Allocation</option>
                    <option>KYC &amp; Compliance Support</option>
                    <option>Multi-Currency &amp; Withdrawals</option>
                    <option>Maker-Checker / Security Cooldown</option>
                  </select>
                </div>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  placeholder="Message (at least 10 characters) *"
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                />
                <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                  <ShieldCheck size={16} className="text-emerald-400" />
                  <span>Encrypted transmission &amp; compliance audit logging enabled</span>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-xl bg-[#E82127] text-white font-extrabold text-xs hover:bg-[#C4181D] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? 'Submitting...' : 'Submit Inquiry'} <Send size={16} />
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
