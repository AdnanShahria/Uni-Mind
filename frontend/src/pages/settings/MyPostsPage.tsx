import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { MetricCard } from '../../components/base/MetricCard';
import { EmptyState } from '../../components/base/EmptyState';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { StatusPill, type StatusPillVariant } from '../../components/libraries/transitions/StatusPill';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import {
  FileText,
  Edit3,
  Trash2,
  Eye,
  Heart,
  MessageSquare,
  Search,
  Save,
  AlertTriangle,
  Pin,
  Archive,
  MoreVertical,
  Tag,
  Calendar,
  BookOpen,
} from 'lucide-react';

interface Post {
  id: string;
  title: string | null;
  content: string;
  type: string;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
  is_pinned: boolean;
  is_archived: boolean;
  view_count: number;
  like_count?: number;
  comment_count?: number;
  share_count?: number;
}

const TYPE_VARIANT: Record<string, StatusPillVariant> = {
  text: 'primary',
  image: 'info',
  document: 'warning',
  poll: 'success',
};

export const MyPostsPage = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await turso.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data } = await turso
      .from('posts')
      .select('id, title, content, type, tags, created_at, updated_at, is_pinned, is_archived, view_count')
      .eq('author_id', user.id)
      .order('created_at', { ascending: false });

    if (data) {
      const postsWithCounts = await Promise.all(
        data.map(async (post: any) => {
          const [likesRes, commentsRes, sharesRes] = await Promise.all([
            turso.from('post_likes').select('*', { count: 'exact', head: true }).eq('post_id', post.id),
            turso
              .from('post_comments')
              .select('*', { count: 'exact', head: true })
              .eq('post_id', post.id),
            turso
              .from('post_shares')
              .select('*', { count: 'exact', head: true })
              .eq('post_id', post.id),
          ]);
          return {
            ...post,
            like_count: likesRes.count || 0,
            comment_count: commentsRes.count || 0,
            share_count: sharesRes.count || 0,
          };
        })
      );
      setPosts(postsWithCounts);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleEdit = (post: Post) => {
    setEditPost(post);
    setEditTitle(post.title || '');
    setEditContent(post.content);
    setEditTags((post.tags || []).join(', '));
    setOpenMenu(null);
  };

  const handleSaveEdit = async () => {
    if (!editPost) return;
    setIsSaving(true);
    const { error } = await turso
      .from('posts')
      .update({
        title: editTitle || null,
        content: editContent,
        tags: editTags
          ? editTags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : null,
      })
      .eq('id', editPost.id);
    setIsSaving(false);
    if (!error) {
      setEditPost(null);
      fetchPosts();
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    await turso.from('posts').delete().eq('id', deleteId);
    setIsDeleting(false);
    setDeleteId(null);
    fetchPosts();
  };

  const handleTogglePin = async (post: Post) => {
    await turso.from('posts').update({ is_pinned: !post.is_pinned }).eq('id', post.id);
    fetchPosts();
    setOpenMenu(null);
  };

  const handleToggleArchive = async (post: Post) => {
    await turso.from('posts').update({ is_archived: !post.is_archived }).eq('id', post.id);
    fetchPosts();
    setOpenMenu(null);
  };

  const filtered = posts
    .filter((p) => {
      const matchSearch = (p.title || p.content).toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === 'all' || p.type === filterType;
      return matchSearch && matchType;
    })
    .sort((a, b) => {
      if (sortBy === 'newest')
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === 'oldest')
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === 'most-liked') return (b.like_count || 0) - (a.like_count || 0);
      if (sortBy === 'most-commented') return (b.comment_count || 0) - (a.comment_count || 0);
      return 0;
    });

  return (
    <SettingsPageLayout title="My Posts" icon={<FileText className="w-5 h-5 text-primary" />}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard
          label="Total Posts"
          value={<AnimatedCounter value={posts.length} /> as unknown as number}
          icon={<BookOpen className="w-4 h-4" />}
        />
        <MetricCard
          label="Total Likes"
          value={
            <AnimatedCounter
              value={posts.reduce((s, p) => s + (p.like_count || 0), 0)}
            /> as unknown as number
          }
          icon={<Heart className="w-4 h-4" />}
        />
        <MetricCard
          label="Comments"
          value={
            <AnimatedCounter
              value={posts.reduce((s, p) => s + (p.comment_count || 0), 0)}
            /> as unknown as number
          }
          icon={<MessageSquare className="w-4 h-4" />}
        />
        <MetricCard
          label="Total Views"
          value={
            <AnimatedCounter
              value={posts.reduce((s, p) => s + (p.view_count || 0), 0)}
            /> as unknown as number
          }
          icon={<Eye className="w-4 h-4" />}
        />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none cursor-pointer"
        >
          <option value="all">All Types</option>
          <option value="text">Text</option>
          <option value="image">Image</option>
          <option value="document">Document</option>
          <option value="poll">Poll</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none cursor-pointer"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="most-liked">Most Liked</option>
          <option value="most-commented">Most Commented</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <span className="w-7 h-7 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title={posts.length === 0 ? 'No posts yet' : 'No matching posts'}
          description={
            posts.length === 0
              ? 'Share your first academic update or discussion from the community feed.'
              : 'Try clearing your search query or switching filters.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((post, i) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.2) }}
              className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-4 sm:p-5 relative transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <StatusPill
                      label={post.type.toUpperCase()}
                      variant={TYPE_VARIANT[post.type] || 'neutral'}
                    />
                    {post.is_pinned && <Pin className="w-3.5 h-3.5 text-amber-500" />}
                    {post.is_archived && <Archive className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                    <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {new Date(post.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  {post.title && (
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1 truncate">
                      {post.title}
                    </h4>
                  )}
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2">
                    {post.content}
                  </p>
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {post.tags.slice(0, 4).map((tag, ti) => (
                        <span
                          key={ti}
                          className="text-[10px] text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                        >
                          <Tag className="w-2.5 h-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="hidden sm:flex items-center gap-3 shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    {post.like_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-500" />
                    {post.comment_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-amber-500" />
                    {post.view_count}
                  </span>
                </div>

                <div className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="Post options"
                    onClick={() => setOpenMenu(openMenu === post.id ? null : post.id)}
                    className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  <AnimatePresence>
                    {openMenu === post.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setOpenMenu(null)} />
                        <motion.div
                          initial={{ opacity: 0, scale: 0.96, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          className="absolute right-0 top-9 z-20 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl overflow-hidden shadow-xl min-w-[160px] py-1"
                        >
                          <button
                            type="button"
                            onClick={() => handleEdit(post)}
                            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-primary" /> Edit Post
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePin(post)}
                            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                          >
                            <Pin className="w-3.5 h-3.5 text-amber-500" />{' '}
                            {post.is_pinned ? 'Unpin' : 'Pin Post'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleArchive(post)}
                            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                          >
                            <Archive className="w-3.5 h-3.5 text-[var(--text-muted)]" />{' '}
                            {post.is_archived ? 'Unarchive' : 'Archive'}
                          </button>
                          <div className="border-t border-[var(--border-subtle)] my-1" />
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteId(post.id);
                              setOpenMenu(null);
                            }}
                            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete Post
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <SpringModal
        isOpen={Boolean(editPost)}
        onClose={() => setEditPost(null)}
        size="md"
        title="Edit Post"
      >
        <div className="space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold block mb-1.5">
              Title (optional)
            </label>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none"
              placeholder="Post title..."
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold block mb-1.5">
              Content
            </label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={5}
              className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none resize-none"
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold block mb-1.5">
              Tags (comma separated)
            </label>
            <input
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none"
              placeholder="research, AI, machine learning"
            />
          </div>
          <div className="flex gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setEditPost(null)}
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
        title="Delete Post?"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              This cannot be undone. All likes and comments on this post will also be deleted.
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
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </SpringModal>
    </SettingsPageLayout>
  );
};
