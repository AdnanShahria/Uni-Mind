import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Users, Trash2, MessageSquare, Send, ChevronDown, ChevronUp, Image as ImageIcon, Link, Calendar, X, Plus, FileText } from 'lucide-react';
import { turso } from '../../../../utils/tursoClient';
import { uploadImageToImgbb } from '../../../../utils/imgbbUpload';
import { SpringModal } from '../../../../components/libraries/transitions/SpringModal';
import { EmptyState } from '../../../../components/base/EmptyState';

interface FeedTabProps {
  posts: any[];
  userRole: string | null;
  userId: string | null;
  newPostTitle: string;
  setNewPostTitle: (t: string) => void;
  newPostContent: string;
  setNewPostContent: (c: string) => void;
  isPosting: boolean;
  handleCreatePost: (attachments?: any[], eventId?: string | null, resourceId?: string | null) => Promise<void> | void;
  handleJoinCommunity: () => void;
  handleDeletePost: (id: string) => void;
  activeCommentsPostId: string | null;
  handleToggleComments: (id: string) => void;
  postComments: Record<string, any[]>;
  commentInputs: Record<string, string>;
  setCommentInputs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  handleSubmitComment: (id: string) => void;
  setActiveTab: (tab: any) => void;
}

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(dateStr).toLocaleDateString();
};

const Avatar = ({ url, name, size = 'md' }: { url?: string | null; name: string; size?: 'sm' | 'md' | 'lg' }) => {
  const sizeClass = size === 'sm' ? 'w-7 h-7 text-[10px]' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-9 h-9 text-xs';
  return (
    <div className={`${sizeClass} rounded-xl bg-[var(--surface-2)] flex items-center justify-center font-semibold text-[var(--text-primary)] uppercase overflow-hidden shrink-0 border border-[var(--border-subtle)]`}>
      {url ? <img src={url} alt={name} className="w-full h-full object-cover" /> : name.substring(0, 2)}
    </div>
  );
};

