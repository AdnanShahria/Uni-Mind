import { Users } from 'lucide-react';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { EmptyState } from '../../components/base/EmptyState';

export const CollaboratorsList = ({ collaborators }: { collaborators: any[] }) => {
  return (
    <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-cyan-500 shrink-0">
          <Users className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
          Collaborators
        </h3>
      </div>

      <div className="p-3 space-y-2">
        {collaborators.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No collaborators yet"
            description="Open any paper workspace to add co-authors, reviewers, or advisors."
          />
        ) : (
          collaborators.map((c, i) => (
            <TactileCard
              key={c.id || i}
              className="flex items-center gap-3 px-3 py-2.5 bg-[var(--surface-0)]/50 dark:bg-[var(--surface-2)]/40"
            >
              <div
                className={`w-8 h-8 rounded-lg bg-gradient-to-br ${
                  c.color || 'from-emerald-500 to-teal-500'
                } flex items-center justify-center text-white text-[10px] font-bold shrink-0`}
              >
                {c.avatar}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)] font-poppins truncate">
                  {c.name}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] font-poppins truncate">
                  {c.role}
                </p>
              </div>
            </TactileCard>
          ))
        )}
      </div>
    </div>
  );
};
