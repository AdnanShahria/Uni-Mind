import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Target,
  Layers,
  MoreVertical,
  Pencil,
  Trash2,
  Clock,
  Calendar as CalendarIcon,
  Sparkles,
} from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { ConfirmModal } from '../../components/ConfirmModal';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import toast from 'react-hot-toast';

export const WeeklyGoals = ({
  goals,
  longTermGoals,
  tasks = [],
  selectedDate = new Date(),
  onEdit,
  onDelete,
  onAIRebalance,
}: {
  goals: any[];
  longTermGoals?: any[];
  tasks?: any[];
  selectedDate?: Date;
  onEdit?: (wg: any) => void;
  onDelete?: (id: string, type: 'task' | 'weekly' | 'long-term') => void;
  onAIRebalance?: () => void;
}) => {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [viewSection, setViewSection] = useState<'all' | 'active-week'>('all');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const getStartOfWeek = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const startOfWeek = getStartOfWeek(selectedDate);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const thisWeekTasks = tasks.filter((t) => {
    const taskDate = new Date(t.date);
    return taskDate >= startOfWeek && taskDate <= new Date(endOfWeek.getTime() + 86400000);
  });

  const totalTasksForWeek = thisWeekTasks.length;
  const totalHoursForWeek = thisWeekTasks.reduce(
    (sum, t) => sum + (parseFloat(t.estimated_hours) || 0),
    0
  );

  const formatTimespan = (wgId: string) => {
    const linkedTasks = tasks.filter((t) => t.weekly_goal_id === wgId);
    if (linkedTasks.length === 0) return 'No tasks scheduled';

    const dates = linkedTasks.map((t) => new Date(t.date).getTime()).sort((a, b) => a - b);
    const start = new Date(dates[0]);
    const end = new Date(dates[dates.length - 1]);
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return start.toDateString() === end.toDateString() ? fmt(start) : `${fmt(start)} – ${fmt(end)}`;
  };

  const getWeeklyGoalHours = (wgId: string) =>
    tasks
      .filter((t) => t.weekly_goal_id === wgId)
      .reduce((sum, t) => sum + (parseFloat(t.estimated_hours) || 0), 0);

  const handleClearCompleted = () => setShowClearConfirm(true);

  const confirmClearCompleted = async () => {
    const completedGoals = goals.filter((wg) => {
      const progressPct =
        wg.target_segments > 0
          ? Math.round((wg.completed_segments / wg.target_segments) * 100)
          : wg.progress || 0;
      return progressPct >= 100;
    });

    try {
      for (const wg of completedGoals) {
        await turso.from('weekly_goals').delete().eq('id', wg.id);
      }
      toast.success('Completed goals cleared!');
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch {
      toast.error('Failed to clear completed goals');
    } finally {
      setShowClearConfirm(false);
    }
  };

  const displayedGoals =
    viewSection === 'all'
      ? goals
      : goals.filter((wg) => {
          const goalTasks = tasks.filter((t) => t.weekly_goal_id === wg.id);
          if (goalTasks.length === 0) return false;
          return goalTasks.some((t) => {
            const taskDate = new Date(t.date);
            return taskDate >= startOfWeek && taskDate <= new Date(endOfWeek.getTime() + 86400000);
          });
        });

  return (
    <div
      className={`rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] transition-colors ${
        activeMenuId || headerMenuOpen ? 'relative z-50' : 'relative z-10'
      }`}
    >
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between relative">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-rose-500 shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
            Weekly Goals
          </h3>
        </div>

        <div className="flex items-center gap-2 relative z-20">
          <button
            type="button"
            aria-label="Weekly goals options"
            onClick={() => setHeaderMenuOpen(!headerMenuOpen)}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {headerMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setHeaderMenuOpen(false)} />
              <div className="absolute right-0 top-9 w-48 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl shadow-xl py-1 z-40 font-poppins">
                <button
                  type="button"
                  onClick={() => {
                    setHeaderMenuOpen(false);
                    if (onAIRebalance) onAIRebalance();
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-primary hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Optimize Week
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeaderMenuOpen(false);
                    handleClearCompleted();
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2"
                >
                  Clear Completed Goals
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeaderMenuOpen(false);
                    setViewSection(viewSection === 'all' ? 'active-week' : 'all');
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-2 border-t border-[var(--border-subtle)]"
                >
                  View: {viewSection === 'all' ? 'Active Week Only' : 'All Goals'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex flex-col gap-2.5 bg-[var(--surface-0)]/40">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
            {viewSection === 'all' ? 'All Weekly Goals' : 'Active Week Plan'}
          </span>
          <span className="inline-flex items-center gap-1 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-lg px-2 py-0.5 text-[10px] text-[var(--text-secondary)] font-medium tabular-nums">
            <CalendarIcon className="w-3 h-3 text-primary" />
            {startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] px-3 py-2 rounded-xl text-center">
            <p className="text-[10px] text-[var(--text-muted)] font-medium">Week Tasks</p>
            <p className="text-sm font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
              {totalTasksForWeek}
            </p>
          </div>
          <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] px-3 py-2 rounded-xl text-center">
            <p className="text-[10px] text-[var(--text-muted)] font-medium">Est. Hours</p>
            <p className="text-sm font-semibold text-primary tabular-nums mt-0.5">
              {totalHoursForWeek}h
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-2.5">
        {displayedGoals.length === 0 ? (
          <EmptyState
            icon={<Target className="w-5 h-5" />}
            title="No weekly goals"
            description="Create a weekly goal to group your daily study blocks and track progress."
          />
        ) : (
          displayedGoals.map((item, i) => {
            const progressPct =
              item.target_segments > 0
                ? Math.round((item.completed_segments / item.target_segments) * 100)
                : item.progress || 0;
            const linkedLTG = longTermGoals?.find((ltg) => ltg.id === item.long_term_goal_id);
            const timespanText = formatTimespan(item.id);
            const goalHours = getWeeklyGoalHours(item.id);

            return (
              <motion.div
                key={item.id || i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(0.1 + i * 0.05, 0.3) }}
                className={`relative ${activeMenuId === item.id ? 'z-30' : 'z-10'}`}
              >
                <TactileCard className="p-3.5 bg-[var(--surface-0)]/50 dark:bg-[var(--surface-2)]/40 group">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[var(--text-primary)] font-poppins font-medium leading-snug truncate">
                        {item.goal || item.title}
                      </p>
                      {linkedLTG && (
                        <span className="text-[10px] text-[var(--text-muted)] font-poppins flex items-center gap-1 mt-0.5 truncate">
                          <Layers className="w-2.5 h-2.5 text-purple-500 shrink-0" />
                          {linkedLTG.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusPill
                        label={`${progressPct}%`}
                        variant={progressPct >= 100 ? 'success' : 'primary'}
                      />
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="Goal actions"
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
                                  if (onDelete) onDelete(item.id, 'weekly');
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
                    {goalHours > 0 && <span className="tabular-nums">· {goalHours}h est.</span>}
                    {item.target_segments > 0 && (
                      <span className="tabular-nums">
                        · {item.completed_segments}/{item.target_segments} tasks
                      </span>
                    )}
                  </div>

                  <div className="relative w-full h-1.5 bg-[var(--surface-2)] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(progressPct, 100)}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className={`absolute inset-y-0 left-0 rounded-full ${
                        progressPct >= 100 ? 'bg-emerald-500' : 'bg-primary'
                      }`}
                    />
                  </div>
                </TactileCard>
              </motion.div>
            );
          })
        )}
      </div>

      <ConfirmModal
        isOpen={showClearConfirm}
        title="Clear Completed Goals"
        message="Are you sure you want to clear all completed goals? This action cannot be undone."
        confirmText="Clear Goals"
        cancelText="Cancel"
        onConfirm={confirmClearCompleted}
        onCancel={() => setShowClearConfirm(false)}
        variant="danger"
      />
    </div>
  );
};
