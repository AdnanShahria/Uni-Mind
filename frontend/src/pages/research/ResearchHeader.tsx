import { FlaskConical, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
import { ActionModal } from '../../components/ActionModal';
import { useTopBarContext } from '../../contexts/TopBarContext';

export const ResearchHeader = ({
  userName,
  onSubmit,
}: {
  userName: string;
  onSubmit?: (content: string) => Promise<void>;
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex items-center justify-between gap-3 w-full pr-2">
        <div className="min-w-0 flex flex-col shrink-0">
          <h1 className="text-lg sm:text-xl font-semibold font-outfit text-[var(--text-primary)] tracking-tight flex items-center gap-2 truncate">
            <FlaskConical className="w-5 h-5 text-primary shrink-0" />
            {userName}&apos;s Research Hub
          </h1>
          <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5 hidden lg:block">
            Manage papers, collaborations, and literature discovery
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold font-poppins transition-all active:scale-[0.98] shrink-0"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">New Project</span>
          <span className="inline sm:hidden">Project</span>
        </button>
      </div>
    );
    return () => setLeftContent(null);
  }, [userName, setIsModalOpen, setLeftContent]);

  return (
    <ActionModal
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      title="Start New Research Project"
      placeholder="Project description, objective, or team members..."
      actionText="Create Project"
      onSubmit={onSubmit}
    />
  );
};
