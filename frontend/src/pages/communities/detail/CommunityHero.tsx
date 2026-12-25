import { Users, MessageSquare, Globe, Lock, LogOut, Sparkles, ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { ROLE_HIERARCHY, type CommunityRole } from '../../../utils/communityRoles';
import { StatusPill } from '../../../components/libraries/transitions/StatusPill';

interface CommunityHeroProps {
  community: any;
  membersCount: number;
  postsCount: number;
  userRole: string | null;
  onJoin: () => void;
  onLeave: () => void;
  onBack: () => void;
}

export const CommunityHero = ({
  community,
  membersCount,
  postsCount,
  userRole,
  onJoin,
  onLeave,
  onBack,
}: CommunityHeroProps) => {
  const roleMeta = userRole ? ROLE_HIERARCHY[userRole as CommunityRole] : null;
  const isOwner = userRole === 'owner';

  return (
    <div className="pt-2 md:pt-3 pb-0 px-4 md:px-0">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 mb-2.5">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Communities</span>
          <span className="sm:hidden">Back</span>
        </button>
        <span className="text-xs text-[var(--text-muted)] hidden sm:inline">/</span>
        <span className="text-xs text-[var(--text-primary)] font-medium truncate max-w-[180px] md:max-w-[260px]">
          {community.name}
        </span>
      </div>

      {/* Hero Strip */}
      <div className="relative rounded-xl md:rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-1)]">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />

        <div className="relative flex items-center gap-3 md:gap-4 px-4 py-3.5 md:px-5 md:py-4">
          <div className="shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-xl md:text-2xl overflow-hidden">
            {(community.icon?.startsWith('http') || community.icon?.startsWith('data:')) ? (
              <img src={community.icon} alt={community.name} className="w-full h-full object-cover" />
            ) : (
              community.icon || '📚'
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-center lg:gap-4">
            <div className="flex items-center flex-wrap gap-2 mb-0.5 lg:mb-0">
              <h1 className="text-base md:text-lg font-semibold tracking-tight text-[var(--text-primary)] leading-tight truncate">
                {community.name}
              </h1>
              <StatusPill label={community.type} variant="neutral" className="hidden sm:inline-flex py-0 text-[10px]" />
              {community.visibility === 'private' ? (
                <span className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                  <Lock className="w-3 h-3" /> <span className="hidden sm:inline">Private</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                  <Globe className="w-3 h-3" /> <span className="hidden sm:inline">Public</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] tabular-nums">
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {membersCount}
              </span>
              <span className="flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" /> {postsCount}
              </span>
              {roleMeta && (
                <StatusPill label={`${roleMeta.emoji} ${roleMeta.label}`} variant="primary" className="py-0 text-[10px]" />
              )}
            </div>
          </div>

          <div className="shrink-0">
            {userRole ? (
              !isOwner && (
                <motion.button
                  type="button"
                  onClick={onLeave}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-xl transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Leave</span>
                </motion.button>
              )
            ) : (
              <motion.button
                type="button"
                onClick={onJoin}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" /> <span>Join</span>
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
