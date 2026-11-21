import React from 'react';

interface PanelProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
  noPadding = false,
}: PanelProps) {
  return (
    <section
      className={`bg-[#111824] border border-[#1E293B] rounded-md flex flex-col ${className}`}
    >
      {(title || action) && (
        <header className="px-4 py-3 border-b border-[#1E293B] flex items-center justify-between gap-4">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold text-slate-100 tracking-wide truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-slate-400 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={noPadding ? 'flex-1 min-h-0' : 'p-4 flex-1 min-h-0'}>{children}</div>
    </section>
  );
}
