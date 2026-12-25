import { motion } from 'framer-motion';
import { BarChart3, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export const RecentActivity = ({
  displayActivity,
  isLoading,
}: {
  displayActivity: any[];
  isLoading: boolean;
}) => {
  const navigate = useNavigate();

  return (
    <motion.div
      variants={fadeIn}
      className="lg:col-span-2 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-poppins flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-primary" />
          Recent Activity
        </h3>
        <button
          type="button"
          onClick={() => navigate('/app/feed')}
          className="text-xs text-primary hover:opacity-80 font-medium font-poppins flex items-center gap-1 transition-opacity"
        >
          View All <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {isLoading ? (
          <div className="p-4">
            <SkeletonLoader variant="table" lines={4} />
          </div>
        ) : displayActivity.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="w-5 h-5" />}
            title="No recent activity"
            description="Your study sessions, uploaded notes, and community updates will appear here."
          />
        ) : (
          displayActivity.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={i}
                type="button"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05, duration: 0.25 }}
                onClick={() => navigate(item.path)}
                className="w-full text-left flex items-center gap-4 px-6 py-4 hover:bg-[var(--surface-2)]/70 transition-colors cursor-pointer group"
              >
                <div
                  className={`w-9 h-9 rounded-xl ${item.bgColor || 'bg-[var(--surface-2)]'} border border-[var(--border-subtle)] flex items-center justify-center shrink-0`}
                >
                  <Icon
                    className={`${item.color || 'text-primary'}`}
                    style={{ width: 18, height: 18 }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-[var(--text-primary)] font-poppins group-hover:text-primary transition-colors truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] font-poppins mt-0.5 truncate">
                    {item.subtitle}
                  </p>
                </div>
                <span className="text-[11px] text-[var(--text-muted)] font-poppins shrink-0 tabular-nums">
                  {item.time}
                </span>
              </motion.button>
            );
          })
        )}
      </div>
    </motion.div>
  );
};
