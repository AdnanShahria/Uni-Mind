import { Search, Plus } from 'lucide-react';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';

const CATEGORY_TABS = [
  { id: 'All', label: 'All' },
  { id: 'Department', label: 'Department' },
  { id: 'Batch', label: 'Batch' },
  { id: 'Research Group', label: 'Research' },
  { id: 'Interest Group', label: 'Interest' },
];

export const CommunitiesFilter = ({
  searchQuery,
  setSearchQuery,
  filter,
  setFilter,
  onCreateCommunity,
  isSearchModalOpen,
  setIsSearchModalOpen
}: {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filter: string;
  setFilter: (val: string) => void;
  onCreateCommunity: () => void;
  isSearchModalOpen: boolean;
  setIsSearchModalOpen: (val: boolean) => void;
}) => {
  return (
    <>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap lg:flex-nowrap">
        {/* Desktop Search */}
        <div className="hidden sm:flex flex-1 max-w-sm items-center gap-2.5 h-10 px-3.5 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] focus-within:border-primary/40 transition-colors">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            placeholder="Search communities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
        </div>

        {/* Category Tabs + Create Button */}
        <div className="flex items-center gap-2.5 w-full lg:w-auto justify-between sm:justify-end min-w-0">
          <SlidingTabs
            tabs={CATEGORY_TABS}
            activeTab={filter}
            onChange={setFilter}
          />

          <button
            type="button"
            onClick={onCreateCommunity}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Create Community</span>
          </button>
        </div>
      </div>

      {/* Mobile Search Modal */}
      <SpringModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        title="Search Communities"
        size="sm"
      >
        <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus-within:border-primary/40">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Search communities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setIsSearchModalOpen(false)}
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors"
          >
            Done
          </button>
        </div>
      </SpringModal>
    </>
  );
};
