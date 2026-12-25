import { Globe, Search } from 'lucide-react';
import { useEffect } from 'react';
import { useTopBarContext } from '../../contexts/TopBarContext';

export const CommunitiesHeader = ({ onOpenSearch }: { onOpenSearch: () => void }) => {
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex items-center justify-between gap-3 w-full pr-2">
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/25 items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Globe className="w-4.5 h-4.5" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
              Communities
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] hidden sm:block">
              Join academic groups, departments, and research circles
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search communities"
            className="p-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
    return () => setLeftContent(null);
  }, [onOpenSearch, setLeftContent]);

  return null;
};
