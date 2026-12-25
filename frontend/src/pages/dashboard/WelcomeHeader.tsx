import { CalendarDays } from 'lucide-react';
import { useEffect } from 'react';
import { useTopBarContext } from '../../contexts/TopBarContext';

export const WelcomeHeader = ({ userName }: { userName: string }) => {
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    const formattedDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    setLeftContent(
      <div className="flex items-center justify-between gap-2 md:gap-3 w-full min-w-0 overflow-hidden pr-1 md:pr-2">
        <div className="min-w-0">
          <h1 className="text-sm md:text-lg sm:text-xl font-bold font-outfit text-[var(--text-primary)] tracking-tight truncate">
            Welcome back, <span className="text-primary">{userName}</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] font-poppins mt-0.5 hidden md:block">
            Here is what is happening in your academic workspace today.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] font-poppins">
            <CalendarDays className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="whitespace-nowrap">{formattedDate}</span>
          </div>
        </div>
      </div>
    );
    return () => setLeftContent(null);
  }, [userName, setLeftContent]);

  return null;
};
