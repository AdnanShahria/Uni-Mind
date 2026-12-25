import { useState, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import toast from 'react-hot-toast';

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
  onChatCreated: (conv: any) => void;
}

export const NewChatModal = ({ isOpen, onClose, currentUserId, onChatCreated }: NewChatModalProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setUsers([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setUsers([]);
        return;
      }

      setIsSearching(true);
      try {
        const { data } = await turso.from('users')
          .select('id, name, email')
          .neq('id', currentUserId)
          .ilike('name', `%${searchQuery}%`)
          .limit(10);

        if (data) {
          setUsers(data);
        }
      } catch (e) {
        console.error('Failed to search users', e);
      } finally {
        setIsSearching(false);
      }
    };

    const debounce = setTimeout(() => {
      searchUsers();
    }, 300);

    return () => clearTimeout(debounce);
  }, [searchQuery, currentUserId]);

  const handleCreateChat = async (targetUserId: string, targetUserName: string) => {
    setIsCreating(true);
    try {
      const convId = crypto.randomUUID();

      await turso.from('conversations').insert([{
        id: convId,
        type: 'direct'
      }]);

      await turso.from('conversation_members').insert({ conversation_id: convId, user_id: currentUserId });
      await turso.from('conversation_members').insert({ conversation_id: convId, user_id: targetUserId });

      const mockConv = {
        id: convId,
        name: targetUserName,
        avatar: targetUserName.substring(0, 2).toUpperCase(),
        color: 'from-emerald-500 to-teal-500',
        lastMsg: 'Started a new conversation',
        time: 'Just now',
        unread: 0,
        online: false,
        isGroup: false
      };

      onChatCreated(mockConv);
      toast.success('Conversation created!');
      onClose();
    } catch (e) {
      console.error(e);
      toast.error('Failed to create conversation');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title="New Message"
      subtitle="Search for a scholar to start a direct conversation"
      size="sm"
    >
      <div className="relative">
        <div className="relative mb-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users by name..."
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-primary/40 transition-colors"
          />
        </div>

        <div className="h-64 overflow-y-auto custom-scrollbar -mx-1 px-1">
          {isSearching ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--text-muted)]" />
            </div>
          ) : users.length > 0 ? (
            <div className="space-y-1">
              {users.map((user) => (
                <button
                  type="button"
                  key={user.id}
                  disabled={isCreating}
                  onClick={() => handleCreateChat(user.id, user.name)}
                  className="w-full text-left flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--surface-2)] cursor-pointer transition-colors border border-transparent hover:border-[var(--border-subtle)] disabled:opacity-50"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center text-xs font-semibold shrink-0">
                    {user.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{user.name}</div>
                    <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : searchQuery.length > 0 ? (
            <div className="text-center py-10 text-[var(--text-muted)] text-xs">No users found.</div>
          ) : (
            <div className="text-center py-10 text-[var(--text-muted)] text-xs">Type a name to search...</div>
          )}
        </div>

        {isCreating && (
          <div className="absolute inset-0 bg-[var(--surface-1)]/80 rounded-xl flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}
      </div>
    </SpringModal>
  );
};
