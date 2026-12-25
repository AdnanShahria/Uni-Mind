import { motion } from 'framer-motion';
import { Flame, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

interface RankUser {
  id: string;
  name: string;
  score: number;
  streak: number;
  avatar: string | null;
  rank: number;
  trend: 'up' | 'down' | 'same';
}

export const RankList = ({
  users,
  currentUserId,
}: {
  users: RankUser[];
  currentUserId: string;
}) => {
  return (
    <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden">
      <div className="grid grid-cols-[64px_1fr_84px_100px] sm:grid-cols-[80px_1fr_110px_140px] gap-3 px-4 py-3 bg-[var(--surface-2)]/60 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider font-poppins">
        <div className="text-center">Rank</div>
        <div>Scholar</div>
        <div className="text-center">Streak</div>
        <div className="text-right pr-2">Score</div>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {users.map((user, idx) => {
          const isMe = user.id === currentUserId;
          return (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(idx * 0.03, 0.25), duration: 0.22 }}
              className={`grid grid-cols-[64px_1fr_84px_100px] sm:grid-cols-[80px_1fr_110px_140px] gap-3 px-4 py-3.5 items-center transition-colors ${
                isMe
                  ? 'bg-primary/[0.08] hover:bg-primary/[0.12]'
                  : 'hover:bg-[var(--surface-2)]/50'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 tabular-nums">
                <span
                  className={`text-sm sm:text-base font-bold font-outfit ${
                    isMe ? 'text-primary' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {user.rank}
                </span>
                {user.trend === 'up' && (
                  <ArrowUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                )}
                {user.trend === 'down' && (
                  <ArrowDown className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
                {user.trend === 'same' && (
                  <Minus className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                )}
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center font-bold text-xs text-[var(--text-primary)] overflow-hidden shrink-0">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.name.substring(0, 2).toUpperCase()
                  )}
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-sm text-[var(--text-primary)] font-poppins truncate">
                    {user.name}
                  </span>
                  {isMe && (
                    <StatusPill
                      label="You"
                      variant="primary"
                      className="text-[10px] px-2 py-0"
                    />
                  )}
                </div>
              </div>

              <div className="flex items-center justify-center">
                <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 bg-orange-500/10 border border-orange-500/20 py-0.5 px-2.5 rounded-full text-xs font-semibold tabular-nums">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <AnimatedCounter value={user.streak} duration={450} />
                </span>
              </div>

              <div className="text-right pr-2 font-bold text-[var(--text-primary)] text-sm sm:text-base font-outfit tabular-nums">
                <AnimatedCounter value={user.score} duration={550} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
