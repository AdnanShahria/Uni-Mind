import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Hash,
  Megaphone,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { turso } from '../../utils/tursoClient';
import { uploadImageToImgbb, fileToBase64 } from '../../utils/imgbbUpload';
import { SpringModal } from '../libraries/transitions/SpringModal';
import { StatusPill } from '../libraries/transitions/StatusPill';
import toast from 'react-hot-toast';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  onPostCreated: () => void;
  initialPhoto?: File | null;
  initialNote?: File | null;
  initialAIAssist?: boolean;
}

export const CreatePostModal = ({
  isOpen,
  onClose,
  currentUser,
  onPostCreated,
  initialPhoto = null,
  initialNote = null,
  initialAIAssist = false,
}: CreatePostModalProps) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [isAIAssistActive, setIsAIAssistActive] = useState(false);
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [selectedNote, setSelectedNote] = useState<File | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedPhoto(initialPhoto || null);
      setSelectedNote(initialNote || null);
      setIsAIAssistActive(!!initialAIAssist);
      setIsAnnouncement(false);
    } else {
      setTitle('');
      setContent('');
      setTags([]);
      setTagInput('');
      setSelectedPhoto(null);
      setSelectedNote(null);
      setIsAIAssistActive(false);
      setIsAnnouncement(false);
      setAiPrompt('');
    }
  }, [isOpen, initialPhoto, initialNote, initialAIAssist]);

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newTag = tagInput.trim().replace(/^#/, '');
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handlePost = async () => {
    if (!content.trim() || !currentUser) return;

    setIsPosting(true);
    const mediaUrls: string[] = [];
    const attachments: any[] = [];
    let postType = 'text';

    if (isAnnouncement) {
      postType = 'announcement';
    }

    if (selectedPhoto && !isAnnouncement) {
      postType = 'image';
      try {
        const imgName = `post-${currentUser.id}-${Date.now()}`;
        const result = await uploadImageToImgbb(selectedPhoto, imgName);
        if (result.success && result.url) {
          mediaUrls.push(result.url);
          attachments.push({
            url: result.url,
            name: selectedPhoto.name,
            size: selectedPhoto.size,
            type: 'image',
          });
        } else {
          console.warn('IMGBB upload failed, using base64 fallback:', result.error);
          const base64 = await fileToBase64(selectedPhoto);
          mediaUrls.push(base64);
          attachments.push({
            url: base64,
            name: selectedPhoto.name,
            size: selectedPhoto.size,
            type: 'image',
          });
        }
      } catch (err) {
        console.error('Error uploading photo:', err);
      }
    }

    if (selectedNote && !isAnnouncement) {
      postType = 'document';
      try {
        const base64 = await fileToBase64(selectedNote);
        mediaUrls.push(base64);
        attachments.push({
          url: base64,
          name: selectedNote.name,
          size: selectedNote.size,
          type: 'document',
        });
      } catch (err) {
        console.error('Error processing note document:', err);
      }
    }

    const { error } = await turso.from('posts').insert([
      {
        author_id: currentUser.id,
        title: title.trim() || null,
        content: content.trim(),
        type: postType,
        tags: JSON.stringify(tags.map((t) => `#${t}`)),
        media_urls: JSON.stringify(mediaUrls),
        attachments: JSON.stringify(attachments),
      },
    ]);

    setIsPosting(false);
    if (!error) {
      setTitle('');
      setContent('');
      setTags([]);
      setTagInput('');
      setSelectedPhoto(null);
      setSelectedNote(null);
      setIsAIAssistActive(false);
      onPostCreated();
      onClose();
    } else {
      console.error('Error creating post:', error);
      toast.error('Error creating post: ' + (error?.message || JSON.stringify(error)));
    }
  };

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Academic Post"
      subtitle="Share insights, notes, or questions with your scholarly network."
      size="lg"
    >
      <div className="space-y-5 font-poppins">
        {/* User Info Row */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white text-sm font-bold shrink-0 overflow-hidden">
            {currentUser?.user_metadata?.avatar_url ? (
              <img
                src={currentUser.user_metadata.avatar_url}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              currentUser?.user_metadata?.name?.[0] ||
              currentUser?.email?.[0]?.toUpperCase() ||
              'U'
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {currentUser?.user_metadata?.name || 'Scholar'}
            </p>
            <div className="mt-0.5">
              <StatusPill
                label={currentUser?.user_metadata?.role || 'Academic'}
                variant="primary"
                className="text-[10px] px-2 py-0"
              />
            </div>
          </div>
        </div>

        {/* Title Input */}
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
            Post Title
          </label>
          <input
            type="text"
            placeholder="e.g. A New Approach to Quantum Mechanics..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] font-outfit placeholder:text-[var(--text-muted)] focus:border-primary/50 outline-none transition-colors"
          />
        </div>

        {/* Description/Main Post */}
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
            Description
          </label>
          <textarea
            placeholder={
              isAIAssistActive
                ? 'AI is ready to draft...'
                : 'What are you researching or thinking about?'
            }
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full min-h-[140px] bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:border-primary/50 outline-none transition-colors"
          />
        </div>

        {/* AI Assist Box */}
        <AnimatePresence>
          {isAIAssistActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/25 rounded-xl p-3">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Tell AI what to write about..."
                  className="flex-1 bg-transparent border-none outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (aiPrompt.trim()) setContent('AI Draft: ' + aiPrompt);
                    setIsAIAssistActive(false);
                    setAiPrompt('');
                  }}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  Generate
                </button>
                <button
                  type="button"
                  onClick={() => setIsAIAssistActive(false)}
                  className="p-1 hover:bg-[var(--surface-2)] rounded-md text-[var(--text-muted)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hashtags */}
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
            Hashtags
          </label>
          <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-3 focus-within:border-primary/50 transition-colors">
            <div className="flex items-center gap-1.5 mb-2">
              <Hash className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] text-[var(--text-muted)] font-medium">
                Press Enter or comma to add tags
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 items-center">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 px-2.5 py-0.5 rounded-full text-xs font-medium"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="hover:opacity-70 ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder={
                  tags.length === 0 ? 'e.g. MachineLearning, Research' : 'Add more...'
                }
                className="bg-transparent border-none outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] min-w-[140px] flex-1"
              />
            </div>
          </div>
        </div>

        {/* Attachment Previews */}
        <AnimatePresence>
          {(selectedPhoto || selectedNote) && (
            <div className="flex flex-wrap gap-3">
              {selectedPhoto && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="relative rounded-xl overflow-hidden border border-[var(--border-subtle)] shrink-0 group"
                >
                  <img
                    src={URL.createObjectURL(selectedPhoto)}
                    alt="preview"
                    className="h-24 w-auto object-cover max-w-[200px]"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(null)}
                    aria-label="Remove image"
                    className="absolute top-1.5 right-1.5 p-1 bg-black/70 hover:bg-rose-600 rounded-full text-white transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
              {selectedNote && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="flex items-center gap-3 px-3.5 py-2.5 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl max-w-[260px]"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {selectedNote.name}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      {(selectedNote.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNote(null)}
                    className="p-1 hover:bg-[var(--surface-1)] rounded-md transition-colors text-[var(--text-muted)] shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </div>
          )}
        </AnimatePresence>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={photoInputRef}
              onChange={(e) => e.target.files && setSelectedPhoto(e.target.files[0])}
            />
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              className="hidden"
              ref={noteInputRef}
              onChange={(e) => e.target.files && setSelectedNote(e.target.files[0])}
            />

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              title="Add Image"
              className="p-2 rounded-xl hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => noteInputRef.current?.click()}
              title="Attach Document"
              className="p-2 rounded-xl hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <FileText className="w-4 h-4" />
            </button>
            <div className="w-px h-5 bg-[var(--border-subtle)] mx-1" />
            <button
              type="button"
              onClick={() => setIsAIAssistActive(!isAIAssistActive)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors text-xs font-medium border ${
                isAIAssistActive
                  ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30'
                  : 'border-transparent hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-purple-600 dark:hover:text-purple-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Enhance
            </button>
            <button
              type="button"
              onClick={() => setIsAnnouncement(!isAnnouncement)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors text-xs font-medium border ${
                isAnnouncement
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : 'border-transparent hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-amber-600 dark:hover:text-amber-400'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" /> Announcement
            </button>
          </div>

          <button
            type="button"
            onClick={handlePost}
            disabled={isPosting || !content.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:brightness-110 text-white text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPosting ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {isPosting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>
    </SpringModal>
  );
};
