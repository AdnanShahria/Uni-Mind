import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mountain, MoreVertical, Pencil, Trash2, Clock } from 'lucide-react';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';

export const LongTermGoals = ({
  longTermGoals,
  tasks = [],
  weeklyGoals = [],
  onEdit,
  onDelete,
}: {
  longTermGoals: any[];
  tasks?: any[];
  weeklyGoals?: any[];
  onEdit?: (ltg: any) => void;
  onDelete?: (id: string, type: 'task' | 'weekly' | 'long-term') => void;
}) => {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const getLtgTasks = (ltgId: string) => {
    const linkedWgIds = weeklyGoals
      .filter((wg) => wg.long_term_goal_id === ltgId)
      .map((wg) => wg.id);
    return tasks.filter(
      (t) => t.long_term_goal_id === ltgId || (t.weekly_goal_id && linkedWgIds.includes(t.weekly_goal_id))
    );
  };

  const formatTimespan = (ltgId: string) => {
    const ltgTasks = getLtgTasks(ltgId);
    if (ltgTasks.length === 0) return 'No tasks scheduled';

    const dates = ltgTasks.map((t) => new Date(t.date).getTime()).sort((a, b) => a - b);
    const start = new Date(dates[0]);
    const end = new Date(dates[dates.length - 1]);
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return start.toDateString() === end.toDateString() ? fmt(start) : `${fmt(start)} – ${fmt(end)}`;
  };

  const getLtgHours = (ltgId: string) =>
    getLtgTasks(ltgId).reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0);

  return (
    <div
      className={`rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] transition-colors ${
        activeMenuId ? 'relative z-50' : 'relative z-10'
      }`}
    >
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-purple-500 shrink-0">
          <Mountain className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
          Long-Term Goals
        </h3>
      </div>

      <div className="p-4 space-y-2.5">
        {longTermGoals.length === 0 ? (
          <EmptyState
            icon={<Mountain className="w-5 h-5" />}
            title="No long-term goals"
            description="Define semester milestones to connect your weekly goals and daily tasks."
          />
        ) : (
          longTermGoals.map((item, i) => {
            const timespanText = formatTimespan(item.id);
            const totalHours = getLtgHours(item.id);
            const pct = Math.min(Math.max(item.progress || 0, 0), 100);

            return (
              <motion.div
                key={item.id || i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(0.08 + i * 0.05, 0.25) }}
                className={`relative ${activeMenuId === item.id ? 'z-30' : 'z-10'}`}
              >
                <TactileCard className="p-3.5 bg-[var(--surface-0)]/50 dark:bg-[var(--surface-2)]/40 group">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-sm text-[var(--text-primary)] font-poppins font-medium leading-snug truncate flex-1">
                      {item.title || item.goal}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusPill
                        label={`${pct}%`}
                        variant={pct >= 100 ? 'success' : 'info'}
                      />
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="Long-term goal actions"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === item.id ? null : item.id);
                          }}
                          className="p-1 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                        {activeMenuId === item.id && (
                          <>
                            <div
                              className="fixed inset-0 z-30"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(null);
                              }}
                            />
                            <div className="absolute right-0 top-7 w-28 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl shadow-xl py-1 z-40 font-poppins">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onEdit) onEdit(item);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
                              >
                                <Pencil className="w-3 h-3 text-primary" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onDelete) onDelete(item.id, 'long-term');
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-2"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-2.5 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      {timespanText}
                    </span>
                    {totalHours > 0 && <span className="tabular-nums">· {totalHours}h est.</span>}
                  </div>

                  <div className="relative w-full h-2 bg-[var(--surface-2)] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        pct >= 100 ? 'bg-emerald-500' : 'bg-primary'
                      }`}
                    />
                  </div>
                </TactileCard>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};
