import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { TactileCard } from '../libraries/bencho/TactileCard';
import { StatusPill } from '../libraries/transitions/StatusPill';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const trendingTopics = [
  { tag: '#QuantumComputing', posts: '2.4k' },
  { tag: '#MachineLearning', posts: '1.8k' },
  { tag: '#ResearchMethods', posts: '956' },
  { tag: '#LinearAlgebra', posts: '734' },
];

interface TrendingTopicsProps {
  onTagClick: (tag: string) => void;
  activeTag: string | null;
}

export const TrendingTopics = ({ onTagClick, activeTag }: TrendingTopicsProps) => {
  return (
    <motion.div
      variants={fadeIn}
      className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-poppins flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          Trending Topics
        </h3>
      </div>

      <div className="p-3 space-y-2">
        {trendingTopics.map((topic) => {
          const isActive = activeTag === topic.tag;
          return (
            <TactileCard
              key={topic.tag}
              onClick={() => onTagClick(topic.tag)}
              className={`flex items-center justify-between px-3.5 py-2.5 ${
                isActive
                  ? 'bg-primary/10 border-primary/35'
                  : 'bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)]'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold font-poppins truncate ${
                    isActive ? 'text-primary' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {topic.tag}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5">
                  {topic.posts} posts
                </p>
              </div>
              <StatusPill
                label={topic.posts}
                variant={isActive ? 'primary' : 'success'}
                className="text-[10px] px-2 py-0 tabular-nums shrink-0"
              />
            </TactileCard>
          );
        })}
      </div>
    </motion.div>
  );
};
