import { Brain, PanelLeft } from 'lucide-react';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

interface HeaderProps {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const AITutorHeader = ({ isSidebarOpen, toggleSidebar }: HeaderProps) => {
  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          className={`p-2 rounded-xl transition-colors ${
            isSidebarOpen
              ? 'bg-[var(--surface-2)] text-[var(--text-primary)]'
              : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
          }`}
        >
          <PanelLeft className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 items-center justify-center text-primary">
          <Brain className="w-4.5 h-4.5" />
        </div>
        <div>
          <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            UniTutor
            <StatusPill label="Beta" variant="primary" className="py-0 px-2 text-[10px]" />
          </h1>
          <p className="text-[11px] text-[var(--text-muted)] hidden sm:block">
            Powered by advanced language models
          </p>
        </div>
      </div>
    </div>
  );
};
