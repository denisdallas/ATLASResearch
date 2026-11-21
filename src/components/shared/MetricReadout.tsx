import React from 'react';

interface MetricReadoutProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  tone?: 'default' | 'cyan' | 'amber' | 'rose';
}

const TONE_CLASSES: Record<NonNullable<MetricReadoutProps['tone']>, string> = {
  default: 'text-slate-100',
  cyan: 'text-sky-300',
  amber: 'text-amber-300',
  rose: 'text-rose-400',
};

export function MetricReadout({
  label,
  value,
  unit,
  sublabel,
  tone = 'default',
}: MetricReadoutProps) {
  return (
    <div className="bg-[#0D131D] border border-[#1B2536] rounded px-3 py-2.5">
      <div className="text-[11px] font-medium text-slate-400 tracking-wide truncate">
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={`font-mono tabular-nums text-lg font-semibold ${TONE_CLASSES[tone]}`}>
          {value}
        </span>
        {unit && <span className="font-mono text-xs text-slate-400">{unit}</span>}
      </div>
      {sublabel && (
        <div className="mt-0.5 text-[11px] font-mono text-slate-500 truncate">{sublabel}</div>
      )}
    </div>
  );
}
