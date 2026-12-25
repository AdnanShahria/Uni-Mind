import { useState, useEffect } from 'react';
import { Sparkles, Loader2, AlertTriangle, ShieldCheck, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { callAI } from '../../utils/aiClient';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

export interface ProposedTask {
  title: string;
  date: string;
  estimated_hours: number;
  weekly_goal_id?: string;
  long_term_goal_id?: string;
}

interface AIOptimizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: any[];
  goals: any[];
  longTermGoals: any[];
  onApplySchedule: (newTasks: ProposedTask[]) => Promise<void>;
}

export const AIOptimizerModal = ({
  isOpen,
  onClose,
  tasks,
  goals,
  longTermGoals,
  onApplySchedule,
}: AIOptimizerModalProps) => {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<any | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  const runOptimization = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const prompt = `You are a professional study scheduler. Analyze this student's current goals and schedule.
      Today's Date: ${today}
      
      Tasks: ${JSON.stringify(tasks.map((t) => ({ title: t.title, date: t.date, status: t.status, priority: t.priority, est_hours: t.estimated_hours })))}
      Weekly Goals: ${JSON.stringify(goals.map((g) => ({ id: g.id, goal: g.goal || g.title, progress: g.progress })))}
      Long-Term Goals: ${JSON.stringify(longTermGoals.map((l) => ({ id: l.id, title: l.title, progress: l.progress })))}

      Provide a structured JSON output with these EXACT keys:
      {
        "workload_status": "Balanced" or "Overloaded" or "Underallocated",
        "workload_comment": "Short explanation of their time commitment.",
        "unlinked_warning": "Warning about tasks not connected to goals, or goals with no tasks scheduled.",
        "ai_tips": ["actionable tip 1", "actionable tip 2"],
        "suggested_distribution": [
          {"day": "Monday", "focus": "Task focus description", "hours": 2}
        ],
        "suggested_tasks": [
          {
            "title": "Clear actionable task title",
            "date": "YYYY-MM-DDTHH:MM:SSZ",
            "estimated_hours": 1.5,
            "weekly_goal_id": "the goal ID if it helps achieve a weekly goal (optional)",
            "long_term_goal_id": "the goal ID if it helps achieve a long term goal (optional)"
          }
        ]
      }
      Do not return any other conversational text. Return ONLY valid, stringified JSON. Ensure suggested_tasks is an array.`;

      const responseContent = await callAI([{ role: 'user', content: prompt }], {
        groqModel: 'llama-3.3-70b-versatile',
        temperature: 0.3,
        responseFormat: { type: 'json_object' },
      });
      const jsonMatch = (responseContent || '').match(/\{[\s\S]*\}/);
      const jsonResponse = JSON.parse(jsonMatch ? jsonMatch[0] : responseContent || '{}');
      setReport(jsonResponse);
    } catch (e) {
      console.error(e);
      setReport({
        workload_status: 'Balanced',
        workload_comment:
          'Your schedule is well-arranged. Ensure to break large objectives down into estimated study blocks.',
        unlinked_warning:
          'Ensure all tasks are linked to their parent goals for accurate progress updates.',
        ai_tips: [
          'Break large tasks into 45-minute focus intervals.',
          'Set aside review time at the end of the week.',
        ],
        suggested_distribution: [
          { day: "Today's Focus", focus: 'Action list goals', hours: 1.5 },
        ],
        suggested_tasks: [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      runOptimization();
    } else {
      setReport(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleApply = async () => {
    if (!report?.suggested_tasks || report.suggested_tasks.length === 0) {
      toast.error('No tasks to apply.');
      return;
    }
    setIsApplying(true);
    try {
      await onApplySchedule(report.suggested_tasks);
      toast.success('AI Schedule applied!');
      onClose();
    } catch {
      toast.error('Failed to apply schedule.');
    } finally {
      setIsApplying(false);
    }
  };

  const statusVariant =
    report?.workload_status === 'Balanced'
      ? 'success'
      : report?.workload_status === 'Overloaded'
      ? 'danger'
      : 'warning';

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="AI Auto-Scheduler"
      subtitle="Generates optimized study blocks aligned to your active goals"
    >
      <div className="space-y-5 font-poppins">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Generating optimal schedule...
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm">
              Calculating goal requirements and finding open focus blocks.
            </p>
          </div>
        ) : report ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 rounded-xl flex items-start gap-3">
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    report.workload_status === 'Balanced'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : report.workload_status === 'Overloaded'
                      ? 'bg-rose-500/10 text-rose-500'
                      : 'bg-amber-500/10 text-amber-500'
                  }`}
                >
                  {report.workload_status === 'Balanced' ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Workload
                    </span>
                    <StatusPill label={report.workload_status || 'Balanced'} variant={statusVariant} />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {report.workload_comment}
                  </p>
                </div>
              </div>

              <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 rounded-xl">
                <h4 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-2">
                  Strategy Tips
                </h4>
                <ul className="space-y-1.5">
                  {report.ai_tips?.slice(0, 2).map((tip: string, i: number) => (
                    <li
                      key={i}
                      className="text-xs text-[var(--text-secondary)] flex items-start gap-2 leading-relaxed"
                    >
                      <span className="text-primary font-bold shrink-0">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-3 font-outfit">
                <PlusCircle className="w-4 h-4 text-emerald-500" />
                Proposed AI Schedule
              </h4>
              {report.suggested_tasks && report.suggested_tasks.length > 0 ? (
                <div className="space-y-2">
                  {report.suggested_tasks.map((task: any, idx: number) => {
                    const dateObj = new Date(task.date);
                    const isToday = dateObj.toDateString() === new Date().toDateString();
                    return (
                      <div
                        key={idx}
                        className="bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3.5 rounded-xl flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <h5 className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {task.title}
                          </h5>
                          <div className="flex items-center gap-2 mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                            <span className={isToday ? 'text-primary font-medium' : ''}>
                              {isToday
                                ? 'Today'
                                : dateObj.toLocaleDateString(undefined, {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                            </span>
                            <span>·</span>
                            <span>{task.estimated_hours}h est.</span>
                          </div>
                        </div>
                        {(task.weekly_goal_id || task.long_term_goal_id) && (
                          <StatusPill label="Goal Linked" variant="primary" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-[var(--text-muted)] bg-[var(--surface-1)] p-4 rounded-xl border border-[var(--border-subtle)]">
                  No new tasks suggested at this time. You&apos;re on track!
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="py-6 text-center text-[var(--text-muted)] text-xs">
            Could not generate schedule. Please try again.
          </div>
        )}

        <div className="flex justify-between items-center border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={runOptimization}
            disabled={loading}
            className="px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Regenerate
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={loading || isApplying || !report?.suggested_tasks?.length}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isApplying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <PlusCircle className="w-3.5 h-3.5" />
              )}
              {isApplying ? 'Applying...' : 'Apply AI Schedule'}
            </button>
          </div>
        </div>
      </div>
    </SpringModal>
  );
};
