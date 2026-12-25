import { motion } from 'framer-motion';
import { Plus, Search, FileText, Check, File, Globe, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NoteType } from '../types';

interface SourcesPaneProps {
  note: NoteType;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileFullScreen?: boolean;
}

export const SourcesPane = ({ note, isCollapsed, onToggleCollapse, isMobileFullScreen }: SourcesPaneProps) => {
  const effectiveCollapsed = isMobileFullScreen ? false : isCollapsed;

  return (
    <motion.div
      className={`bg-[var(--surface-1)] border-r border-[var(--border-subtle)] flex flex-col shrink-0 overflow-hidden relative ${
        isMobileFullScreen ? 'w-full' : 'hidden md:flex'
      }`}
      animate={{ width: isMobileFullScreen ? '100%' : (effectiveCollapsed ? 52 : 256) }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
    >
      <div className={`flex items-center p-3 border-b border-[var(--border-subtle)] ${effectiveCollapsed ? 'justify-center' : 'justify-between'}`}>
        {!effectiveCollapsed && (
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Sources</h3>
        )}
        {!isMobileFullScreen && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
            title={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {effectiveCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {effectiveCollapsed ? (
        <div className="flex-1 flex flex-col items-center py-3 gap-2">
          <button
            type="button"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
            title="Add source"
          >
            <Plus className="w-4 h-4" />
          </button>
          <div className="w-6 h-px bg-[var(--border-subtle)] my-1" />
          {note.fileUrl ? (
            <div className="p-2 rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400" title={note.title || 'Document'}>
              <FileText className="w-4 h-4" />
            </div>
          ) : (
            <div className="p-2 rounded-lg bg-primary/12 text-primary" title={`${note.title} (Text)`}>
              <File className="w-4 h-4" />
            </div>
          )}

          <div className="mt-auto">
            <button
              type="button"
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
              title="Fast Research"
            >
              <Globe className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="p-3">
              <button
                type="button"
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--surface-2)]/60 hover:bg-[var(--surface-2)] border border-dashed border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors mb-3"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Source
              </button>

              <div className="relative mb-4">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Search sources..."
                  className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/40 transition-colors"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center px-1 mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Documents</span>
                </div>

                {note.fileUrl ? (
                  <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)]">
                    <div className="w-7 h-7 rounded-lg bg-rose-500/12 flex items-center justify-center shrink-0">
                      <FileText className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    </div>
                    <span className="text-xs font-medium truncate flex-1 text-[var(--text-primary)]">
                      {note.title || (note.fileUrl?.split('/').pop()) || 'Document.pdf'}
                    </span>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                    <div className="w-7 h-7 rounded-lg bg-primary/12 flex items-center justify-center shrink-0">
                      <File className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-[var(--text-secondary)] truncate flex-1">
                      {note.title} (Text)
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              className="w-full py-2 bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Globe className="w-3.5 h-3.5" />
              Fast Research
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
};
