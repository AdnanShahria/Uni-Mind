import { motion } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { Flag } from 'lucide-react';
import toast from 'react-hot-toast';
import { turso } from '../utils/tursoClient';
import { authHeaders } from '../utils/aiClient';
import { SpringModal } from '../components/libraries/transitions/SpringModal';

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
        <h1 className="text-xl sm:text-2xl font-bold font-outfit text-white">Academic Feed</h1>
        <p className="text-xs sm:text-sm text-slate-400 font-poppins mt-0.5 sm:mt-1 hidden sm:block">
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
    // Get current user session
    const getUser = async () => {
      const { data: { user } } = await turso.auth.getUser();
      if (user) {
        const { data: profile } = await turso.from('users').select('avatar_url').eq('id', user.id).maybeSingle();
        if (profile && profile.avatar_url) {
          user.user_metadata = { ...user.user_metadata, avatar_url: profile.avatar_url };
        }
        fetchConnections(user.id);
      }
      setCurrentUser(user);
    };
    getUser();
    fetchPosts();
  }, [fetchConnections]);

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
    // First try with users join
    let { data, error } = await turso
      .from('posts')
      .select('*, users(name, role, avatar_url)')
      .order('created_at', { ascending: false });

    // Fallback if users relation fails (e.g. schema not fully applied)
    if (error) {
      console.warn("Could not fetch posts with users relation, trying without:", error);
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
      console.warn("Could not fetch posts or no posts found:", error);
    }
  };

  // Mock filtering and recommendation algorithm
  const getProcessedPosts = () => {
    // Parse tags safely before processing
    const safeParseTags = (val: any) => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          return [];
        }
      }
      return [];
    };

    const result = posts.map(post => ({
      ...post,
      parsedTags: safeParseTags(post.tags)
    }));

    // 1. Tag Filtering
    if (activeTag) {
      return result.filter(post => post.parsedTags.includes(activeTag));
    }

    // 2. Tab Logic
    if (activeTab === 'Trending') {
      return result.filter(post => post.parsedTags.length > 0).sort((a, b) => b.parsedTags.length - a.parsedTags.length);
    }
    if (activeTab === 'Following') {
      if (!currentUser) return [];
      return result.filter(
        post => post.author_id === currentUser.id || followingIds.has(post.author_id)
      );
    }

    // 3. 'For You' Machine Learning Mock Recommendation Algorithm
    // Simulates an ML feed by scoring posts based on completeness and engagement
    if (activeTab === 'For You') {
      result.sort((a, b) => {
        // Mock scoring logic (Facebook-style relevance)
        let scoreA = 0;
        let scoreB = 0;
        
        // Title existence gives points
        if (a.title) scoreA += 10;
        if (b.title) scoreB += 10;

        // Content length gives points (engagement depth)
        scoreA += Math.min((a.content?.length || 0) / 10, 20);
        scoreB += Math.min((b.content?.length || 0) / 10, 20);

        // Tags give points (categorization)
        scoreA += a.parsedTags.length * 5;
        scoreB += b.parsedTags.length * 5;

        // Recency decay (newer posts get higher base score)
        const ageA = Date.now() - new Date(a.created_at).getTime();
        const ageB = Date.now() - new Date(b.created_at).getTime();
        if (ageA < ageB) scoreA += 15;
        else if (ageB < ageA) scoreB += 15;

        return scoreB - scoreA; // Descending order
      });
    }

    // Map back to original format, although post.parsedTags is just an extra prop now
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
          
          <FeedTabs activeTab={activeTab} setActiveTab={(tab) => {
            setActiveTab(tab);
            setActiveTag(null); // Clear tag filter when changing tabs
          }} />

          {/* Posts List */}
          {filteredPosts.length === 0 ? (
            <div className="p-8 text-center text-slate-500 font-poppins text-sm border border-white/[0.06] rounded-2xl border-dashed">
              {activeTab === 'Following'
                ? 'No posts from your connected scholars yet. Connect with peers to see their updates here.'
                : 'No posts found.'}
            </div>
          ) : (
            filteredPosts.map((post, i) => (
              <div key={post.id} className="relative group/feeditem">
                <PostCard post={post} index={i} currentUser={currentUser} />
                {currentUser && post.author_id !== currentUser.id && (
                  <button
                    onClick={() => setReportTarget(post)}
                    title="Report post to moderators"
                    className="absolute top-4 right-14 flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 opacity-0 group-hover/feeditem:opacity-100 focus:opacity-100 transition-all"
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
          <TrendingTopics onTagClick={(tag) => {
            setActiveTag(tag);
            setActiveTab('Trending');
          }} activeTag={activeTag} />
          <SuggestedGroups />
        </div>
      </div>

      <SpringModal
        isOpen={!!reportTarget}
        onClose={() => { setReportTarget(null); setReportNote(''); }}
        title="Report Post"
        subtitle="Help keep the Uni-Mind academic community respectful and accurate."
        size="sm"
      >
        <div className="space-y-4 font-poppins">
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-slate-300 line-clamp-3">
            {reportTarget?.title ? <strong className="text-white block mb-1">{reportTarget.title}</strong> : null}
            {reportTarget?.content || 'Selected post'}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Reason</label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white outline-none focus:border-primary/50"
            >
              <option>Spam or misleading content</option>
              <option>Academic dishonesty / plagiarism</option>
              <option>Harassment or hate speech</option>
              <option>Inappropriate or off-topic</option>
              <option>Copyright violation</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Additional context (optional)</label>
            <textarea
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              rows={3}
              placeholder="Briefly describe the issue..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-primary/50 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => { setReportTarget(null); setReportNote(''); }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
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
