export function HeroSpotlight({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Static GPU-composited radial lighting — zero blur filter repaints */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[520px] opacity-80"
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 50% 10%, rgba(var(--color-primary-rgb), 0.18), rgba(139, 92, 246, 0.08) 45%, transparent 75%)',
          transform: 'translate(-50%, 0) translateZ(0)',
        }}
      />
      <div
        className="absolute top-[18%] -right-[10%] w-[640px] h-[480px] opacity-70"
        style={{
          background:
            'radial-gradient(circle at center, rgba(6, 182, 212, 0.10) 0%, transparent 70%)',
          transform: 'translateZ(0)',
        }}
      />
      <div
        className="absolute top-[30%] -left-[12%] w-[560px] h-[440px] opacity-65"
        style={{
          background:
            'radial-gradient(circle at center, rgba(139, 92, 246, 0.10) 0%, transparent 70%)',
          transform: 'translateZ(0)',
        }}
      />
    </div>
  );
}
