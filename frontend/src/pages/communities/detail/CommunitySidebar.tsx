import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserCheck, Users, ChevronDown } from 'lucide-react';
import { ROLE_HIERARCHY, type CommunityRole } from '../../../utils/communityRoles';
import { StatusPill } from '../../../components/libraries/transitions/StatusPill';

interface CommunitySidebarProps {
  members: any[];
  onViewAllMembers: () => void;
}

export const CommunitySidebar = ({ members, onViewAllMembers }: CommunitySidebarProps) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="space-y-3.5">
      {/* Community Rules */}
      <div className="rounded-2xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-3">
        <h3 className="text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5 uppercase tracking-wider">
          <UserCheck className="w-3.5 h-3.5 text-primary" /> Community Rules
        </h3>
        <div className="space-y-2.5">
          {[
            { num: '01', text: 'Respect all members — no discrimination or hostility.' },
            { num: '02', text: 'Academic honesty — no direct exam answers.' },
            { num: '03', text: 'Stay on topic — relevant posts only.' },
          ].map((rule) => (
            <div key={rule.num} className="flex gap-2.5 items-start">
              <span className="shrink-0 text-[10px] font-semibold text-primary bg-primary/10 w-5 h-5 rounded-md flex items-center justify-center mt-0.5 tabular-nums">
                {rule.num}
              </span>
              <p className="text-xs text-[var(--text-secondary)] leading-snug">{rule.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Active Members */}
      <div className="rounded-2xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-3">
        <h3 className="text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5 uppercase tracking-wider">
          <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Members
        </h3>
        <div className="space-y-2">
          {members.slice(0, 6).map((member, idx) => {
            const meta = ROLE_HIERARCHY[member.role as CommunityRole] || ROLE_HIERARCHY.member;
            return (
              <div key={idx} className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[var(--surface-2)] flex items-center justify-center text-[10px] font-semibold text-[var(--text-primary)] uppercase overflow-hidden border border-[var(--border-subtle)] shrink-0">
                  {member.avatar_url
                    ? <img src={member.avatar_url} alt="" className="w-full h-full object-cover" />
                    : (member.name || 'S').substring(0, 2)
                  }
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{member.name}</p>
                </div>
                <StatusPill label={meta.emoji} variant="neutral" className="px-1.5 py-0 text-[10px]" />
              </div>
            );
          })}
        </div>

        {members.length > 6 && (
          <button
            type="button"
            onClick={onViewAllMembers}
            className="w-full py-2 bg-[var(--surface-2)] hover:bg-primary/10 border border-[var(--border-subtle)] hover:border-primary/25 rounded-xl text-xs text-primary font-semibold transition-colors"
          >
            View all {members.length} →
          </button>
        )}
        {members.length === 0 && (
          <p className="text-center text-xs text-[var(--text-muted)] py-1">No members yet.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
      >
        <span className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-primary" /> Community Info
        </span>
        <motion.div animate={{ rotate: isMobileOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden"
          >
            <div className="pt-2 pb-1">
              {sidebarContent}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="hidden lg:block">{sidebarContent}</div>
    </div>
  );
};
