import { motion } from 'framer-motion';

export function LiquidToggle({
  checked,
  onChange,
  label,
  disabled = false,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel || label || 'Toggle'}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onChange(!checked);
          }
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-0)] ${
          checked
            ? 'bg-primary border-primary/40'
            : 'bg-[var(--surface-2)] border-[var(--border-strong)]'
        } ${disabled ? 'cursor-not-allowed' : ''}`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 520, damping: 32 }}
          className={`pointer-events-none block h-4.5 w-4.5 rounded-full bg-white shadow-sm ${
            checked ? 'ml-auto' : 'mr-auto'
          }`}
          style={{ width: 18, height: 18 }}
        />
      </button>
      {label && (
        <span
          onClick={() => !disabled && onChange(!checked)}
          className={`text-sm font-medium text-[var(--text-primary)] select-none ${
            disabled ? 'cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
}
