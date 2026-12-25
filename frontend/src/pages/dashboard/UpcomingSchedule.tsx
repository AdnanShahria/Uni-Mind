import { motion } from 'framer-motion';
import { Calendar, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusPill, StatusPillVariant } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const getPriorityVariant = (color?: string): StatusPillVariant => {
  if (!color) return 'neutral';
  if (color.includes('red') || color.includes('rose')) return 'danger';
  if (color.includes('amber') || color.includes('orange') || color.includes('yellow')) return 'warning';
  if (color.includes('emerald') || color.includes('green')) return 'success';
  return 'info';
};

export const UpcomingSchedule = ({ upcomingTasks }: { upcomingTasks: any[] }) => {
  const navigate = useNavigate();

  return (
    <motion.div
      variants={fadeIn}
      className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-poppins flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          Upcoming
        </h3>
        <button
          type="button"
          onClick={() => navigate('/app/planner')}
          className="text-xs text-primary hover:opacity-80 font-medium font-poppins flex items-center gap-1 transition-opacity"
        >
          Planner <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3 space-y-1">
        {upcomingTasks.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-5 h-5" />}
            title="No upcoming tasks"
            description="Your schedule is clear. Plan study blocks or deadlines to stay ahead."
            action={
              <button
                type="button"
                onClick={() => navigate('/app/planner')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:border-primary/40 hover:text-primary transition-colors font-poppins"
              >
                Open Planner
              </button>
            }
          />
        ) : (
          upcomingTasks.map((task, i) => {
            const variant = getPriorityVariant(task.color);
            return (
              <motion.button
                key={task.id || i}
                type="button"
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.25 }}
                onClick={() => navigate('/app/planner')}
                className="w-full text-left flex items-center justify-between gap-3 px-3 py-3 rounded-xl hover:bg-[var(--surface-2)] border border-transparent hover:border-[var(--border-subtle)] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-2.5 h-2.5 rounded-full ${task.color || 'bg-primary'} shrink-0`} />
                  <p className="text-[13px] font-medium text-[var(--text-primary)] font-poppins truncate group-hover:text-primary transition-colors">
                    {task.title}
                  </p>
                </div>
                <StatusPill
                  label={task.date || 'Soon'}
                  variant={variant}
                  className="text-[10px] px-2 py-0.5 tabular-nums shrink-0"
                />
              </motion.button>
            );
          })
        )}
      </div>
    </motion.div>
  );
};
