import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Target,
  Mountain,
  MoreVertical,
  Pencil,
  Trash2,
  Brain,
  Plus,
  CalendarDays,
} from 'lucide-react';
import { CustomDatePicker } from './CustomDatePicker';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';

export const TodaySchedule = ({
  displayTasks,
  weeklyGoals,
  longTermGoals,
  selectedDate = new Date(),
  onDateChange,
  onOpenModal,
  onAIOptimize,
  onTaskToggle,
  onEdit,
  onDelete,
}: {
  displayTasks: any[];
  weeklyGoals?: any[];
  longTermGoals?: any[];
  selectedDate?: Date;
  onDateChange: (date: Date) => void;
  onOpenModal: () => void;
  onAIOptimize: () => void;
  onTaskToggle?: (taskId: string, currentStatus: string) => void;
  onEdit?: (task: any) => void;
  onDelete?: (id: string, type: 'task' | 'weekly' | 'long-term') => void;
}) => {
  const isToday = new Date().toDateString() === selectedDate.toDateString();
  const dateLabel = isToday ? "Today's Schedule" : 'Schedule';
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  return (
    <div
      className={`lg:col-span-2 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] transition-colors ${
        activeMenuId ? 'relative z-50' : 'relative z-10'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-primary shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
              {dateLabel}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {displayTasks.length} {displayTasks.length === 1 ? 'task' : 'tasks'} scheduled
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <CustomDatePicker selectedDate={selectedDate} onDateChange={onDateChange} />
          <button
            type="button"
            onClick={onOpenModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold font-poppins transition-all active:scale-[0.98] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Objective
          </button>
          <button
            type="button"
            onClick={onAIOptimize}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-primary/30 text-[var(--text-primary)] text-xs font-medium font-poppins transition-all active:scale-[0.98] whitespace-nowrap"
          >
            <Brain className="w-3.5 h-3.5 text-primary" />
            AI Optimize
          </button>
        </div>
      </div>

      <div className="p-4 space-y-2.5">
        {displayTasks.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="w-5 h-5" />}
            title="Nothing scheduled yet"
            description="Add a study task or let AI optimize your day based on your weekly and long-term goals."
            action={
              <button
                type="button"
                onClick={onOpenModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Task
              </button>
            }
          />
        ) : (
          displayTasks.map((task, i) => {
            const linkedWG = weeklyGoals?.find((wg) => wg.id === task.weekly_goal_id);
            const linkedLTG = longTermGoals?.find((ltg) => ltg.id === task.long_term_goal_id);
            const isDone = task.status === 'done';
            const isInProgress = task.status === 'in-progress';

            return (
              <motion.div
                key={task.id || i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.25) }}
                className={`relative ${activeMenuId === task.id ? 'z-30' : 'z-10'}`}
              >
                <TactileCard
                  className={`group flex items-center gap-3.5 px-4 py-3.5 bg-[var(--surface-0)]/50 dark:bg-[var(--surface-2)]/40 ${
                    isDone ? 'opacity-75' : ''
                  }`}
                >
                  <button
                    type="button"
                    aria-label={isDone ? 'Mark task incomplete' : 'Mark task complete'}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onTaskToggle) onTaskToggle(task.id, task.status);
                    }}
                    className="shrink-0 hover:scale-105 active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : isInProgress ? (
                      <Circle className="w-5 h-5 text-primary fill-primary/15" />
                    ) : (
                      <Circle className="w-5 h-5 text-[var(--text-muted)] group-hover:text-primary transition-colors" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium font-poppins transition-colors truncate ${
                        isDone
                          ? 'text-[var(--text-muted)] line-through'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {task.time}
                      </span>
                      {task.estimated_hours > 0 && (
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          · {task.estimated_hours}h
                        </span>
                      )}
                      {linkedWG && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded-md">
                          <Target className="w-2.5 h-2.5" />
                          {linkedWG.goal || linkedWG.title}
                        </span>
                      )}
                      {linkedLTG && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-600 dark:text-purple-400 bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.5 rounded-md">
                          <Mountain className="w-2.5 h-2.5" />
                          {linkedLTG.title}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {task.priority === 'high' && (
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-rose-500 shrink-0"
                        aria-label="High priority"
                      />
                    )}
                    <StatusPill
                      label={isDone ? 'Done' : isInProgress ? 'In Progress' : 'Upcoming'}
                      variant={isDone ? 'success' : isInProgress ? 'primary' : 'neutral'}
                      dot
                    />

                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Task actions"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(activeMenuId === task.id ? null : task.id);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {activeMenuId === task.id && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(null);
                            }}
                          />
                          <div className="absolute right-0 top-9 w-32 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl shadow-xl py-1 z-40 font-poppins">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onEdit) onEdit(task);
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
                                if (onDelete) onDelete(task.id, 'task');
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
                </TactileCard>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};