export const FeedTab = ({
  posts,
  userRole,
  userId,
  newPostTitle,
  setNewPostTitle,
  newPostContent,
  setNewPostContent,
  isPosting,
  handleCreatePost,
  handleJoinCommunity,
  handleDeletePost,
  activeCommentsPostId,
  handleToggleComments,
  postComments,
  commentInputs,
  setCommentInputs,
  handleSubmitComment,
  setActiveTab
}: FeedTabProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [showEventDropdown, setShowEventDropdown] = useState(false);
  const [showResourceDropdown, setShowResourceDropdown] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isPosting && newPostContent === '') {
      setIsModalOpen(false);
    }
  }, [isPosting, newPostContent]);

  useEffect(() => {
    turso.from('events').select().then((res: any) => {
      if (res.data) setEvents(res.data);
    });
    turso.from('notes').select().then((res: any) => {
      if (res.data) setNotes(res.data);
    });
  }, []);

  useEffect(() => {
    if (!isModalOpen) {
      setSelectedPhoto(null);
      setSelectedEventId(null);
      setSelectedResourceId(null);
      setShowEventDropdown(false);
      setShowResourceDropdown(false);
    }
  }, [isModalOpen]);

  const onPublish = async () => {
    const attachments: any[] = [];
    if (selectedPhoto) {
      const imgName = `post-${userId}-${Date.now()}`;
      const result = await uploadImageToImgbb(selectedPhoto, imgName);
      if (result.success && result.url) {
        attachments.push({ url: result.url, name: selectedPhoto.name, size: selectedPhoto.size, type: 'image' });
      }
    }
    await handleCreatePost(attachments, selectedEventId, selectedResourceId);
  };

  return (
    <motion.div
      key="feed-panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {/* Header / Join Gate */}
      {userRole ? (
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] tracking-tight">
            Community Feed
          </h2>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary/90 text-white text-xs font-semibold rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Post
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] py-6">
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="Join to participate"
            description="Become a member of this community to publish posts and join discussions."
            action={
              <button
                type="button"
                onClick={handleJoinCommunity}
                className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Join Community
              </button>
            }
          />
        </div>
      )}

      {/* Create Post Modal */}
      <SpringModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Post"
        subtitle="Share findings, questions, or study resources"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
              Title (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Interesting finding..."
              value={newPostTitle}
              onChange={(e) => setNewPostTitle(e.target.value)}
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
              Post Details
            </label>
            <textarea
              placeholder="Share your thoughts, research findings, or ask for guidance..."
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              rows={5}
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none resize-none leading-relaxed custom-scrollbar transition-colors"
            />
          </div>

          {(selectedPhoto || selectedEventId || selectedResourceId) && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
              {selectedPhoto && (
                <div className="relative rounded-lg overflow-hidden border border-[var(--border-subtle)] shrink-0 group">
                  <img src={URL.createObjectURL(selectedPhoto)} alt="preview" className="h-16 w-auto object-cover" />
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(null)}
                    className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-rose-500 rounded-full text-white transition-colors"
                    aria-label="Remove image"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedEventId && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 border border-primary/25 rounded-lg text-primary text-xs font-medium">
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[150px]">{events.find(e => e.id === selectedEventId)?.title || 'Linked Event'}</span>
                  <button type="button" onClick={() => setSelectedEventId(null)} className="hover:text-rose-500 ml-1"><X className="w-3.5 h-3.5" /></button>
                </div>
              )}
              {selectedResourceId && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded-lg text-emerald-700 dark:text-emerald-400 text-xs font-medium">
                  <Link className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[150px]">{notes.find(n => n.id === selectedResourceId)?.title || 'Linked Resource'}</span>
                  <button type="button" onClick={() => setSelectedResourceId(null)} className="hover:text-rose-500 ml-1"><X className="w-3.5 h-3.5" /></button>
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between relative">
            <div className="flex items-center gap-1.5 relative">
              <input type="file" accept="image/*" className="hidden" ref={photoInputRef} onChange={(e) => e.target.files && setSelectedPhoto(e.target.files[0])} />

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="p-2 text-[var(--text-muted)] hover:text-primary hover:bg-primary/10 rounded-xl transition-colors"
                title="Upload Image"
              >
                <ImageIcon className="w-4 h-4" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => { setShowResourceDropdown(!showResourceDropdown); setShowEventDropdown(false); }}
                  className="p-2 text-[var(--text-muted)] hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-colors"
                  title="Link Resource"
                >
                  <Link className="w-4 h-4" />
                </button>
                <AnimatePresence>
                  {showResourceDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute bottom-full left-0 mb-2 w-52 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden z-50"
                    >
                      <div className="px-3 py-2 border-b border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-muted)] uppercase">My Notes</div>
                      <div className="max-h-40 overflow-y-auto custom-scrollbar">
                        {notes.length === 0 ? (
                          <div className="p-3 text-xs text-[var(--text-muted)] text-center">No notes found</div>
                        ) : (
                          notes.map(n => (
                            <button
                              type="button"
                              key={n.id}
                              onClick={() => { setSelectedResourceId(n.id); setShowResourceDropdown(false); }}
                              className="w-full text-left px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] truncate transition-colors"
                            >
                              {n.title}
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => { setShowEventDropdown(!showEventDropdown); setShowResourceDropdown(false); }}
                  className="p-2 text-[var(--text-muted)] hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 rounded-xl transition-colors"
                  title="Link Event"
                >
                  <Calendar className="w-4 h-4" />
                </button>
                <AnimatePresence>
                  {showEventDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute bottom-full left-0 mb-2 w-52 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden z-50"
                    >
                      <div className="px-3 py-2 border-b border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-muted)] uppercase">Events</div>
                      <div className="max-h-40 overflow-y-auto custom-scrollbar">
                        {events.length === 0 ? (
                          <div className="p-3 text-xs text-[var(--text-muted)] text-center">No events found</div>
                        ) : (
                          events.map(e => (
                            <button
                              type="button"
                              key={e.id}
                              onClick={() => { setSelectedEventId(e.id); setShowEventDropdown(false); }}
                              className="w-full text-left px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] truncate transition-colors"
                            >
                              {e.title}
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <button
              type="button"
              onClick={onPublish}
              disabled={isPosting || !newPostContent.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-40"
            >
              {isPosting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isPosting ? 'Posting...' : 'Publish Post'}
            </button>
          </div>
        </div>
      </SpringModal>

      {/* Posts Feed */}
      <div className="space-y-3.5">
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] py-6">
            <EmptyState
              icon={<MessageSquare className="w-6 h-6" />}
              title="No posts yet"
              description="Be the first to spark a conversation in this community."
            />
          </div>
        ) : (
          posts.map((post, i) => {
            const isCommentsOpen = activeCommentsPostId === post.id;
            const comments = postComments[post.id] || [];
            const canDelete = userId === post.author_id || userRole === 'owner' || userRole === 'moderator';

            return (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.03, 0.2) }}
                className="group rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-1)] overflow-hidden transition-colors"
              >
                <div className="p-4 md:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar url={post.author_avatar} name={post.author_name || 'Scholar'} size="md" />
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)] leading-none">{post.author_name || 'Scholar'}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1">{timeAgo(post.created_at)}</p>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label="Delete post"
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-[var(--text-muted)] hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-all shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-3.5 space-y-1.5">
                    {post.title && (
                      <h4 className="text-[15px] font-semibold text-[var(--text-primary)] leading-snug">{post.title}</h4>
                    )}
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">{post.content}</p>
                  </div>

                  {(() => {
                    let attachments: any[] = [];
                    try {
                      if (post.attachments) {
                        attachments = typeof post.attachments === 'string' ? JSON.parse(post.attachments) : post.attachments;
                      } else if (post.media_urls) {
                        const parsed = typeof post.media_urls === 'string' ? JSON.parse(post.media_urls) : post.media_urls;
                        attachments = Array.isArray(parsed) ? parsed.map(url => ({ url, type: 'image' })) : [];
                      }
                    } catch { /* ignore */ }

                    const images = attachments.filter(a => a.type === 'image');
                    const documents = attachments.filter(a => a.type === 'document');

                    return (
                      <div className="mt-3 flex flex-col gap-2">
                        {images.length > 0 && (
                          <div className={`grid gap-2 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                            {images.map((img: any, idx: number) => (
                              <div
                                key={idx}
                                className="rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-2)] max-h-[350px] flex items-center justify-center cursor-zoom-in"
                                onClick={() => window.open(img.url, '_blank')}
                              >
                                <img src={img.url} alt="attached" className="w-full h-full object-cover" />
                              </div>
                            ))}
                          </div>
                        )}
                        {documents.length > 0 && (
                          <div className="flex flex-col gap-2">
                            {documents.map((doc: any, idx: number) => (
                              <div key={idx} className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                <div className="w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                                  <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{doc.name || 'Document'}</p>
                                  {doc.size && (
                                    <p className="text-[11px] text-[var(--text-muted)]">{(doc.size / 1024).toFixed(1)} KB</p>
                                  )}
                                </div>
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-semibold rounded-lg transition-colors shrink-0"
                                >
                                  View
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                        {(post.linked_event_id || post.linked_resource_id) && (
                          <div className="flex flex-wrap gap-2">
                            {post.linked_event_id && (() => {
                              const event = events.find(e => e.id === post.linked_event_id);
                              return (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('events')}
                                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 hover:bg-primary/15 transition-colors border border-primary/25 rounded-xl text-primary text-xs font-medium"
                                >
                                  {event?.image_url ? (
                                    <img src={event.image_url} alt="event logo" className="w-4 h-4 rounded object-cover" />
                                  ) : (
                                    <Calendar className="w-3.5 h-3.5" />
                                  )}
                                  <span>{event?.title || 'Linked Event'}</span>
                                </button>
                              );
                            })()}
                            {post.linked_resource_id && (() => {
                              const note = notes.find(n => n.id === post.linked_resource_id);
                              return (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('resources')}
                                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/15 transition-colors border border-emerald-500/25 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs font-medium"
                                >
                                  {note?.color ? (
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: note.color }} />
                                  ) : (
                                    <Link className="w-3.5 h-3.5" />
                                  )}
                                  <span>{note?.title || 'Attached Resource'}</span>
                                </button>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex items-center gap-3 mt-4 pt-3 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => handleToggleComments(post.id)}
                      className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${isCommentsOpen ? 'text-primary' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {comments.length > 0 ? `${comments.length} ${comments.length === 1 ? 'Reply' : 'Replies'}` : 'Reply'}
                      {isCommentsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Inline Comments */}
                <AnimatePresence>
                  {isCommentsOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-[var(--border-subtle)]"
                    >
                      <div className="px-4 md:px-5 py-4 space-y-3 bg-[var(--surface-2)]/50">
                        {comments.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)] text-center py-2">No replies yet. Start the conversation!</p>
                        ) : (
                          <div className="space-y-2.5 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                            {comments.map((comment) => (
                              <div key={comment.id} className="flex gap-2.5">
                                <Avatar url={comment.author_avatar} name={comment.author_name || 'Scholar'} size="sm" />
                                <div className="flex-1 min-w-0 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl px-3 py-2">
                                  <div className="flex items-center justify-between gap-2 mb-0.5">
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">{comment.author_name || 'Scholar'}</span>
                                    <span className="text-[10px] text-[var(--text-muted)]">{timeAgo(comment.created_at)}</span>
                                  </div>
                                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">{comment.content}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {userRole && (
                          <div className="flex gap-2 pt-1">
                            <input
                              type="text"
                              placeholder="Write a reply..."
                              value={commentInputs[post.id] || ''}
                              onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                              onKeyDown={(e) => e.key === 'Enter' && handleSubmitComment(post.id)}
                              className="flex-1 bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/40 rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors"
                            />
                            <button
                              type="button"
                              onClick={() => handleSubmitComment(post.id)}
                              aria-label="Send reply"
                              className="px-3.5 bg-primary hover:bg-primary/90 text-white rounded-xl transition-colors flex items-center justify-center shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>
    </motion.div>
  );
};
