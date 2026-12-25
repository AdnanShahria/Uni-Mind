import { motion } from 'framer-motion';
import { Users, Plus, Check } from 'lucide-react';
import { useState } from 'react';
import { TactileCard } from '../libraries/bencho/TactileCard';
import { StatusPill } from '../libraries/transitions/StatusPill';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const suggestedGroups = [
  {
    name: 'Quantum Computing Lab',
    members: '342',
    tile: 'bg-primary/10 text-primary border-primary/20',
  },
  {
    name: 'AI Ethics Discussion',
    members: '128',
    tile: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  {
    name: 'Research Paper Writing',
    members: '256',
    tile: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
];

export const SuggestedGroups = () => {
  const [joinedGroups, setJoinedGroups] = useState<string[]>([]);

  const toggleJoin = (groupName: string) => {
    setJoinedGroups((prev) =>
      prev.includes(groupName)
        ? prev.filter((g) => g !== groupName)
        : [...prev, groupName]
    );
  };

  return (
    <motion.div
      variants={fadeIn}
      className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-poppins flex items-center gap-2">
          <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          Suggested Groups
        </h3>
      </div>

      <div className="p-3 space-y-2">
        {suggestedGroups.map((group) => {
          const isJoined = joinedGroups.includes(group.name);
          return (
            <TactileCard
              key={group.name}
              onClick={() => toggleJoin(group.name)}
              className="flex items-center justify-between gap-3 p-3 bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${group.tile}`}
                >
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] font-poppins truncate">
                    {group.name}
                  </p>
                  <div className="mt-1">
                    <StatusPill
                      label={`${group.members} members`}
                      variant="neutral"
                      className="text-[10px] px-2 py-0"
                    />
                  </div>
                </div>
              </div>
              <span
                aria-label={isJoined ? 'Joined group' : 'Join group'}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                  isJoined
                    ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                    : 'bg-primary/10 border-primary/20 text-primary'
                }`}
              >
                {isJoined ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </span>
            </TactileCard>
          );
        })}
      </div>
    </motion.div>
  );
};
