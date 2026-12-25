import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export function MetricCard({
  label,
  value,
  delta,
  deltaPositive = true,
  icon,
  className = '',
}: {
  label: string;
  value: string | number;
  delta?: string;
  deltaPositive?: boolean;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors p-5 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)] tracking-wide">
            {label}
          </p>
          <p className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight tabular-nums mt-1.5">
            {value}
          </p>
        </div>
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-primary shrink-0">
            {icon}
          </div>
        )}
      </div>
      {delta && (
        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium">
          {deltaPositive ? (
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          )}
          <span
            className={
              deltaPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }
          >
            {delta}
          </span>
        </div>
      )}
    </div>
  );
}
