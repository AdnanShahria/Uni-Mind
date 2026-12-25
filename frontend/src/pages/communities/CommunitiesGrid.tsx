import { motion } from 'framer-motion';
import { Users, MessageSquare, UserPlus, Lock, Shield, ArrowRight, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill, type StatusPillVariant } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

const TYPE_META: Record<string, { gradient: string; accent: string; pillVariant: StatusPillVariant }> = {
  'Department':     { gradient: 'from-blue-500/20 via-cyan-500/10 to-transparent',    accent: 'bg-blue-500',    pillVariant: 'primary' },
  'Batch':          { gradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',  accent: 'bg-emerald-500', pillVariant: 'success' },
  'Research Group': { gradient: 'from-violet-500/20 via-purple-500/10 to-transparent', accent: 'bg-violet-500',  pillVariant: 'info' },
  'Interest Group': { gradient: 'from-amber-500/20 via-orange-500/10 to-transparent',  accent: 'bg-amber-500',   pillVariant: 'warning' },
};

const fallbackMeta: { gradient: string; accent: string; pillVariant: StatusPillVariant } = {
  gradient: 'from-slate-500/15 via-slate-500/5 to-transparent',
  accent: 'bg-slate-500',
  pillVariant: 'neutral',
};

export const CommunitiesGrid = ({
  displayCommunities,
  isLoading,
  onJoin,
  onCreateCommunity,
}: {
  displayCommunities: any[];
  isLoading: boolean;
  onJoin?: (communityId: string) => void;
  onCreateCommunity?: () => void;
}) => {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonLoader key={i} variant="card" lines={4} />
        ))}
      </div>
    );
  }

  if (displayCommunities.length === 0) {
    return (
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] py-8">
        <EmptyState
          icon={<Globe className="w-6 h-6" />}
          title="No communities found"
          description="Try adjusting your search or category filter, or start a new academic community."
          action={
            onCreateCommunity ? (
              <button
                type="button"
                onClick={onCreateCommunity}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors"
              >
                Create Community
              </button>
            ) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {displayCommunities.map((community, i) => {
        const meta = TYPE_META[community.type] ?? fallbackMeta;
        return (
          <motion.div
            key={community.id || i}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(i * 0.04, 0.24) }}
            className="h-full"
          >
            <TactileCard className="group h-full flex flex-col overflow-hidden hover:-translate-y-0.5">
              {/* Banner */}
              <div
                onClick={() => navigate(`/app/communities/${community.id}`)}
                className={`relative h-12 shrink-0 bg-gradient-to-br ${meta.gradient} cursor-pointer`}
              >
                <div className={`absolute top-0 left-0 right-0 h-[2px] ${meta.accent} opacity-75`} />
                {community.visibility === 'private' && (
                  <div className="absolute top-2.5 right-3">
                    <StatusPill label="Private" variant="neutral" className="py-0 px-2 text-[10px]" />
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="flex flex-col flex-1 px-4 pb-4 gap-3">
                {/* Logo + Name */}
                <div
                  onClick={() => navigate(`/app/communities/${community.id}`)}
                  className="flex items-end gap-3 -mt-6 cursor-pointer"
                >
                  <div className="shrink-0 z-10">
                    {community.logo_url ? (
                      <img
                        src={community.logo_url}
                        alt={community.name}
                        className="w-12 h-12 rounded-xl object-cover border-[3px] border-[var(--surface-1)] shadow-sm ring-1 ring-[var(--border-subtle)]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[var(--surface-2)] border-[3px] border-[var(--surface-1)] shadow-sm ring-1 ring-[var(--border-subtle)] flex items-center justify-center text-xl">
                        {community.icon}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pb-0.5">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug truncate group-hover:text-primary transition-colors">
                      {community.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <StatusPill label={community.type} variant={meta.pillVariant} className="py-0 px-2 text-[10px]" />
                      {community.visibility === 'private' && (
                        <Lock className="w-3 h-3 text-[var(--text-muted)]" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                {community.description && (
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {community.description}
                  </p>
                )}

                {/* Stats */}
                <div className="flex items-center gap-3 mt-auto pt-2.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    <span className="font-semibold text-[var(--text-primary)]">{community.members}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="font-semibold text-[var(--text-primary)]">{community.posts}</span>
                  </span>
                  <span className="ml-auto flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {community.active} online
                  </span>
                </div>

                {/* Action */}
                <div>
                  {community.myRole ? (
                    <div className="flex items-center gap-2">
                      <StatusPill
                        label={community.myRole}
                        variant="info"
                        className="capitalize"
                      />
                      <button
                        type="button"
                        onClick={() => navigate(`/app/communities/${community.id}`)}
                        className="ml-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-xs text-white font-semibold transition-colors"
                      >
                        <Shield className="w-3 h-3 hidden" />
                        Open <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJoin?.(community.id)}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-primary hover:text-white border border-[var(--border-subtle)] hover:border-primary text-xs text-[var(--text-primary)] font-semibold transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Join Community
                    </button>
                  )}
                </div>
              </div>
            </TactileCard>
          </motion.div>
        );
      })}
    </div>
  );
};
