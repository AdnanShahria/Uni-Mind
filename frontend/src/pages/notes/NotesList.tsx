import { motion, AnimatePresence } from 'framer-motion';
import { useState, useRef, useEffect } from 'react';
import { FileText, Clock, Star, Share2, MoreHorizontal, Search, Trash2, Edit3 } from 'lucide-react';
import { NoteType } from './types';
import { fadeIn } from './data';
import { NoteWorkspaceModal } from './workspace';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';
import { toast } from 'react-hot-toast';

interface NotesListProps {
  notes: NoteType[];
  isLoading: boolean;
  searchQuery: string;
  viewMode: 'list' | 'grid';
  onClearFilters: () => void;
  toggleStar: (e: React.MouseEvent, noteId: string | number) => void;
  onNoteDeleted: (id: string | number) => void;
  onNoteUpdated: () => void;
  newNoteIdToOpen?: string | number | null;
  setNewNoteIdToOpen?: (val: null) => void;
}

export const NotesList = ({
  notes,
  isLoading,
  searchQuery,
  viewMode,
  onClearFilters,
  toggleStar,
  onNoteDeleted,
  onNoteUpdated,
  newNoteIdToOpen,
  setNewNoteIdToOpen,
}: NotesListProps) => {
  const [selectedNote, setSelectedNote] = useState<NoteType | null>(null);
  const [modalAction, setModalAction] = useState<'view' | 'edit' | 'delete'>('view');
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (newNoteIdToOpen && notes.length > 0) {
      const foundNote = notes.find(n => n.id === newNoteIdToOpen);
      if (foundNote) {
        setSelectedNote(foundNote);
        setModalAction('edit');
        if (setNewNoteIdToOpen) setNewNoteIdToOpen(null);
      }
    }
  }, [newNoteIdToOpen, notes, setNewNoteIdToOpen]);

  const handleNoteClick = (note: NoteType) => {
    setModalAction('view');
    setSelectedNote(note);
  };

  const handleShareClick = (e: React.MouseEvent, title: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${window.location.origin}/app/notes`).then(() => {
      toast.success(`Share link copied for "${title}"`);
    });
  };

  const handleOptionsClick = (e: React.MouseEvent, noteId: string | number) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === noteId ? null : noteId);
  };

  const handleMenuDelete = (e: React.MouseEvent, note: NoteType) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setModalAction('delete');
    setSelectedNote(note);
  };

  const handleMenuEdit = (e: React.MouseEvent, note: NoteType) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setModalAction('edit');
    setSelectedNote(note);
  };

  const handleStarFromDetail = (id: string | number) => {
    const fakeEvent = { stopPropagation: () => {} } as React.MouseEvent;
    toggleStar(fakeEvent, id);
    if (selectedNote && selectedNote.id === id) {
      setSelectedNote(prev => prev ? { ...prev, starred: !prev.starred } : null);
    }
  };

  const renderBadges = (note: NoteType) => (
    <>
      {note.aiSummary && <StatusPill label="AI" variant="info" className="px-2 py-0 text-[10px]" />}
      {note.fileUrl && <StatusPill label="PDF/Img" variant="primary" className="px-2 py-0 text-[10px]" />}
      {note.community_name && <StatusPill label={note.community_name} variant="success" className="px-2 py-0 text-[10px]" />}
    </>
  );

  const renderMenu = (note: NoteType, showAlways: boolean) => (
    <div className="relative" ref={openMenuId === note.id ? menuRef : undefined}>
      <button
        type="button"
        onClick={e => handleOptionsClick(e, note.id)}
        aria-label="More options"
        className={`w-7 h-7 rounded-lg hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all ${
          showAlways ? '' : 'sm:opacity-0 sm:group-hover:opacity-100'
        }`}
      >
        <MoreHorizontal className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {openMenuId === note.id && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full mt-1 w-40 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl z-50 overflow-hidden py-1"
          >
            <button
              type="button"
              onClick={e => handleMenuEdit(e, note)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Open & Edit
            </button>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); toggleStar(e, note.id); setOpenMenuId(null); }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
            >
              <Star className="w-3.5 h-3.5" fill={note.starred ? 'currentColor' : 'none'} />
              {note.starred ? 'Unstar' : 'Star'}
            </button>
            <div className="h-px bg-[var(--border-subtle)] my-1" />
            <button
              type="button"
              onClick={e => handleMenuDelete(e, note)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <>
      <motion.div variants={fadeIn}>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Recent Notes{' '}
            {searchQuery && (
              <span className="normal-case tracking-normal font-normal ml-1">
                ({notes.length} results)
              </span>
            )}
          </h3>
          <button
            type="button"
            onClick={() => { onClearFilters(); toast.success('Showing all notes'); }}
            className="text-xs text-primary font-medium hover:underline"
          >
            View All
          </button>
        </div>

        {isLoading ? (
          viewMode === 'list' ? (
            <SkeletonLoader variant="table" lines={5} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonLoader key={i} variant="card" lines={3} />
              ))}
            </div>
          )
        ) : notes.length === 0 ? (
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] py-6">
            <EmptyState
              icon={<Search className="w-5 h-5" />}
              title="No notes found"
              description="Try clearing your search filter or upload a new document to get started."
              action={
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="px-3.5 py-2 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
                >
                  Clear Filters
                </button>
              }
            />
          </div>
        ) : (
          <div
            className={
              viewMode === 'list'
                ? 'rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
            }
          >
            {notes.map((note, i) => (
              <motion.div
                key={note.id || i}
                onClick={() => handleNoteClick(note)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, delay: Math.min((i % 10) * 0.03, 0.2) }}
                className={
                  viewMode === 'list'
                    ? `flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 hover:bg-[var(--surface-2)]/60 transition-colors cursor-pointer group relative first:rounded-t-2xl last:rounded-b-2xl ${openMenuId === note.id ? 'z-50' : 'z-0'}`
                    : `flex flex-col p-4 sm:p-5 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all cursor-pointer group gap-3 relative ${openMenuId === note.id ? 'z-50' : 'z-0'}`
                }
              >
                <div
                  className={
                    viewMode === 'list'
                      ? 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0'
                      : 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center'
                  }
                >
                  <FileText className={`w-4.5 h-4.5 sm:w-5 sm:h-5 ${note.color}`} />
                </div>

                {viewMode === 'list' ? (
                  <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-primary transition-colors">
                            {note.title}
                          </p>
                          {renderBadges(note)}
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 shrink-0 sm:hidden">
                          <Clock className="w-3 h-3" />
                          {note.lastEdited}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-[var(--text-muted)]">
                          {note.course} · {note.pages} page{note.pages !== 1 ? 's' : ''}
                        </p>
                        <div className="flex items-center gap-0.5 sm:hidden">
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); toggleStar(e, note.id); }}
                            aria-label="Toggle star"
                            className={`w-7 h-7 rounded-lg hover:bg-amber-500/10 flex items-center justify-center transition-colors ${
                              note.starred ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-amber-500'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5" fill={note.starred ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            type="button"
                            onClick={e => handleShareClick(e, note.title)}
                            aria-label="Share note"
                            className="w-7 h-7 rounded-lg hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          {renderMenu(note, true)}
                        </div>
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {note.lastEdited}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); toggleStar(e, note.id); }}
                          aria-label="Toggle star"
                          className={`w-7 h-7 rounded-lg hover:bg-amber-500/10 flex items-center justify-center transition-colors ${
                            note.starred ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-amber-500'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" fill={note.starred ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={e => handleShareClick(e, note.title)}
                          aria-label="Share note"
                          className="w-7 h-7 rounded-lg hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        {renderMenu(note, false)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-primary transition-colors">
                          {note.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        {renderBadges(note)}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-2">
                        {note.course} · {note.pages} page{note.pages !== 1 ? 's' : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                      <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {note.lastEdited}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); toggleStar(e, note.id); }}
                          aria-label="Toggle star"
                          className={`w-7 h-7 rounded-lg hover:bg-amber-500/10 flex items-center justify-center transition-colors ${
                            note.starred ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-amber-500'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" fill={note.starred ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={e => handleShareClick(e, note.title)}
                          aria-label="Share note"
                          className="w-7 h-7 rounded-lg hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        {renderMenu(note, true)}
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      <NoteWorkspaceModal
        note={selectedNote}
        isOpen={!!selectedNote}
        onClose={() => { setSelectedNote(null); setModalAction('view'); }}
        onDeleted={(id) => { onNoteDeleted(id); setSelectedNote(null); }}
        onStarToggled={handleStarFromDetail}
        onUpdated={onNoteUpdated}
        initialEditMode={modalAction === 'edit'}
        initialDeleteConfirm={modalAction === 'delete'}
      />
    </>
  );
};
