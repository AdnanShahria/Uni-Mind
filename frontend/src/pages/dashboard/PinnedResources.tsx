import { motion } from 'framer-motion';
import {
  Bookmark,
  ChevronRight,
  FileText,
  FileAudio,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export const PinnedResources = ({
  resources,
  isLoading,
}: {
  resources: any[];
  isLoading: boolean;
}) => {
  const navigate = useNavigate();

  return (
    <motion.div
      variants={fadeIn}
      className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-poppins flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          Pinned Resources
        </h3>
        <button
          type="button"
          onClick={() => navigate('/app/notes')}
          className="text-xs text-primary hover:opacity-80 font-medium font-poppins flex items-center gap-1 transition-opacity"
        >
          View Library <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-4">
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <SkeletonLoader key={i} variant="card" lines={2} className="h-[96px] p-4" />
            ))}
          </div>
        ) : resources.length === 0 ? (
          <EmptyState
            icon={<Upload className="w-5 h-5" />}
            title="No pinned resources yet"
            description="Upload lecture notes, slides, or PDFs to access your most important study materials here."
            action={
              <button
                type="button"
                onClick={() => navigate('/app/notes')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold font-poppins hover:brightness-110 transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Notes
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
            {resources.slice(0, 6).map((item, i) => {
              const isAudio = item.type === 'audio';
              return (
                <motion.div
                  key={item.id || i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.25 }}
                >
                  <TactileCard
                    onClick={() => navigate(item.path || '/app/notes')}
                    className="p-3.5 h-full bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)] group flex items-start gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        isAudio
                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400'
                          : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isAudio ? (
                        <FileAudio className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                      ) : (
                        <FileText className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-[13px] font-semibold text-[var(--text-primary)] font-poppins truncate group-hover:text-primary transition-colors">
                          {item.title}
                        </h4>
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-primary transition-colors shrink-0 mt-0.5" />
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] font-poppins truncate mt-0.5 mb-2.5">
                        {item.snippet || 'No description available'}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <StatusPill
                          label={(item.type || 'document').toString()}
                          variant={isAudio ? 'primary' : 'success'}
                          className="capitalize text-[10px] px-2 py-0"
                        />
                        <span className="text-[10px] text-[var(--text-muted)] font-poppins tabular-nums shrink-0">
                          {item.time}
                        </span>
                      </div>
                    </div>
                  </TactileCard>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};
