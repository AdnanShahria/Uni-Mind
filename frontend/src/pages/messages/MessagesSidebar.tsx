import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, MessageSquarePlus } from 'lucide-react';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

export const MessagesSidebar = ({
  isLoading,
  conversations,
  activeConv,
  setActiveConv,
  onNewChat,
}: {
  isLoading: boolean;
  conversations: any[];
  activeConv: any;
  setActiveConv: (conv: any) => void;
  onNewChat?: () => void;
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.lastMsg || '').toLowerCase().includes(q)
    );
  }, [conversations, query]);

  return (
    <div className="w-full h-full border-r-0 md:border-r border-[var(--border-subtle)] flex flex-col bg-[var(--surface-1)] shrink-0">
      {/* Search */}
      <div className="px-3 py-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus-within:border-primary/40 transition-colors">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search messages..."
            className="flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[var(--border-subtle)]/60">
        {isLoading ? (
          <div className="p-3 space-y-2">
            <SkeletonLoader variant="card" lines={2} className="p-3.5" />
            <SkeletonLoader variant="card" lines={2} className="p-3.5" />
            <SkeletonLoader variant="card" lines={2} className="p-3.5" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<MessageSquarePlus className="w-5 h-5" />}
            title={query ? 'No matching chats' : 'No conversations yet'}
            description={
              query
                ? 'Try searching with a different name or keyword.'
                : 'Start a direct message with a classmate or study partner.'
            }
            action={
              !query && onNewChat ? (
                <button
                  type="button"
                  onClick={onNewChat}
                  className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors"
                >
                  New Message
                </button>
              ) : undefined
            }
          />
        ) : (
          filtered.map((conv, i) => {
            const isActive = activeConv?.id === conv.id;
            return (
              <motion.button
                type="button"
                key={conv.id || i}
                onClick={() => setActiveConv(conv)}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.03, 0.2) }}
                className={`w-full text-left flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-primary/[0.08] border-r-2 border-primary'
                    : 'hover:bg-[var(--surface-2)]/70'
                }`}
              >
                <div className="relative shrink-0">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${conv.color} flex items-center justify-center text-white text-xs font-semibold shadow-sm`}
                  >
                    {conv.avatar}
                  </div>
                  {conv.online && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[var(--surface-1)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {conv.name}
                    </p>
                    <span className="text-[10px] text-[var(--text-muted)] shrink-0 tabular-nums">
                      {conv.time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {conv.lastMsg}
                    </p>
                    {conv.unread > 0 && (
                      <StatusPill
                        label={conv.unread > 99 ? '99+' : String(conv.unread)}
                        variant="primary"
                        className="px-2 py-0 text-[10px] leading-4 shrink-0"
                      />
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </div>
  );
};
