import { motion } from 'framer-motion';
import {
  Edit3,
  Loader2,
  Save,
  Check,
  Copy,
  FileText,
  Sparkles,
  Play,
  Square,
  BrainCircuit,
  GraduationCap,
  Presentation,
  BarChart3,
  Headphones,
  Zap,
} from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import mermaid from 'mermaid';
import { NoteType } from '../../types';
import { MermaidViewer } from './MermaidViewer';
import { SlideCarousel } from './SlideCarousel';
import { FlashcardsTab } from './FlashcardsTab';
import { EmptyState } from '../../../../components/base/EmptyState';
import { StatusPill } from '../../../../components/libraries/transitions/StatusPill';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

interface EditorPaneProps {
  note: NoteType;
  isEditing: boolean;
  setIsEditing: (v: boolean) => void;
  editContent: string;
  setEditContent: (v: string) => void;
  dbContent: string;
  aiSummary: string;
  isSaving: boolean;
  handleSave: () => void;
  copied: boolean;
  handleCopy: () => void;
  activeTab: 'notes' | 'study_guide' | 'mind_map' | 'slides' | 'report' | 'audio' | 'summary' | 'flashcards';
  setActiveTab: (t: any) => void;
  studioData: any;
  hasFlashcards?: boolean;
  canUpdateCommunityNote?: boolean;
  isCommunityNote?: boolean;
  isSavingToMyNotes?: boolean;
  handleSaveToMyNotes?: () => void;
}

