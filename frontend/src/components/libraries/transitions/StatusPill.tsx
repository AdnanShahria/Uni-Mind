export type StatusPillVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'primary';

const VARIANT_CLASSES: Record<StatusPillVariant, { wrap: string; dot: string }> = {
  neutral: {
    wrap: 'bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    dot: 'bg-[var(--text-muted)]',
  },
  success: {
    wrap: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  warning: {
    wrap: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25',
    dot: 'bg-amber-500',
  },
  danger: {
    wrap: 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25',
    dot: 'bg-rose-500',
  },
  info: {
    wrap: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 border-cyan-500/25',
    dot: 'bg-cyan-500',
  },
  primary: {
    wrap: 'bg-primary/12 text-primary border-primary/25',
    dot: 'bg-primary',
  },
};

export function StatusPill({
  label,
  variant = 'neutral',
  dot = false,
  className = '',
}: {
  label: string;
  variant?: StatusPillVariant;
  dot?: boolean;
  className?: string;
}) {
  const styles = VARIANT_CLASSES[variant];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${styles.wrap} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
