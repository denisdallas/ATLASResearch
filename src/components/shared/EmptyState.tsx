import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="border border-dashed border-[#243247] bg-[#0D131D]/70 rounded-md px-6 py-10 text-center flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-md bg-[#131C2B] border border-[#1E293B] flex items-center justify-center text-slate-400 mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      <p className="text-xs text-slate-400 mt-1.5 max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
