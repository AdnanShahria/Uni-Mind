import { motion } from 'framer-motion';
import { Image as ImageIcon, FileText, Sparkles, PenSquare } from 'lucide-react';
import { useState, useRef } from 'react';
import { CreatePostModal } from './CreatePostModal';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

interface PostInputProps {
  currentUser: any;
  onPostCreated: () => void;
}

export const PostInput = ({ currentUser, onPostCreated }: PostInputProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [selectedNote, setSelectedNote] = useState<File | null>(null);
  const [isAIAssistActive, setIsAIAssistActive] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setIsModalOpen(false);
    setSelectedPhoto(null);
    setSelectedNote(null);
    setIsAIAssistActive(false);
  };

  return (
    <>
      <motion.div
        variants={fadeIn}
        className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors p-4 cursor-text"
        onClick={() => setIsModalOpen(true)}
      >
        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={photoInputRef}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              setSelectedPhoto(e.target.files[0]);
              setIsModalOpen(true);
            }
          }}
        />
        <input
          type="file"
          accept=".pdf,.doc,.docx,.txt"
          className="hidden"
          ref={noteInputRef}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              setSelectedNote(e.target.files[0]);
              setIsModalOpen(true);
            }
          }}
        />

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white text-sm font-bold font-poppins shrink-0 overflow-hidden">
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
          <div className="flex-1 min-w-0">
            <div className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 flex items-center text-sm text-[var(--text-muted)] font-poppins hover:border-[var(--border-strong)] transition-colors cursor-pointer truncate">
              What are you researching or thinking about?
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                photoInputRef.current?.click();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-xs font-poppins font-medium"
            >
              <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Image
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                noteInputRef.current?.click();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-xs font-poppins font-medium"
            >
              <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Document
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsAIAssistActive(true);
                setIsModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-xs font-poppins font-medium"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              AI Draft
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsModalOpen(true);
            }}
            disabled={!currentUser}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold font-poppins hover:brightness-110 transition-all disabled:opacity-50"
          >
            <PenSquare className="w-3.5 h-3.5" />
            New Post
          </button>
        </div>

        {!currentUser && (
          <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-2.5 text-center font-poppins">
            You must be logged in to post.
          </p>
        )}
      </motion.div>

      <CreatePostModal
        isOpen={isModalOpen}
        onClose={handleClose}
        currentUser={currentUser}
        onPostCreated={onPostCreated}
        initialPhoto={selectedPhoto}
        initialNote={selectedNote}
        initialAIAssist={isAIAssistActive}
      />
    </>
  );
};
