import { MessageSquare, Plus, Trash2 } from 'lucide-react';

interface Conversation {
  id: string;
  title: string;
  updated_at: string;
}

interface SidebarProps {
  conversations: Conversation[];
  activeConvId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
}

export const AITutorSidebar = ({
  conversations,
  activeConvId,
  onSelect,
  onNewChat,
  onDelete,
  isOpen
}: SidebarProps) => {
  return (
    <div
      className={`shrink-0 flex flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-1)] transition-all duration-300 ease-in-out
        absolute md:relative inset-y-0 left-0 z-20
        ${isOpen
          ? 'translate-x-0 w-64'
          : '-translate-x-full w-64 md:translate-x-0 md:w-0 md:overflow-hidden md:border-none'
        }
      `}
    >
      <div className="p-3.5 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-primary/10 hover:bg-primary/15 border border-primary/20 text-primary font-medium text-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Conversation
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
        {conversations.length === 0 ? (
          <p className="px-3 py-8 text-center text-xs text-[var(--text-muted)]">
            No saved conversations yet
          </p>
        ) : (
          conversations.map((conv) => {
            const isActive = activeConvId === conv.id;
            return (
              <div
                key={conv.id}
                onClick={() => onSelect(conv.id)}
                className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-primary/10 border border-primary/25 text-primary font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <MessageSquare className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-[var(--text-muted)]'}`} />
                  <span className="text-xs truncate">
                    {conv.title || 'New Conversation'}
                  </span>
                </div>

                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-lg transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
