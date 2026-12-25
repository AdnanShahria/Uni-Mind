import React from 'react';

export function FlipFlashcard({
  front,
  back,
  flipped,
  onToggle,
  className = '',
}: {
  front: React.ReactNode;
  back: React.ReactNode;
  flipped: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={flipped ? 'Show card front' : 'Show card back'}
      onClick={onToggle}
      onKeyDown={handleKeyDown}
      className={`flashcard-3d cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl ${className}`}
    >
      <div className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}>
        <div className="flashcard-face rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 flex flex-col justify-center">
          {front}
        </div>
        <div className="flashcard-face flashcard-back rounded-2xl bg-[var(--surface-2)] border border-[var(--border-strong)] p-6 flex flex-col justify-center">
          {back}
        </div>
      </div>
    </div>
  );
}
