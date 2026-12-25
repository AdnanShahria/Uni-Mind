import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { EmptyState } from '../../components/base/EmptyState';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { MessageSquare, Search, Edit3, Trash2, Save, AlertTriangle, Calendar } from 'lucide-react';

interface Comment {
  id: string;
  content: string;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
  post_id: string;
  posts: {
    id: string;
    title: string | null;
    content: string;
  } | null;
}

export const MyCommentsPage = () => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editComment, setEditComment] = useState<Comment | null>(null);
  const [editContent, setEditContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await turso.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data } = await turso
      .from('post_comments')
      .select(
        `id, content, is_edited, created_at, updated_at, post_id, posts ( id, title, content )`
      )
      .eq('author_id', user.id)
      .order('created_at', { ascending: false });

    setComments((data as any) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleEdit = (comment: Comment) => {
    setEditComment(comment);
    setEditContent(comment.content);
  };

  const handleSaveEdit = async () => {
    if (!editComment || !editContent.trim()) return;
    setIsSaving(true);
    const { error } = await turso
      .from('post_comments')
      .update({ content: editContent, is_edited: true })
      .eq('id', editComment.id);
    setIsSaving(false);
    if (!error) {
      setEditComment(null);
      fetchComments();
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    await turso.from('post_comments').delete().eq('id', deleteId);
    setIsDeleting(false);
    setComments((prev) => prev.filter((c) => c.id !== deleteId));
    setDeleteId(null);
  };

  const filtered = comments.filter(
    (c) =>
      c.content.toLowerCase().includes(search.toLowerCase()) ||
      (c.posts?.title || c.posts?.content || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SettingsPageLayout
      title="My Comments"
      icon={<MessageSquare className="w-5 h-5 text-cyan-500" />}
    >
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 flex items-center gap-4">
        <div className="w-11 h-11 rounded-2xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center text-cyan-500 shrink-0">
          <MessageSquare className="w-5 h-5" />
        </div>
        <div>
          <AnimatedCounter
            value={comments.length}
            className="text-2xl font-bold text-[var(--text-primary)] font-outfit"
          />
          <p className="text-xs text-[var(--text-muted)]">Comments you&apos;ve posted</p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your comments..."
          className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <span className="w-7 h-7 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-5 h-5" />}
          title={comments.length === 0 ? 'No comments yet' : 'No matching comments'}
          description={
            comments.length === 0
              ? 'Join discussions in the community feed to see your comment history here.'
              : 'Try a different search keyword.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((comment, i) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.2) }}
              className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-4 sm:p-5 transition-colors"
            >
              {comment.posts && (
                <div className="mb-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)]">
                  <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-0.5">
                    Commented on
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                    {comment.posts.title || comment.posts.content}
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                    {comment.content}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {new Date(comment.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    {comment.is_edited && <span className="italic">(edited)</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(comment)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-primary/35 text-primary text-xs font-medium transition-colors"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(comment.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-medium transition-colors border border-rose-500/20"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <SpringModal
        isOpen={Boolean(editComment)}
        onClose={() => setEditComment(null)}
        size="md"
        title="Edit Comment"
      >
        <div className="space-y-4">
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={4}
            className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none resize-none"
          />
          <div className="flex gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setEditComment(null)}
              className="flex-1 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={isSaving || !editContent.trim()}
              className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              {isSaving ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </SpringModal>

      <SpringModal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        size="sm"
        title="Delete Comment?"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              This action cannot be undone.
            </p>
          </div>
          <div className="flex gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setDeleteId(null)}
              className="flex-1 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              {isDeleting ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              Delete
            </button>
          </div>
        </div>
      </SpringModal>
    </SettingsPageLayout>
  );
};
