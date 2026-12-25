import React from 'react';
import { EmptyState } from './EmptyState';
import { SkeletonLoader } from './SkeletonLoader';

export function DataTable<T>({
  columns,
  rows,
  keyExtractor,
  emptyTitle = 'No data found',
  emptyDescription = 'Try adjusting your filters.',
  loading = false,
}: {
  columns: {
    key: string;
    label: string;
    render: (row: T) => React.ReactNode;
    className?: string;
  }[];
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
}) {
  if (loading) {
    return <SkeletonLoader variant="table" lines={5} />;
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-2)]/60">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap ${
                    col.className || ''
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map((row) => (
              <tr
                key={keyExtractor(row)}
                className="hover:bg-[var(--surface-2)]/50 transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-sm text-[var(--text-primary)] ${
                      col.className || ''
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
