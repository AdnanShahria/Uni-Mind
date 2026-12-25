import { motion } from 'framer-motion';
import { Search, Crown, Users } from 'lucide-react';
import { ROLE_HIERARCHY, ROLES_ORDERED, type CommunityRole } from '../../../../utils/communityRoles';
import { StatusPill } from '../../../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../../../components/base/EmptyState';

interface MembersTabProps {
  members: any[];
  searchMemberQuery: string;
  setSearchMemberQuery: (q: string) => void;
}

export const MembersTab = ({ members, searchMemberQuery, setSearchMemberQuery }: MembersTabProps) => {
  const filteredMembers = members.filter(m =>
    m.name?.toLowerCase().includes(searchMemberQuery.toLowerCase()) ||
    (m.major && m.major.toLowerCase().includes(searchMemberQuery.toLowerCase())) ||
    (m.institution && m.institution.toLowerCase().includes(searchMemberQuery.toLowerCase()))
  );

  const sortedMembers = [...filteredMembers].sort((a, b) => {
    const aLevel = ROLE_HIERARCHY[a.role as CommunityRole]?.level ?? 1;
    const bLevel = ROLE_HIERARCHY[b.role as CommunityRole]?.level ?? 1;
    if (bLevel !== aLevel) return bLevel - aLevel;
    return (a.name || '').localeCompare(b.name || '');
  });

  const grouped = ROLES_ORDERED.reduce<Record<CommunityRole, any[]>>((acc, role) => {
    acc[role] = sortedMembers.filter(m => m.role === role);
    return acc;
  }, {} as Record<CommunityRole, any[]>);

  return (
    <motion.div
      key="members-panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[var(--text-muted)] font-medium">
          {filteredMembers.length} member{filteredMembers.length !== 1 ? 's' : ''}
        </p>
        <div className="hidden sm:flex items-center gap-1">
          {ROLES_ORDERED.map((role) => {
            const meta = ROLE_HIERARCHY[role];
            return (
              <span
                key={role}
                title={meta.label}
                className="text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)]"
              >
                {meta.emoji}
              </span>
            );
          })}
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
        <input
          type="text"
          placeholder="Search members..."
          value={searchMemberQuery}
          onChange={(e) => setSearchMemberQuery(e.target.value)}
          className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/40 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors"
        />
      </div>

      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] py-6">
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No members found"
            description="No community members match your current search."
          />
        </div>
      ) : (
        <div className="space-y-5">
          {ROLES_ORDERED.map((role) => {
            const group = grouped[role];
            if (group.length === 0) return null;
            const meta = ROLE_HIERARCHY[role];

            return (
              <div key={role}>
                <div className="flex items-center gap-2 mb-2.5">
                  <StatusPill
                    label={`${meta.emoji} ${meta.label}s`}
                    variant={role === 'owner' ? 'warning' : role === 'moderator' || role === 'admin' ? 'primary' : 'neutral'}
                  />
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">{group.length}</span>
                  <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {group.map((member, idx) => (
                    <motion.div
                      key={member.user_id || idx}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, delay: Math.min(idx * 0.02, 0.2) }}
                      className="flex items-center gap-3 rounded-xl p-3 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-1)] transition-colors"
                    >
                      <div className="relative shrink-0">
                        <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] flex items-center justify-center font-semibold text-xs text-[var(--text-primary)] uppercase overflow-hidden border border-[var(--border-subtle)]">
                          {member.avatar_url
                            ? <img src={member.avatar_url} alt="" className="w-full h-full object-cover" />
                            : (member.name || 'S').substring(0, 2)
                          }
                        </div>
                        {role === 'owner' && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center shadow-sm">
                            <Crown className="w-2.5 h-2.5 text-white" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">{member.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {member.major || 'Scholar'}{member.institution ? ` · ${member.institution}` : ''}
                        </p>
                      </div>

                      <div className="hidden sm:flex flex-col items-end shrink-0">
                        <span className="text-[10px] text-[var(--text-muted)]">Joined</span>
                        <span className="text-[11px] text-[var(--text-secondary)] font-medium tabular-nums">
                          {new Date(member.joined_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
