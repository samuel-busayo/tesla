'use client';

import { useState } from 'react';
import { FileSpreadsheet, Download } from 'lucide-react';
import { apiDownloadBlob } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';

export default function StatementsPage() {
  const { toast } = useAuth();
  const [currency, setCurrency] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [downloading, setDownloading] = useState(false);

  const downloadStatement = async (format: 'pdf' | 'csv') => {
    setDownloading(true);
    try {
      const qs = new URLSearchParams({ format });
      if (currency) qs.set('currency', currency);
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const blob = await apiDownloadBlob(`/transactions/export?${qs.toString()}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tesla-invest-statement.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`Downloaded ${format.toUpperCase()} account statement`, 'success');
    } catch {
      toast('Statement export failed', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-black text-white">Account Statements</h1>
        <p className="text-xs text-zinc-400">
          Generate formal PDF or CSV statements directly from posted double-entry ledger records
        </p>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-5">
        <div className="flex items-center gap-3">
          <FileSpreadsheet size={20} className="text-[#E82127] shrink-0" />
          <h2 className="font-bold text-base text-white">Statement Filter Parameters</h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-zinc-300">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              <option value="">All Currencies</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="NGN">NGN</option>
            </select>
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-zinc-300">From Date</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-zinc-300">To Date</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={() => downloadStatement('pdf')}
            disabled={downloading}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <Download size={15} /> Download PDF Statement
          </button>
          <button
            onClick={() => downloadStatement('csv')}
            disabled={downloading}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-[#18181E] border border-zinc-700 text-white text-xs font-bold flex items-center justify-center gap-2"
          >
            <Download size={15} /> Download CSV Ledger
          </button>
        </div>
      </div>
    </div>
  );
}

