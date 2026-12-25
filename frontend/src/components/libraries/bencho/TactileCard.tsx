import React from 'react';

export function TactileCard({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const interactive = Boolean(onClick);
  const Component = interactive ? 'button' : 'div';

  return (
    <Component
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] transition-all duration-200 hover:border-[var(--border-strong)] ${
        interactive
          ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'
          : ''
      } ${className}`}
    >
      {children}
    </Component>
  );
}
