import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function AuthBackHomeLink() {
  return (
    <div className="flex items-center justify-start">
      <Link
        href="/"
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#121216] border border-zinc-800 hover:border-zinc-600 text-xs font-semibold text-zinc-200 hover:text-white transition-all active:scale-[0.98]"
      >
        <ArrowLeft size={15} className="text-[#E82127]" />
        <span>Back to Homepage</span>
      </Link>
    </div>
  );
}

