import { CalendarDays } from 'lucide-react';
import { useEffect } from 'react';
import { useTopBarContext } from '../../contexts/TopBarContext';

interface PlannerHeaderProps {
  userName: string;
}

export const PlannerHeader = ({ userName }: PlannerHeaderProps) => {
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex items-center justify-between gap-3 w-full pr-2">
        <div className="min-w-0 flex flex-col shrink-0">
          <h1 className="text-lg sm:text-xl font-semibold font-outfit text-[var(--text-primary)] tracking-tight flex items-center gap-2 truncate">
            <CalendarDays className="w-5 h-5 text-primary shrink-0" />
            {userName}&apos;s Planner
          </h1>
          <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5 hidden lg:block">
            Structured schedule and goal tracking for peak focus
          </p>
        </div>
      </div>
    );
    return () => setLeftContent(null);
  }, [userName, setLeftContent]);

  return null;
};