export const EditorPane = ({
  note,
  isEditing,
  setIsEditing,
  editContent,
  setEditContent,
  dbContent,
  aiSummary,
  isSaving,
  handleSave,
  copied,
  handleCopy,
  activeTab,
  setActiveTab,
  studioData,
  hasFlashcards,
  canUpdateCommunityNote = true,
  isCommunityNote = false,
  isSavingToMyNotes = false,
  handleSaveToMyNotes
}: EditorPaneProps) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const [pdfHeight, setPdfHeight] = useState(60);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const [isDraggingState, setIsDraggingState] = useState(false);

  const onDrag = useCallback((e: MouseEvent) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const newHeight = ((e.clientY - rect.top) / rect.height) * 100;
    if (newHeight > 10 && newHeight < 90) {
      setPdfHeight(newHeight);
    }
  }, []);

  const stopDrag = useCallback(() => {
    isDragging.current = false;
    setIsDraggingState(false);
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', stopDrag);
  }, [onDrag]);

  const startDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    setIsDraggingState(true);
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', stopDrag);
  }, [onDrag, stopDrag]);

  useEffect(() => {
    mermaid.initialize({ startOnLoad: false, theme: 'dark', suppressErrorRendering: true });
  }, []);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const toggleAudio = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else if (studioData?.audio) {
      const utterance = new SpeechSynthesisUtterance(studioData.audio);
      utterance.onend = () => setIsPlaying(false);
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
    }
  };

  const tabs = [
    { id: 'notes', label: 'Notes', icon: FileText, ready: !!dbContent },
    { id: 'summary', label: 'Summary', icon: Sparkles, ready: !!aiSummary },
    { id: 'study_guide', label: 'Study Guide', icon: GraduationCap, ready: !!studioData?.study_guide },
    { id: 'flashcards', label: 'Flashcards', icon: Zap, ready: !!hasFlashcards },
    { id: 'mind_map', label: 'Mind Map', icon: BrainCircuit, ready: !!studioData?.mind_map },
    { id: 'slides', label: 'Slides', icon: Presentation, ready: !!studioData?.slides },
    { id: 'report', label: 'Report', icon: BarChart3, ready: !!studioData?.report },
    { id: 'audio', label: 'Audio', icon: Headphones, ready: !!studioData?.audio },
  ];

  const [isUrlAccessible, setIsUrlAccessible] = useState(true);

  useEffect(() => {
    if (note.fileUrl) {
      if (note.fileUrl.startsWith('blob:')) {
        fetch(note.fileUrl)
          .then((res) => setIsUrlAccessible(res.ok))
          .catch(() => setIsUrlAccessible(false));
      } else {
        setIsUrlAccessible(true);
      }
    } else {
      setIsUrlAccessible(false);
    }
  }, [note.fileUrl]);

  const isViewableUrl = note.fileUrl && (note.fileUrl.startsWith('http') || note.fileUrl.startsWith('blob:') || note.fileUrl.startsWith('data:'));

  const renderers = {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    code({ node, inline, className, children, ...props }: any) {
      const match = /language-(\w+)/.exec(className || '');
      if (!inline && match && match[1] === 'mermaid') {
        return <MermaidViewer code={String(children).replace(/\n$/, '')} />;
      }
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
  };

  return (
    <div ref={containerRef} className="flex-1 flex flex-col min-w-0 bg-[var(--surface-0)] relative">
      {isViewableUrl && (
        <>
          <div className="border-b border-[var(--border-subtle)] relative group shrink-0" style={{ height: `${pdfHeight}%` }}>
            {isUrlAccessible ? (
              <>
                <iframe
                  src={`${note.fileUrl}#toolbar=0`}
                  className={`w-full h-full bg-white ${isDraggingState ? 'pointer-events-none' : ''}`}
                  title="PDF Viewer"
                />
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a
                    href={note.fileUrl || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-lg text-xs font-semibold text-[var(--text-primary)] shadow-md hover:bg-[var(--surface-2)] transition-colors"
                  >
                    Open Original
                  </a>
                </div>
              </>
            ) : (
              <div className="w-full h-full bg-[var(--surface-1)] flex items-center justify-center p-6">
                <EmptyState
                  icon={<FileText className="w-5 h-5" />}
                  title="Source document unavailable"
                  description="This temporary file is no longer in browser memory, but your extracted notes and study tools remain fully active below."
                />
              </div>
            )}
          </div>
          <div
            onMouseDown={startDrag}
            className="h-1.5 bg-[var(--surface-2)] hover:bg-primary/40 cursor-ns-resize shrink-0 transition-colors z-10 flex items-center justify-center group"
          >
            <div className="w-10 h-0.5 bg-[var(--border-strong)] group-hover:bg-primary rounded-full transition-colors" />
          </div>
        </>
      )}

      <div className={`flex-1 flex flex-col min-h-0 ${!isViewableUrl ? 'h-full' : ''}`}>
        {/* Tabs + Actions Bar */}
        <div className="flex items-center justify-between px-3 sm:px-5 py-1 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] shrink-0">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none flex-1 min-w-0 py-1.5">
            {tabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap border ${
                    isActive
                      ? 'bg-primary/12 border-primary/30 text-primary font-semibold'
                      : 'bg-transparent border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)]/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.ready && tab.id !== 'notes' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                      title="Ready to view"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-3">
            {activeTab === 'notes' && !isEditing ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Edit Mode</span><span className="sm:hidden">Edit</span>
              </button>
            ) : activeTab === 'notes' && isEditing ? (
              isCommunityNote ? (
                <>
                  <button
                    type="button"
                    onClick={handleSaveToMyNotes}
                    disabled={isSavingToMyNotes || isSaving}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-primary/12 text-primary border border-primary/25 hover:bg-primary/20 text-xs font-semibold transition-colors"
                  >
                    {isSavingToMyNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">Save Copy</span>
                  </button>
                  {canUpdateCommunityNote && (
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving || isSavingToMyNotes}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/25 text-xs font-semibold transition-colors"
                    >
                      {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">Update</span>
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/25 text-xs font-semibold transition-colors"
                >
                  {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
                </button>
              )
            ) : null}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy content"
              className="p-1.5 rounded-lg bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 lg:p-8 space-y-5">
          {activeTab === 'notes' && (
            isEditing ? (
              <div className="bg-[var(--surface-1)] rounded-xl overflow-hidden border border-[var(--border-subtle)] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-[var(--border-subtle)] [&_.ql-toolbar]:bg-[var(--surface-2)] [&_.ql-container]:border-none [&_.ql-editor]:min-h-[320px] [&_.ql-editor]:text-[var(--text-primary)] [&_.ql-editor]:text-sm [&_.ql-editor]:leading-relaxed [&_.ql-editor.ql-blank::before]:text-[var(--text-muted)] [&_.ql-picker]:text-[var(--text-secondary)] [&_.ql-stroke]:stroke-[var(--text-secondary)] [&_.ql-fill]:fill-[var(--text-secondary)] [&_.ql-picker-options]:bg-[var(--surface-1)] [&_.ql-picker-options]:border-[var(--border-strong)]">
                <ReactQuill
                  theme="snow"
                  value={editContent}
                  onChange={setEditContent}
                  modules={{
                    toolbar: [
                      [{ font: [] }],
                      [{ header: [1, 2, 3, false] }],
                      ['bold', 'italic', 'underline', 'strike'],
                      [{ color: [] }, { background: [] }],
                      [{ list: 'ordered' }, { list: 'bullet' }, { list: 'check' }],
                      ['clean']
                    ]
                  }}
                  placeholder="Start taking notes..."
                />
              </div>
            ) : (
              <div className="prose dark:prose-invert max-w-none">
                {dbContent ? (
                  <div
                    className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4 [&_.ql-font-serif]:font-serif [&_.ql-font-monospace]:font-mono"
                    dangerouslySetInnerHTML={{ __html: dbContent }}
                  />
                ) : (
                  <EmptyState
                    icon={<FileText className="w-5 h-5" />}
                    title="No notes written yet"
                    description="Switch to Edit Mode to start writing or formatting this note."
                  />
                )}
              </div>
            )
          )}

          {activeTab === 'summary' && (
            aiSummary ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[var(--surface-1)] border border-primary/25 rounded-2xl p-6"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">AI Summary</h4>
                </div>
                <div className="text-sm text-[var(--text-secondary)] leading-relaxed prose dark:prose-invert max-w-none">
                  <ReactMarkdown>{aiSummary}</ReactMarkdown>
                </div>
              </motion.div>
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Summary not generated yet"
                description="Use the Studio panel to generate a concise AI summary for this note."
              />
            )
          )}

          {activeTab === 'study_guide' && (
            studioData?.study_guide ? (
              <div className="prose dark:prose-invert max-w-none text-sm text-[var(--text-secondary)]">
                <ReactMarkdown components={renderers}>{studioData.study_guide}</ReactMarkdown>
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Study guide not generated yet"
                description="Click Study Guide in the Studio panel to build one from your note."
              />
            )
          )}

          {activeTab === 'flashcards' && (
            hasFlashcards ? (
              <FlashcardsTab noteId={note.id} />
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Flashcards not generated yet"
                description="Click Create Flashcards in the Studio panel to build a study deck."
              />
            )
          )}

          {activeTab === 'slides' && (
            studioData?.slides ? (
              <SlideCarousel slidesText={studioData.slides} renderers={renderers} />
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Slides not generated yet"
                description="Generate a structured slide deck from the Studio panel."
              />
            )
          )}

          {activeTab === 'report' && (
            studioData?.report ? (
              <div className="prose dark:prose-invert max-w-none text-sm text-[var(--text-secondary)]">
                <ReactMarkdown components={renderers}>{studioData.report}</ReactMarkdown>
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Report not generated yet"
                description="Use the Studio panel to create a structured analysis report."
              />
            )
          )}

          {activeTab === 'mind_map' && (
            studioData?.mind_map ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <BrainCircuit className="w-4 h-4 text-primary" />
                      Concept Mind Map — {note.title}
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Interactive vector hierarchy with pan, zoom, SVG export, and fullscreen presentation mode.
                    </p>
                  </div>
                  <StatusPill label="AI Generated" variant="success" dot />
                </div>
                <MermaidViewer code={studioData.mind_map} title={`${note.title} — Mind Map`} large />
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Mind map not generated yet"
                description="Use the Studio panel to visualize concepts as an interactive diagram."
              />
            )
          )}

          {activeTab === 'audio' && (
            studioData?.audio ? (
              <div className="space-y-5 max-w-3xl mx-auto">
                <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl p-6 flex flex-col items-center justify-center space-y-3">
                  <button
                    type="button"
                    onClick={toggleAudio}
                    aria-label={isPlaying ? 'Stop audio' : 'Play audio'}
                    className="w-14 h-14 rounded-full bg-primary hover:bg-primary/90 transition-colors flex items-center justify-center text-white shadow-md"
                  >
                    {isPlaying ? <Square className="w-5 h-5" fill="currentColor" /> : <Play className="w-6 h-6 ml-0.5" fill="currentColor" />}
                  </button>
                  <div className="text-center">
                    <h4 className="font-semibold text-sm text-[var(--text-primary)]">Audio Overview</h4>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {isPlaying ? 'Playing via browser speech synthesis...' : 'Click to listen via browser TTS'}
                    </p>
                  </div>
                </div>
                <div className="prose dark:prose-invert max-w-none text-sm text-[var(--text-secondary)] bg-[var(--surface-1)] p-6 rounded-2xl border border-[var(--border-subtle)]">
                  <h4 className="text-[var(--text-primary)] mb-3">Dialogue Script</h4>
                  <div className="whitespace-pre-wrap">{studioData.audio}</div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="Audio overview not generated yet"
                description="Click Audio Overview in the Studio panel to create a spoken summary."
              />
            )
          )}
        </div>
      </div>
    </div>
  );
};
