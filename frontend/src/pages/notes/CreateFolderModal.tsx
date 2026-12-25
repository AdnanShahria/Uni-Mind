import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { turso } from '../../utils/tursoClient';
import { toast } from 'react-hot-toast';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
  parentFolderId: string | null;
  communityId?: string;
}

export const CreateFolderModal = ({ isOpen, onClose, onCreated, parentFolderId, communityId }: CreateFolderModalProps) => {
  const [folderName, setFolderName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;

    setIsSubmitting(true);
    try {
      const { data: { user } } = await turso.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await turso.from('folders').insert([{
        user_id: user.id,
        name: folderName.trim(),
        parent_id: parentFolderId || null,
        community_id: communityId || null
      }]);

      if (error) throw error;

      toast.success('Folder created!');
      setFolderName('');
      onCreated();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create folder');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Folder"
      subtitle="Organize your notes into subjects or projects"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold mb-1.5 block">
            Folder Name
          </label>
          <input
            type="text"
            autoFocus
            placeholder="e.g., Physics, Project Ideas"
            value={folderName}
            onChange={e => setFolderName(e.target.value)}
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !folderName.trim()}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Create'}
          </button>
        </div>
      </form>
    </SpringModal>
  );
};
