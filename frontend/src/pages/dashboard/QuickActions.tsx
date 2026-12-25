import { motion } from 'framer-motion';
import {
  GraduationCap,
  BarChart3,
  Timer,
  Brain,
  StickyNote,
  CalendarCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const actions = [
  {
    label: 'Exam Prep',
    icon: GraduationCap,
    tile: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    path: '/app/exam-prep',
  },
  {
    label: 'Analytics',
    icon: BarChart3,
    tile: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    path: '/app/analytics',
  },
  {
    label: 'Focus Studio',
    icon: Timer,
    tile: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    path: '/app/focus',
  },
  {
    label: 'Ask AI',
    icon: Brain,
    tile: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    path: '/app/ai',
  },
  {
    label: 'Notes',
    icon: StickyNote,
    tile: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    path: '/app/notes',
  },
  {
    label: 'Planner',
    icon: CalendarCheck,
    tile: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    path: '/app/planner',
  },
];

export const QuickActions = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      variants={fadeIn}
      className="p-5 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)]"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)] font-poppins">
          Quick Actions
        </h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <TactileCard
              key={action.path}
              onClick={() =>
                navigate(
                  action.path,
                  action.path === '/app/ai' ? { state: { newChat: Date.now() } } : undefined
                )
              }
              className="flex flex-col items-center justify-center gap-2.5 px-3 py-4 bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)] group"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${action.tile}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-center leading-tight text-xs font-semibold text-[var(--text-primary)] font-poppins">
                {action.label}
              </span>
            </TactileCard>
          );
        })}
      </div>
    </motion.div>
  );
};
