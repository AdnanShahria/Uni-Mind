import { motion } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { Flag, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { turso } from '../utils/tursoClient';
import { authHeaders } from '../utils/aiClient';
import { SpringModal } from '../components/libraries/transitions/SpringModal';
import { EmptyState } from '../components/base/EmptyState';

// Feed Components
import { PostInput } from '../components/feed/PostInput';
import { FeedTabs } from '../components/feed/FeedTabs';
import { PostCard } from '../components/feed/PostCard';
import { TrendingTopics } from '../components/feed/TrendingTopics';
import { SuggestedGroups } from '../components/feed/SuggestedGroups';

import { useTopBarContext } from '../contexts/TopBarContext';

export const FeedPage = () => {
  const [posts, setPosts] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [connectionsLoaded, setConnectionsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState('For You');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<any | null>(null);
  const [reportReason, setReportReason] = useState('Spam or misleading content');
  const [reportNote, setReportNote] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex flex-col">
        <h1 className="text-xl sm:text-2xl font-bold font-outfit text-[var(--text-primary)] tracking-tight">
          Academic Feed
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-poppins mt-0.5 hidden sm:block">
          Stay updated with your academic network
        </p>
      </div>
    );
    return () => setLeftContent(null);
  }, [setLeftContent]);

  const fetchConnections = useCallback(async (uid: string) => {
    try {
      const { data: conns } = await turso.from('connections').select('*');
      if (Array.isArray(conns)) {
        const accepted = new Set<string>([uid]);
        conns.forEach((c: any) => {
          const isAccepted = String(c.status || '').toLowerCase() === 'accepted';
          if (!isAccepted) return;
          if (c.requester_id === uid && c.receiver_id) accepted.add(c.receiver_id);
          if (c.receiver_id === uid && c.requester_id) accepted.add(c.requester_id);
          if (c.user_id === uid && c.friend_id) accepted.add(c.friend_id);
          if (c.friend_id === uid && c.user_id) accepted.add(c.user_id);
        });
        setFollowingIds(accepted);
      } else {
        setFollowingIds(new Set([uid]));
      }
    } catch {
      setFollowingIds(new Set([uid]));
    }
  }, []);

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        const { data: profile } = await turso
          .from('users')
          .select('avatar_url')
          .eq('id', user.id)
          .maybeSingle();
        if (profile && profile.avatar_url) {
          user.user_metadata = { ...user.user_metadata, avatar_url: profile.avatar_url };
        }
      }
      setCurrentUser(user);
    };
    getUser();
    fetchPosts();
  }, []);

  useEffect(() => {
    if (activeTab === 'Following' && currentUser?.id && !connectionsLoaded) {
      fetchConnections(currentUser.id).then(() => setConnectionsLoaded(true));
    }
  }, [activeTab, currentUser?.id, connectionsLoaded, fetchConnections]);

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    setIsSubmittingReport(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          target_type: 'post',
          target_id: reportTarget.id,
          target_preview: (reportTarget.title || reportTarget.content || '').slice(0, 180),
          reason: reportNote.trim() ? `${reportReason}: ${reportNote.trim()}` : reportReason,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        throw new Error(json.error || 'Failed to submit report');
      }
      toast.success('Report submitted for moderation review.');
      setReportTarget(null);
      setReportNote('');
    } catch (err: any) {
      toast.error(err.message || 'Could not submit report');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const fetchPosts = async () => {
    let { data, error } = await turso
      .from('posts')
      .select('*, users(name, role, avatar_url)')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Could not fetch posts with users relation, trying without:', error);
      const fallback = await turso
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      data = fallback.data;
      error = fallback.error;
    }

    if (!error && data) {
      setPosts(data);
    } else {
      console.warn('Could not fetch posts or no posts found:', error);
    }
  };

  const getProcessedPosts = () => {
    const safeParseTags = (val: any) => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    };

    const result = posts.map((post) => ({
      ...post,
      parsedTags: safeParseTags(post.tags),
    }));

    if (activeTag) {
      return result.filter((post) => post.parsedTags.includes(activeTag));
    }

    if (activeTab === 'Trending') {
      return result
        .filter((post) => post.parsedTags.length > 0)
        .sort((a, b) => b.parsedTags.length - a.parsedTags.length);
    }
    if (activeTab === 'Following') {
      if (!currentUser) return [];
      return result.filter(
        (post) => post.author_id === currentUser.id || followingIds.has(post.author_id)
      );
    }

    if (activeTab === 'For You') {
      result.sort((a, b) => {
        let scoreA = 0;
        let scoreB = 0;
        if (a.title) scoreA += 10;
        if (b.title) scoreB += 10;
        scoreA += Math.min((a.content?.length || 0) / 10, 20);
        scoreB += Math.min((b.content?.length || 0) / 10, 20);
        scoreA += a.parsedTags.length * 5;
        scoreB += b.parsedTags.length * 5;
        const ageA = Date.now() - new Date(a.created_at).getTime();
        const ageB = Date.now() - new Date(b.created_at).getTime();
        if (ageA < ageB) scoreA += 15;
        else if (ageB < ageA) scoreB += 15;
        return scoreB - scoreA;
      });
    }

    return result;
  };

  const filteredPosts = getProcessedPosts();

  return (
    <motion.div
      initial="initial"
      animate="animate"
      className="w-full max-w-[1600px] mx-auto p-4 md:p-6 lg:p-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-8 space-y-4">
          <PostInput currentUser={currentUser} onPostCreated={fetchPosts} />

          <FeedTabs
            activeTab={activeTab}
            setActiveTab={(tab) => {
              setActiveTab(tab);
              setActiveTag(null);
            }}
          />

          {/* Posts List */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] border-dashed">
              <EmptyState
                icon={<MessageSquare className="w-5 h-5" />}
                title={
                  activeTab === 'Following'
                    ? 'No posts from your network yet'
                    : activeTag
                    ? `No posts tagged ${activeTag}`
                    : 'No posts found'
                }
                description={
                  activeTab === 'Following'
                    ? 'Connect with peers to see their latest research notes and updates in your feed.'
                    : 'Be the first scholar to start a conversation or share a study resource.'
                }
              />
            </div>
          ) : (
            filteredPosts.map((post, i) => (
              <div key={post.id} className="relative group/feeditem">
                <PostCard post={post} index={i} currentUser={currentUser} />
                {currentUser && post.author_id !== currentUser.id && (
                  <button
                    type="button"
                    onClick={() => setReportTarget(post)}
                    title="Report post to moderators"
                    className="absolute top-5 right-14 flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 opacity-0 group-hover/feeditem:opacity-100 focus:opacity-100 transition-all"
                  >
                    <Flag className="w-3 h-3" />
                    <span className="hidden sm:inline">Report</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <TrendingTopics
            onTagClick={(tag) => {
              setActiveTag(tag);
              setActiveTab('Trending');
            }}
            activeTag={activeTag}
          />
          <SuggestedGroups />
        </div>
      </div>

      <SpringModal
        isOpen={!!reportTarget}
        onClose={() => {
          setReportTarget(null);
          setReportNote('');
        }}
        title="Report Post"
        subtitle="Help keep the Uni-Mind academic community respectful and accurate."
        size="sm"
      >
        <div className="space-y-4 font-poppins">
          <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] line-clamp-3">
            {reportTarget?.title ? (
              <strong className="text-[var(--text-primary)] block mb-1">
                {reportTarget.title}
              </strong>
            ) : null}
            {reportTarget?.content || 'Selected post'}
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Reason
            </label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50"
            >
              <option>Spam or misleading content</option>
              <option>Academic dishonesty / plagiarism</option>
              <option>Harassment or hate speech</option>
              <option>Inappropriate or off-topic</option>
              <option>Copyright violation</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Additional context (optional)
            </label>
            <textarea
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              rows={3}
              placeholder="Briefly describe the issue..."
              className="w-full rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-primary/50 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setReportTarget(null);
                setReportNote('');
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-2)] border border-[var(--border-subtle)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitReport}
              disabled={isSubmittingReport}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-colors disabled:opacity-50"
            >
              {isSubmittingReport ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </div>
      </SpringModal>
    </motion.div>
  );
};
