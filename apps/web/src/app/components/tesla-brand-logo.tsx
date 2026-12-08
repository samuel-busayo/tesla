'use client';

import Link from 'next/link';

interface TeslaBrandLogoProps {
  href?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function TeslaBrandLogo({
  href = '/',
  className = '',
  size = 'md',
}: TeslaBrandLogoProps) {
  const logoHeight = size === 'sm' ? 'h-4 sm:h-5' : size === 'lg' ? 'h-7 sm:h-8' : 'h-5.5 sm:h-6.5';

  return (
    <Link href={href} className={`inline-flex items-center gap-3 group cursor-pointer ${className}`}>
      <div className="flex items-center gap-3">
        {/* Official Reference Tesla Vector Wordmark (T E S L A) */}
        <svg
          className={`${logoHeight} w-auto text-[#E82127] fill-current group-hover:scale-[1.02] transition-transform shrink-0`}
          viewBox="0 0 220 35"
        >
          {/* T */}
          <path d="M0 0h36v8h-14v27h-8V8H0V0z"/>
          {/* E */}
          <path d="M46 0h36v8H46V0z M46 13.5h36v8H46v-8z M46 27h36v8H46v-8z"/>
          {/* S */}
          <path d="M92 0h36v8h-26v5h26v22H92v-8h26v-6H92V0z"/>
          {/* L */}
          <path d="M138 0h8v27h28v8h-36V0z"/>
          {/* A */}
          <path d="M184 0h36v35h-8v-27h-20v27h-8V0z"/>
        </svg>

        {/* INVEST Crimson Accent Tag */}
        <span className="font-extrabold tracking-widest text-[10px] sm:text-xs px-2.5 py-0.5 rounded bg-[#E82127] text-white shadow-md shadow-[#E82127]/30 uppercase">
          INVEST
        </span>
      </div>
    </Link>
  );
}

export function TeslaWordmarkLogo({ className = 'h-6 text-[#E82127]' }: { className?: string }) {
  return (
    <svg className={`${className} fill-current`} viewBox="0 0 220 35">
      {/* T */}
      <path d="M0 0h36v8h-14v27h-8V8H0V0z"/>
      {/* E */}
      <path d="M46 0h36v8H46V0z M46 13.5h36v8H46v-8z M46 27h36v8H46v-8z"/>
      {/* S */}
      <path d="M92 0h36v8h-26v5h26v22H92v-8h26v-6H92V0z"/>
      {/* L */}
      <path d="M138 0h8v27h28v8h-36V0z"/>
      {/* A */}
      <path d="M184 0h36v35h-8v-27h-20v27h-8V0z"/>
    </svg>
  );
}
