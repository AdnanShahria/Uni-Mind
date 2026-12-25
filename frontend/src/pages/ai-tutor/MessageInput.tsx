import { Sparkles, Send, Loader2, Paperclip, X, FileText, MoreHorizontal, Brain, Globe } from 'lucide-react';
import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const MessageInput = ({
  input,
  setInput,
  handleSend,
  isTyping = false,
  researchStatus = '',
  attachedFiles = [],
  onFileAttach,
  onFileRemove,
  activeTools = [],
  setActiveTools,
}: {
  input: string;
  setInput: (val: string) => void;
  handleSend: () => void;
  isTyping?: boolean;
  researchStatus?: string;
  attachedFiles?: File[];
  onFileAttach?: (files: FileList) => void;
  onFileRemove?: (index: number) => void;
  activeTools?: string[];
  setActiveTools?: (tools: string[]) => void;
}) => {
  const canSend = (input.trim() || attachedFiles.length > 0) && !isTyping;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showMenu, setShowMenu] = useState(false);

  const isActiveTyping = input.length > 0 || attachedFiles.length > 0 || activeTools.length > 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0 && onFileAttach) {
      onFileAttach(e.target.files);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showMenu && !(event.target as Element).closest('.more-options-menu')) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  const toggleTool = (toolId: string) => {
    if (!setActiveTools) return;
    if (activeTools.includes(toolId)) {
      setActiveTools(activeTools.filter(t => t !== toolId));
    } else {
      setActiveTools([...activeTools, toolId]);
    }
    setShowMenu(false);
  };

  const ToolsButtons = ({ isTop }: { isTop: boolean }) => (
    <motion.div
      layoutId="tools-group"
      className={`flex items-center gap-1.5 shrink-0 transition-opacity duration-200 ${isTop ? 'opacity-65 hover:opacity-100 z-10' : 'opacity-100 z-20'} relative`}
    >
      <div className="relative more-options-menu">
        <button
          type="button"
          onClick={() => setShowMenu(!showMenu)}
          className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center transition-colors border ${
            showMenu || activeTools.length > 0
              ? 'bg-primary/15 border-primary/30 text-primary'
              : 'bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          }`}
          title="AI Tools"
        >
          <MoreHorizontal className="w-4 h-4 md:w-5 md:h-5" />
        </button>

        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="absolute bottom-full left-0 mb-2.5 w-60 glass-floating border-[var(--border-strong)] rounded-2xl shadow-xl overflow-hidden py-1.5 flex flex-col z-50"
            >
              <div className="px-3.5 py-2 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider border-b border-[var(--border-subtle)] mb-1">
                Tools
              </div>

              {setActiveTools && (
                <>
                  <button
                    type="button"
                    onClick={() => toggleTool('fast_research')}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[var(--surface-2)] transition-colors text-left w-full"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${activeTools.includes('fast_research') ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400' : 'bg-[var(--surface-2)] text-[var(--text-muted)]'}`}>
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1">
                      <p className={`text-xs font-medium ${activeTools.includes('fast_research') ? 'text-purple-700 dark:text-purple-300' : 'text-[var(--text-primary)]'}`}>Fast Research</p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Search your local notes</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleTool('expanded_thinking')}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[var(--surface-2)] transition-colors text-left w-full"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${activeTools.includes('expanded_thinking') ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-[var(--surface-2)] text-[var(--text-muted)]'}`}>
                      <Brain className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1">
                      <p className={`text-xs font-medium ${activeTools.includes('expanded_thinking') ? 'text-emerald-700 dark:text-emerald-300' : 'text-[var(--text-primary)]'}`}>Expanded Thinking</p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Deep analytical reasoning</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleTool('web_search')}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[var(--surface-2)] transition-colors text-left w-full"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${activeTools.includes('web_search') ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400' : 'bg-[var(--surface-2)] text-[var(--text-muted)]'}`}>
                      <Globe className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1">
                      <p className={`text-xs font-medium ${activeTools.includes('web_search') ? 'text-cyan-700 dark:text-cyan-300' : 'text-[var(--text-primary)]'}`}>Web Search</p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Search the internet live</p>
                    </div>
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isTyping}
        title="Attach Context File"
        className="w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center transition-colors border bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50"
      >
        <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
      </button>
    </motion.div>
  );

  return (
    <div className="shrink-0 px-3 pb-3 pt-2 md:px-6 md:pb-5 border-t border-[var(--border-subtle)] bg-[var(--surface-0)] relative z-20">
      <motion.div layout className="max-w-4xl mx-auto flex flex-col gap-2">
        {/* Top Row: Tools (when active) + Active Tool Pills + Attachments */}
        {(isActiveTyping || activeTools.length > 0 || attachedFiles.length > 0) && (
          <motion.div layout className="flex items-center gap-2 min-h-[1px]">
            {isActiveTyping && <ToolsButtons isTop />}

            <motion.div layout className="flex items-center gap-1.5 z-10 overflow-x-auto scrollbar-none flex-1 min-w-0">
              <AnimatePresence>
                {activeTools.includes('fast_research') && (
                  <motion.div
                    key="tool-fast-research"
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-1.5 bg-purple-500/12 border border-purple-500/25 px-2.5 py-1 rounded-full w-fit shrink-0"
                  >
                    <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                    <span className="text-[11px] text-purple-700 dark:text-purple-300 font-medium whitespace-nowrap">Fast Research</span>
                    <button
                      type="button"
                      onClick={() => toggleTool('fast_research')}
                      className="text-purple-600 dark:text-purple-400 hover:opacity-75 p-0.5"
                      aria-label="Disable Fast Research"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                )}
                {activeTools.includes('expanded_thinking') && (
                  <motion.div
                    key="tool-expanded-thinking"
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-1.5 bg-emerald-500/12 border border-emerald-500/25 px-2.5 py-1 rounded-full w-fit shrink-0"
                  >
                    <Brain className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium whitespace-nowrap">Expanded Thinking</span>
                    <button
                      type="button"
                      onClick={() => toggleTool('expanded_thinking')}
                      className="text-emerald-600 dark:text-emerald-400 hover:opacity-75 p-0.5"
                      aria-label="Disable Expanded Thinking"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                )}
                {activeTools.includes('web_search') && (
                  <motion.div
                    key="tool-web-search"
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-1.5 bg-cyan-500/12 border border-cyan-500/25 px-2.5 py-1 rounded-full w-fit shrink-0"
                  >
                    <Globe className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="text-[11px] text-cyan-700 dark:text-cyan-300 font-medium whitespace-nowrap">Web Search</span>
                    <button
                      type="button"
                      onClick={() => toggleTool('web_search')}
                      className="text-cyan-600 dark:text-cyan-400 hover:opacity-75 p-0.5"
                      aria-label="Disable Web Search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                )}
                {attachedFiles.map((file, idx) => (
                  <motion.div
                    key={`file-${file.name}-${idx}`}
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border-subtle)] px-2.5 py-1 rounded-full w-fit max-w-[160px] shrink-0"
                  >
                    <FileText className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-[11px] text-[var(--text-primary)] font-medium truncate min-w-0">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => onFileRemove && onFileRemove(idx)}
                      className="text-[var(--text-muted)] hover:text-rose-500 transition-colors p-0.5"
                      aria-label={`Remove ${file.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}

        {/* Composer Row */}
        <motion.div layout className="flex items-end gap-2">
          {!isActiveTyping && <ToolsButtons isTop={false} />}

          <motion.div
            layout
            className={`flex-1 bg-[var(--surface-1)] border rounded-2xl p-1.5 flex items-end gap-1.5 transition-colors relative min-w-0 shadow-sm ${
              activeTools.includes('fast_research')
                ? 'border-purple-500/40'
                : 'border-[var(--border-subtle)] focus-within:border-primary/50'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              multiple
              accept=".txt,.md,.csv,.json,.pdf,.docx,image/*"
            />

            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (canSend) handleSend();
                }
              }}
              placeholder={
                researchStatus ||
                (isTyping
                  ? 'Thinking...'
                  : activeTools.length > 0
                  ? 'Tools active: Ask anything...'
                  : 'Ask anything about your coursework...')
              }
              disabled={isTyping}
              className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none py-2 px-3 max-h-[140px] md:max-h-[200px] resize-none overflow-y-auto custom-scrollbar leading-relaxed min-w-0"
              rows={1}
            />

            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Send message"
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                canSend
                  ? 'bg-primary text-white hover:bg-primary/90'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] cursor-not-allowed'
              }`}
            >
              {isTyping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
};
