import { motion } from 'framer-motion';
import { Crown, Star } from 'lucide-react';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

interface PodiumUser {
  id: string;
  name: string;
  score: number;
  avatar: string | null;
  rank: number;
  color?: string;
}

export const Podium = ({ topUsers }: { topUsers: PodiumUser[] }) => {
  // Reorder for 2 - 1 - 3 display
  const ordered = [
    topUsers.find((u) => u.rank === 2),
    topUsers.find((u) => u.rank === 1),
    topUsers.find((u) => u.rank === 3),
  ].filter(Boolean) as PodiumUser[];

  return (
    <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] px-4 sm:px-6 pt-12 pb-6">
      <div className="flex items-end justify-center gap-3 sm:gap-5">
        {ordered.map((user) => {
          const isFirst = user.rank === 1;
          const isSecond = user.rank === 2;
          const heightClass = isFirst ? 'min-h-[172px]' : isSecond ? 'min-h-[140px]' : 'min-h-[118px]';
          const accentBorder = isFirst
            ? 'border-amber-500/40 bg-amber-500/[0.06]'
            : isSecond
            ? 'border-slate-400/35 bg-[var(--surface-2)]/70'
            : 'border-orange-700/30 bg-orange-500/[0.04]';
          const avatarRing = isFirst
            ? 'border-amber-400 bg-gradient-to-br from-amber-400 to-amber-600'
            : isSecond
            ? 'border-slate-300 bg-gradient-to-br from-slate-400 to-slate-600'
            : 'border-orange-500/80 bg-gradient-to-br from-orange-600 to-amber-800';
          const rankVariant = isFirst ? 'warning' : isSecond ? 'neutral' : 'info';

          return (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28, delay: isFirst ? 0.05 : isSecond ? 0.12 : 0.18 }}
              className="flex-1 max-w-[190px] flex flex-col items-center"
            >
              {/* Avatar floating above card */}
              <div className="relative flex flex-col items-center mb-3">
                {isFirst && (
                  <Crown className="w-6 h-6 text-amber-500 mb-1" />
                )}
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 shadow-sm flex items-center justify-center font-bold text-lg text-white overflow-hidden ${avatarRing}`}
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    user.name.substring(0, 2).toUpperCase()
                  )}
                </div>
              </div>

              {/* Pedestal Card */}
              <TactileCard
                className={`w-full ${heightClass} p-3 sm:p-4 flex flex-col items-center justify-between text-center border ${accentBorder}`}
              >
                <StatusPill
                  label={`#${user.rank}`}
                  variant={rankVariant}
                  className="text-[11px] font-bold px-2.5"
                />

                <div className="w-full my-2">
                  <h3 className="text-[var(--text-primary)] font-semibold font-outfit text-sm sm:text-base truncate">
                    {user.name}
                  </h3>
                  <div className="mt-1 inline-flex items-center gap-1 text-primary font-bold text-sm sm:text-base font-outfit">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                    <AnimatedCounter value={user.score} duration={650} />
                  </div>
                </div>

                <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] font-poppins">
                  Knowledge Score
                </span>
              </TactileCard>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
