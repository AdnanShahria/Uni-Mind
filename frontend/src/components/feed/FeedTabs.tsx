import { motion } from 'framer-motion';
import { Filter } from 'lucide-react';
import { SlidingTabs, SlidingTabItem } from '../libraries/transitions/SlidingTabs';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

interface FeedTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const FEED_TABS: SlidingTabItem<string>[] = [
  { id: 'For You', label: 'For You' },
  { id: 'Following', label: 'Following' },
  { id: 'Trending', label: 'Trending' },
];

export const FeedTabs = ({ activeTab, setActiveTab }: FeedTabsProps) => {
  return (
    <motion.div variants={fadeIn} className="flex items-center justify-between gap-3">
      <SlidingTabs
        tabs={FEED_TABS}
        activeTab={activeTab}
        onChange={setActiveTab}
      />
      <button
        type="button"
        aria-label="Filter feed"
        className="w-9 h-9 rounded-xl flex items-center justify-center bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors shrink-0"
      >
        <Filter className="w-4 h-4" />
      </button>
    </motion.div>
  );
};
