export function SkeletonLoader({
  lines = 4,
  className = '',
  variant = 'page',
}: {
  lines?: number;
  className?: string;
  variant?: 'card' | 'table' | 'page';
}) {
  if (variant === 'card') {
    return (
      <div
        className={`rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 space-y-3 ${className}`}
        aria-busy="true"
        aria-label="Loading content"
      >
        <div className="h-4 w-1/3 rounded-md bg-[var(--surface-2)] td-shimmer" />
        <div className="h-8 w-1/2 rounded-md bg-[var(--surface-2)] td-shimmer" />
        {Array.from({ length: Math.max(0, lines - 2) }).map((_, i) => (
          <div key={i} className="h-3 w-full rounded-md bg-[var(--surface-2)] td-shimmer" />
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className={`rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden ${className}`}
        aria-busy="true"
        aria-label="Loading table"
      >
        <div className="h-10 bg-[var(--surface-2)]/70 border-b border-[var(--border-subtle)]" />
        <div className="divide-y divide-[var(--border-subtle)]">
          {Array.from({ length: lines }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <div className="h-3.5 w-1/4 rounded bg-[var(--surface-2)] td-shimmer" />
              <div className="h-3.5 w-1/3 rounded bg-[var(--surface-2)] td-shimmer" />
              <div className="h-3.5 w-1/6 rounded bg-[var(--surface-2)] td-shimmer ml-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-6 space-y-6 w-full max-w-6xl mx-auto ${className}`}
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-[var(--surface-2)] td-shimmer" />
        <div className="h-4 w-80 max-w-full rounded-md bg-[var(--surface-2)] td-shimmer" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 space-y-3"
          >
            <div className="h-3 w-20 rounded bg-[var(--surface-2)] td-shimmer" />
            <div className="h-7 w-24 rounded bg-[var(--surface-2)] td-shimmer" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-4 rounded bg-[var(--surface-2)] td-shimmer"
            style={{ width: `${Math.max(45, 100 - i * 12)}%` }}
          />
        ))}
      </div>
    </div>
  );
}
