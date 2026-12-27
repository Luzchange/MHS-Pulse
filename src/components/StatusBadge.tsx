import React from 'react';
import { ComplianceStatus } from '../types/mhs';

interface StatusBadgeProps {
  status: ComplianceStatus;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const styles: Record<ComplianceStatus, string> = {
    PASS: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    WATCH: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    BREACH: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  };

  const dot: Record<ComplianceStatus, string> = {
    PASS: 'bg-emerald-500',
    WATCH: 'bg-amber-500',
    BREACH: 'bg-rose-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold tracking-wide uppercase border rounded-full ${
        styles[status]
      } ${size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot[status]}`} />
      {status}
    </span>
  );
};
