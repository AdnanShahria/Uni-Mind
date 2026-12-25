import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  StickyNote,
  Brain,
  Flame,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const FALLBACK_STATS = [
  {
    label: 'Notes Uploaded',
    value: '0',
    change: '+0 this week',
    icon: StickyNote,
    iconTint: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
    path: '/app/notes',
  },
  {
    label: 'AI Queries',
    value: '0',
    change: '+0 today',
    icon: Brain,
    iconTint: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
    path: '/app/ai',
  },
  {
    label: 'Study Streak',
    value: '0',
    change: 'days straight',
    icon: Flame,
    iconTint: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20',
    path: '/app/planner',
  },
  {
    label: 'Connections',
    value: '0',
    change: '+0 new peers',
    icon: Users,
    iconTint: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    path: '/app/communities',
  },
];

const getIconTint = (label: string) => {
  const key = label.toLowerCase();
  if (key.includes('note')) {
    return 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20';
  }
  if (key.includes('ai') || key.includes('quer')) {
    return 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20';
  }
  if (key.includes('streak') || key.includes('flame')) {
    return 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20';
  }
  if (key.includes('connect') || key.includes('peer')) {
    return 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20';
  }
  return 'text-primary bg-primary/10 border-primary/20';
};

export interface StatsGridProps {
  stats: any[];
  isLoading?: boolean;
  onRetry?: () => void;
}

export const StatsGrid = ({ stats, isLoading = false }: StatsGridProps) => {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 xl:gap-5 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonLoader key={i} variant="card" lines={2} className="h-[112px] p-4" />
        ))}
      </div>
    );
  }

  const displayStats = stats && stats.length > 0 ? stats : FALLBACK_STATS;

  return (
    <motion.div
      variants={fadeIn}
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 xl:gap-5 mb-6"
    >
      {displayStats.map((stat, i) => {
        const Icon = stat.icon || StickyNote;
        const rawVal = stat.value;
        const numericVal =
          typeof rawVal === 'number'
            ? rawVal
            : /^\d+(\.\d+)?$/.test(String(rawVal ?? '').trim())
            ? Number(String(rawVal).trim())
            : null;
        const iconTint = stat.iconTint || getIconTint(stat.label || '');

        return (
          <motion.div
            key={stat.label || i}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.28 }}
          >
            <TactileCard
              onClick={() => stat.path && navigate(stat.path)}
              className="p-4 sm:p-5 h-full group"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconTint}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </div>

              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] font-poppins truncate">
                {stat.label}
              </p>

              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-1">
                <p className="text-2xl sm:text-[26px] font-bold text-[var(--text-primary)] font-outfit leading-none tracking-tight">
                  {numericVal !== null ? (
                    <AnimatedCounter value={numericVal} duration={550} />
                  ) : (
                    stat.value ?? '0'
                  )}
                </p>
                {stat.change && (
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] font-poppins truncate">
                    {stat.change}
                  </p>
                )}
              </div>
            </TactileCard>
          </motion.div>
        );
      })}
    </motion.div>
  );
};
