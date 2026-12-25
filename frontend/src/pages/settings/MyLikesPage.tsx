import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { EmptyState } from '../../components/base/EmptyState';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { Heart, Search, User, Calendar, HeartOff } from 'lucide-react';

interface LikedPost {
  post_id: string;
  created_at: string;
  posts: {
    id: string;
    title: string | null;
    content: string;
    type: string;
    created_at: string;
    author_id: string;
    users: {
      name: string;
      avatar_url: string | null;
    } | null;
  } | null;
}

export const MyLikesPage = () => {
  const [likes, setLikes] = useState<LikedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [unlikingId, setUnlikingId] = useState<string | null>(null);

  const fetchLikes = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await turso.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data } = await turso
      .from('post_likes')
      .select(
        `post_id, created_at, posts ( id, title, content, type, created_at, author_id, users ( name, avatar_url ) )`
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    setLikes((data as any) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLikes();
  }, [fetchLikes]);

  const handleUnlike = async (postId: string) => {
    setUnlikingId(postId);
    const {
      data: { user },
    } = await turso.auth.getUser();
    if (user) {
      await turso.from('post_likes').delete().eq('post_id', postId).eq('user_id', user.id);
      setLikes((prev) => prev.filter((l) => l.post_id !== postId));
    }
    setUnlikingId(null);
  };

  const filtered = likes.filter((l) => {
    const post = l.posts;
    if (!post) return false;
    return (post.title || post.content).toLowerCase().includes(search.toLowerCase());
  });

  return (
    <SettingsPageLayout
      title="Posts I've Liked"
      icon={<Heart className="w-5 h-5 text-rose-500" />}
    >
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 flex items-center gap-4">
        <div className="w-11 h-11 rounded-2xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center text-rose-500 shrink-0">
          <Heart className="w-5 h-5" />
        </div>
        <div>
          <AnimatedCounter
            value={likes.length}
            className="text-2xl font-bold text-[var(--text-primary)] font-outfit"
          />
          <p className="text-xs text-[var(--text-muted)]">Posts you&apos;ve liked</p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search liked posts..."
          className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <span className="w-7 h-7 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-5 h-5" />}
          title={likes.length === 0 ? 'No liked posts yet' : 'No matching posts'}
          description={
            likes.length === 0
              ? 'Posts you appreciate in the community feed will appear here.'
              : 'Try a different search keyword.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((like, i) => (
            <motion.div
              key={like.post_id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.2) }}
              className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-4 sm:p-5 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-rose-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                      {like.posts?.users?.name?.[0]?.toUpperCase() || <User className="w-3 h-3" />}
                    </div>
                    <span className="text-xs text-[var(--text-primary)] font-medium truncate">
                      {like.posts?.users?.name || 'Unknown Author'}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1 ml-auto tabular-nums shrink-0">
                      <Calendar className="w-3 h-3" />
                      {new Date(like.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {like.posts?.title && (
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1 truncate">
                      {like.posts.title}
                    </h4>
                  )}
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2">
                    {like.posts?.content}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleUnlike(like.post_id)}
                  disabled={unlikingId === like.post_id}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors border border-rose-500/20 disabled:opacity-50"
                >
                  {unlikingId === like.post_id ? (
                    <span className="w-3 h-3 border border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
                  ) : (
                    <HeartOff className="w-3.5 h-3.5" />
                  )}
                  Unlike
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </SettingsPageLayout>
  );
};
