import { motion } from 'framer-motion';
import {
  Award,
  Brain,
  Zap,
  FileText,
  CheckCircle,
  Flame,
  BookOpen,
  Users,
} from 'lucide-react';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: any;
  iconTint: string;
  unlocked: boolean;
  date?: string;
}

const ALL_BADGES: Badge[] = [
  {
    id: 'first_login',
    name: 'Early Bird',
    description: 'Joined UniMind in the first week.',
    icon: Zap,
    iconTint: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
    unlocked: true,
    date: 'May 20, 2026',
  },
  {
    id: 'note_ninja',
    name: 'Note Ninja',
    description: 'Uploaded 10 study notes.',
    icon: FileText,
    iconTint: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    unlocked: true,
    date: 'May 25, 2026',
  },
  {
    id: 'streak_7',
    name: '7-Day Streak',
    description: 'Studied for 7 consecutive days.',
    icon: Flame,
    iconTint: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20',
    unlocked: true,
    date: 'May 27, 2026',
  },
  {
    id: 'ai_scholar',
    name: 'AI Scholar',
    description: 'Generated 50 AI summaries.',
    icon: Brain,
    iconTint: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
    unlocked: false,
  },
  {
    id: 'collaborator',
    name: 'Collaborator',
    description: 'Joined 5 active communities.',
    icon: Users,
    iconTint: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    unlocked: false,
  },
  {
    id: 'bookworm',
    name: 'Deep Work',
    description: 'Spent 100 hours in study mode.',
    icon: BookOpen,
    iconTint: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    unlocked: false,
  },
];

export const TrophyRoom = ({ earnedBadgeIds }: { earnedBadgeIds: string[] }) => {
  const badges =
    earnedBadgeIds.length > 0
      ? ALL_BADGES.map((b) => ({ ...b, unlocked: earnedBadgeIds.includes(b.id) }))
      : ALL_BADGES;

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--text-primary)] font-outfit truncate">
              Trophy Room
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-poppins truncate">
              Achievements earned
            </p>
          </div>
        </div>
        <StatusPill label={`${unlockedCount}/${badges.length}`} variant="warning" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {badges.map((badge, idx) => {
          const Icon = badge.icon;
          return (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05, duration: 0.22 }}
            >
              <TactileCard
                className={`p-3.5 h-full flex flex-col justify-between ${
                  badge.unlocked
                    ? 'bg-[var(--surface-2)]/50'
                    : 'bg-[var(--surface-2)]/20 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? badge.iconTint
                        : 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {badge.unlocked && (
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] font-poppins leading-snug">
                    {badge.name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5 line-clamp-2 leading-snug">
                    {badge.description}
                  </p>
                </div>

                {badge.unlocked && badge.date && (
                  <p className="text-[10px] font-medium text-[var(--text-muted)] font-poppins mt-2">
                    {badge.date}
                  </p>
                )}
              </TactileCard>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
