import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  MessageSquare,
  Share2,
  BookmarkPlus,
  MoreHorizontal,
  Send,
  Camera,
  X,
  FileText,
  Trash2,
  Link as LinkIcon,
  Flag,
  Edit2,
  Megaphone,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { turso } from '../../utils/tursoClient';
import { uploadImageToImgbb, fileToBase64 } from '../../utils/imgbbUpload';
import { ShareModal } from './ShareModal';
import { StatusPill } from '../libraries/transitions/StatusPill';
import toast from 'react-hot-toast';

interface PostCardProps {
  post: any;
  index: number;
  currentUser?: any;
}

export const PostCard = ({ post, index, currentUser }: PostCardProps) => {
  const authorName = post.users?.name || 'Unknown Scholar';
  const authorRole = post.users?.role || 'Researcher';
  const initial = authorName[0] || 'U';

  const hasAggregates = post.likes_count !== undefined;

  const [likesCount, setLikesCount] = useState<number>(hasAggregates ? Number(post.likes_count || 0) : 0);
  const [isLiked, setIsLiked] = useState<boolean>(hasAggregates ? Boolean(post.is_liked) : false);

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [commentsCount, setCommentsCount] = useState<number>(hasAggregates ? Number(post.comments_count || 0) : 0);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');

  const [sharesCount, setSharesCount] = useState<number>(hasAggregates ? Number(post.shares_count || 0) : 0);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const currentUserAvatar: string | null = currentUser?.user_metadata?.avatar_url || null;
  const [commentPhoto, setCommentPhoto] = useState<File | null>(null);
  const [commentPhotoPreview, setCommentPhotoPreview] = useState<string | null>(null);
  const commentPhotoInputRef = useRef<HTMLInputElement>(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (hasAggregates) {
      setLikesCount(Number(post.likes_count || 0));
      setIsLiked(Boolean(post.is_liked));
      setCommentsCount(Number(post.comments_count || 0));
      setSharesCount(Number(post.shares_count || 0));
    } else {
      fetchInteractions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id, currentUser, hasAggregates, post.likes_count, post.is_liked, post.comments_count, post.shares_count]);

  const fetchInteractions = async () => {
    const { count: likes } = await turso
      .from('post_likes')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', post.id);
    setLikesCount(likes || 0);

    if (currentUser) {
      const { data: userLike } = await turso
        .from('post_likes')
        .select('*')
        .eq('post_id', post.id)
        .eq('user_id', currentUser.id)
        .maybeSingle();
      setIsLiked(!!userLike);
    }

    const { count: commentTotal } = await turso
      .from('post_comments')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', post.id);
    setCommentsCount(commentTotal || 0);

    const { count: shares } = await turso
      .from('post_shares')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', post.id);
    setSharesCount(shares || 0);
  };

  const loadComments = async () => {
    if (commentsLoaded || isLoadingComments) return;
    setIsLoadingComments(true);
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/post-comments?post_id=${encodeURIComponent(post.id)}`, { headers });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && Array.isArray(json.data)) {
        const mapped = json.data.map((comment: any) => ({
          ...comment,
          users: comment.users || {
            name: comment.author_name || 'Unknown Scholar',
            avatar_url: comment.author_avatar_url || null,
          },
        }));
        setComments(mapped);
        setCommentsCount(mapped.length);
        setCommentsLoaded(true);
      }
    } catch (err) {
      console.error('Error loading comments:', err);
    } finally {
      setIsLoadingComments(false);
    }
  };

  const handleToggleComments = () => {
    const next = !showComments;
    setShowComments(next);
    if (next && !commentsLoaded) {
      loadComments();
    }
  };

  const handleLike = async () => {
    if (!currentUser) return;

    if (isLiked) {
      setIsLiked(false);
      setLikesCount((prev) => Math.max(0, prev - 1));
      await turso.from('post_likes').delete().eq('post_id', post.id).eq('user_id', currentUser.id);
    } else {
      setIsLiked(true);
      setLikesCount((prev) => prev + 1);
      await turso.from('post_likes').insert([{ post_id: post.id, user_id: currentUser.id }]);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCommentPhoto(file);
      setCommentPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleComment = async () => {
    if (!currentUser) return;
    if (!newComment.trim() && !commentPhoto) return;

    let imageUrl = null;

    if (commentPhoto) {
      try {
        const imgName = `comment-${currentUser.id}-${Date.now()}`;
        const result = await uploadImageToImgbb(commentPhoto, imgName);

        if (result.success && result.url) {
          imageUrl = result.url;
        } else {
          console.warn('IMGBB upload failed for comment photo, using base64:', result.error);
          imageUrl = await fileToBase64(commentPhoto);
        }
      } catch (err) {
        console.error('Error uploading comment photo:', err);
      }
    }

    const { data, error } = await turso
      .from('post_comments')
      .insert([
        {
          post_id: post.id,
          author_id: currentUser.id,
          content: newComment.trim() || null,
          image_url: imageUrl,
        },
      ])
      .select('*')
      .single();

    if (!error && data) {
      const newCommentData = {
        ...data,
        users: {
          name: currentUser.user_metadata?.name || currentUser.name || 'Scholar',
          avatar_url: currentUserAvatar || currentUser.user_metadata?.avatar_url,
        },
      };
      setComments((prev) => [...prev, newCommentData]);
      setCommentsCount((prev) => prev + 1);
      setCommentsLoaded(true);
      setNewComment('');
      setCommentPhoto(null);
      setCommentPhotoPreview(null);
    } else {
      console.error('Error submitting comment:', error);
    }
  };

  const handleShareClick = () => {
    if (!currentUser) return;
    setIsShareModalOpen(true);
  };

  const handleShareSubmit = async (content: string) => {
    const { error } = await turso
      .from('post_shares')
      .insert([{ post_id: post.id, user_id: currentUser.id }]);

    if (!error) {
      setSharesCount((prev) => prev + 1);

      const shareContent = content.trim()
        ? `Shared a post: "${post.content?.substring(0, 50)}..."\n\nThoughts: ${content.trim()}`
        : `Shared a post: "${post.content?.substring(0, 100)}..."`;

      const { error: postError } = await turso.from('posts').insert([
        {
          author_id: currentUser.id,
          title: `Shared: ${post.title || 'A post from ' + (post.users?.name || 'Unknown Scholar')}`,
          content: shareContent,
          type: 'share',
        },
      ]);

      if (!postError) {
        toast.success('Post successfully shared to your feed!');
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        toast.error('Error sharing to feed.');
      }
    }
  };

  const timeAgo = (dateStr: string) => {
    if (!dateStr) return 'just now';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (isNaN(diff)) return 'just now';
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes || 1}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const handleDeletePost = async () => {
    if (!currentUser || currentUser.id !== post.author_id) return;
    if (window.confirm('Are you sure you want to delete this post?')) {
      await turso.from('posts').delete().eq('id', post.id);
      toast.success('Post deleted');
      window.location.reload();
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/app/feed?post=${post.id}`);
    toast.success('Link copied!');
    setIsMenuOpen(false);
  };

  const safeParseArray = (val: any) => {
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

  const parsedTags = safeParseArray(post.tags);

  let attachments: any[] = [];
  try {
    if (post.attachments) {
      attachments = typeof post.attachments === 'string' ? JSON.parse(post.attachments) : post.attachments;
    } else if (post.media_urls) {
      const parsed = typeof post.media_urls === 'string' ? JSON.parse(post.media_urls) : post.media_urls;
      attachments = Array.isArray(parsed) ? parsed.map((url) => ({ url, type: 'image' })) : [];
    }
  } catch {}

  const images = attachments.filter((a) => a.type === 'image');
  const documents = attachments.filter((a) => a.type === 'document');
  const isAnnouncement = post.type === 'announcement';

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.25), duration: 0.28 }}
      className={`rounded-2xl bg-[var(--surface-1)] border overflow-hidden transition-colors ${
        isAnnouncement
          ? 'border-amber-500/35 hover:border-amber-500/50'
          : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="p-5">
        {/* Post Header */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/app/profile/${post.author_id}`}
              className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity"
            >
              {post.users?.avatar_url ? (
                <img src={post.users.avatar_url} alt={authorName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-sm font-bold font-poppins">
                  {initial}
                </div>
              )}
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/app/profile/${post.author_id}`}
                  className="text-sm font-semibold text-[var(--text-primary)] font-poppins hover:text-primary transition-colors truncate"
                >
                  {authorName}
                </Link>
                {isAnnouncement && (
                  <StatusPill
                    label="Announcement"
                    variant="warning"
                    dot
                    className="text-[10px] px-2 py-0"
                  />
                )}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5 truncate">
                {authorRole} · {timeAgo(post.created_at)}
              </p>
            </div>
          </div>

          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Post actions"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -6 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 w-48 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden z-20 py-1"
                >
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-2 font-poppins"
                  >
                    <LinkIcon className="w-3.5 h-3.5" /> Copy Link
                  </button>
                  {currentUser && currentUser.id === post.author_id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          toast('Edit feature coming soon!');
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-2 font-poppins"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit Post
                      </button>
                      <button
                        type="button"
                        onClick={handleDeletePost}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-2 font-poppins"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Post
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        toast.success('Post reported');
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-2 font-poppins"
                    >
                      <Flag className="w-3.5 h-3.5" /> Report Post
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Post Content */}
        {isAnnouncement && (
          <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400 font-poppins">
            <Megaphone className="w-3.5 h-3.5" />
            Highlighted academic update
          </div>
        )}
        {post.title && (
          <h3 className="text-[15px] font-semibold text-[var(--text-primary)] font-outfit mb-1.5 tracking-tight">
            {post.title}
          </h3>
        )}
        <p className="text-[13.5px] text-[var(--text-secondary)] font-poppins leading-relaxed whitespace-pre-line mb-3.5">
          {post.content}
        </p>

        {/* Post Media Attachments */}
        {(images.length > 0 || documents.length > 0) && (
          <div className="mb-4 space-y-3">
            {images.length > 0 && (
              <div className={`grid gap-2 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {images.map((img: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => window.open(img.url, '_blank')}
                    className="rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-2)] max-h-[420px] flex items-center justify-center cursor-zoom-in group"
                  >
                    <img
                      src={img.url}
                      alt="Academic attachment"
                      className="max-w-full max-h-[420px] object-contain group-hover:scale-[1.01] transition-transform duration-200"
                    />
                  </button>
                ))}
              </div>
            )}
            {documents.length > 0 && (
              <div className="flex flex-col gap-2">
                {documents.map((doc: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-between gap-3 max-w-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)] font-poppins truncate">
                          {doc.name || 'Academic Attachment'}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5">
                          {doc.size
                            ? `${(doc.size / 1024).toFixed(1)} KB`
                            : 'Scholar Note / Resource Document'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 bg-[var(--surface-1)] border border-[var(--border-strong)] hover:border-primary/40 text-[var(--text-primary)] hover:text-primary text-xs font-semibold rounded-lg transition-colors font-poppins shrink-0"
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tags */}
        {parsedTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3.5">
            {parsedTags.map((tag: string) => (
              <StatusPill
                key={tag}
                label={tag}
                variant="primary"
                className="text-[11px] font-medium"
              />
            ))}
          </div>
        )}

        {/* Post Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleLike}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors text-xs font-medium font-poppins tabular-nums ${
                isLiked
                  ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
                  : 'text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              <span>{likesCount}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleComments}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors text-xs font-medium font-poppins tabular-nums ${
                showComments
                  ? 'text-primary bg-primary/10'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>{commentsCount}</span>
            </button>
            <button
              type="button"
              onClick={handleShareClick}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[var(--text-muted)] hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-xs font-medium font-poppins tabular-nums"
            >
              <Share2 className="w-4 h-4" />
              <span>{sharesCount}</span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Bookmark post"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
          >
            <BookmarkPlus className="w-4 h-4" />
          </button>
        </div>

        {/* Comments Section */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden mt-3.5 pt-3.5 border-t border-[var(--border-subtle)]"
            >
              {isLoadingComments && comments.length === 0 ? (
                <div className="py-4 text-center text-xs text-[var(--text-muted)] font-poppins">
                  Loading comments...
                </div>
              ) : comments.length > 0 && (
                <div className="space-y-3 mb-4">
                  {comments.map((comment: any) => (
                    <div key={comment.id} className="flex gap-2.5">
                      <div className="w-8 h-8 shrink-0 rounded-lg overflow-hidden bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center">
                        {comment.users?.avatar_url ? (
                          <img
                            src={comment.users.avatar_url}
                            alt={comment.users?.name || 'U'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold font-poppins">
                            {comment.users?.name?.[0] || 'U'}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 bg-[var(--surface-2)]/70 border border-[var(--border-subtle)] rounded-xl p-3">
                        <div className="flex justify-between items-center gap-2 mb-1">
                          <span className="text-xs font-semibold text-[var(--text-primary)] font-poppins truncate">
                            {comment.users?.name || 'Unknown Scholar'}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] font-poppins shrink-0">
                            {timeAgo(comment.created_at)}
                          </span>
                        </div>
                        {comment.content && (
                          <p className="text-[13px] text-[var(--text-secondary)] font-poppins leading-relaxed">
                            {comment.content}
                          </p>
                        )}
                        {comment.image_url && (
                          <div className="mt-2 rounded-lg overflow-hidden border border-[var(--border-subtle)] max-w-sm">
                            <img
                              src={comment.image_url}
                              alt="Attached media"
                              className="w-full h-auto object-cover max-h-60"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {currentUser && (
                <div className="flex gap-2.5 items-start">
                  <div className="w-8 h-8 shrink-0 rounded-lg overflow-hidden bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center mt-1">
                    {currentUserAvatar ? (
                      <img src={currentUserAvatar} alt="Me" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-primary flex items-center justify-center text-white text-xs font-bold font-poppins">
                        {currentUser.user_metadata?.name?.[0] ||
                          currentUser.email?.[0]?.toUpperCase() ||
                          'U'}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-2 focus-within:border-primary/50 transition-colors">
                    {commentPhotoPreview && (
                      <div className="relative inline-block self-start mb-2">
                        <img
                          src={commentPhotoPreview}
                          alt="upload preview"
                          className="h-16 w-auto rounded-lg border border-[var(--border-subtle)]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCommentPhoto(null);
                            setCommentPhotoPreview(null);
                          }}
                          className="absolute -top-1.5 -right-1.5 p-0.5 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleComment();
                          }
                        }}
                        placeholder="Add a scholarly comment..."
                        className="flex-1 bg-transparent border-none outline-none text-sm text-[var(--text-primary)] font-poppins placeholder:text-[var(--text-muted)] px-1"
                      />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={commentPhotoInputRef}
                        onChange={handlePhotoSelect}
                      />
                      <button
                        type="button"
                        onClick={() => commentPhotoInputRef.current?.click()}
                        className="p-1.5 text-[var(--text-muted)] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg hover:bg-[var(--surface-1)]"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleComment}
                        disabled={!newComment.trim() && !commentPhoto}
                        className="p-1.5 text-primary hover:bg-primary/10 transition-colors disabled:opacity-40 rounded-lg"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        post={post}
        currentUser={currentUser}
        onShareContent={handleShareSubmit}
      />
    </motion.article>
  );
};
