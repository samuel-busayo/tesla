'use client';

import React from 'react';

export function PageHero({
  title,
  subtitle,
  rightSlot,
}: {
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="relative p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-[#121216] via-[#18181E] to-[#121216] border border-zinc-800 overflow-hidden shadow-2xl">
      <div className="absolute -top-12 right-0 w-96 h-96 bg-[#E82127]/10 blur-3xl pointer-events-none rounded-full" />
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">{subtitle}</p>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </div>
  );
}

function renderInlineFormatting(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-zinc-400">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-300 text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function MarkdownArticleBody({ content }: { content: string }) {
  const blocks = content.split(/\n\n+/);

  return (
    <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
      {blocks.map((block, i) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={i} className="text-2xl font-black text-white pt-2">
              {trimmed.slice(2)}
            </h2>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className="text-lg font-extrabold text-white pt-3 border-t border-zinc-800/80">
              {trimmed.slice(3)}
            </h3>
          );
        }

        const lines = trimmed.split('\n');
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return (
            <ul key={i} className="space-y-2 pl-1">
              {lines.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E82127] mt-2 shrink-0" />
                  <span>{renderInlineFormatting(line.trim().slice(2))}</span>
                </li>
              ))}
            </ul>
          );
        }

        return <p key={i}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}
