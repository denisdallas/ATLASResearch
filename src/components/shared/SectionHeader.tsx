import React from 'react';

interface SectionHeaderProps {
  title: string;
  description: string;
  meta?: string;
  actions?: React.ReactNode;
}

export function SectionHeader({ title, description, meta, actions }: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
      <div className="min-w-0">
        {meta && (
          <div className="text-xs font-mono text-sky-400/90 tracking-wide mb-1">{meta}</div>
        )}
        <h1 className="text-2xl font-semibold text-slate-100 tracking-tight text-balance">
          {title}
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">{description}</p>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
}
