import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, Trash2, Loader2, BrainCircuit, Globe, Lock, Users, Share2, Maximize2, Minimize2, Edit3, FileText, MessageSquare, Sparkles, MoreHorizontal } from 'lucide-react';
import { useState, useEffect } from 'react';
import { turso } from '../../../utils/tursoClient';
import { toast } from 'react-hot-toast';
import { NoteType } from '../types';
import { FlashcardsStudyModal } from '../FlashcardsStudyModal';
import { useTopBarContext } from '../../../contexts/TopBarContext';

import { SourcesPane } from './SourcesPane';
import { EditorPane } from './EditorPane';
import { ChatPane } from './ChatPane';

import { callAI } from '../../../utils/aiClient';

const stripHtml = (html: string) => {
  const tmp = document.createElement('DIV');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

async function generateSummary(title: string, content: string): Promise<string> {
  const prompt = `You are an academic note summarizer. Summarize the following note concisely for a university student. Use bullet points for key facts, bold important terms, and keep it under 150 words.\n\nTitle: ${title}\nContent: ${content || 'No content provided — base summary on the title.'}`;

  try {
    const summaryContent = await callAI(
      [{ role: 'user', content: prompt }],
      {
        groqModel: 'llama-3.1-8b-instant',
        temperature: 0.5,
        max_tokens: 300,
        provider: 'agent-router'
      }
    );
    return summaryContent;
  } catch (error) {
    console.error('AI Summary generation failed', error);
    const words = content.split(' ').slice(0, 40).join(' ');
    return `**Key Points from "${title}":**\n\n- ${title} covers foundational concepts relevant to your course\n- ${words ? `Content begins: "${words}..."` : 'Add content to get a detailed AI summary'}\n- Review the main definitions, formulas, and applications\n- Connect this topic to adjacent subjects for deeper understanding\n\n💡 *AI generation failed. Please try again.*`;
  }
}

async function generateFlashcardsWithGroq(title: string, content: string): Promise<{ question: string; answer: string }[]> {
  const prompt = `Based on the following note, generate up to 10 key flashcards. 
Return EXACTLY a JSON object with a single key "flashcards" which is an array of objects, each containing "question" and "answer" strings. 
Do not include any other text.

Title: ${title}
Content: ${content || 'Basic general knowledge about ' + title}`;

  try {
    const contentStr = await callAI(
      [{ role: 'user', content: prompt }],
      {
        groqModel: 'llama-3.3-70b-versatile',
        temperature: 0.3,
        responseFormat: { type: 'json_object' },
        provider: 'agent-router'
      }
    );

    const parsed = JSON.parse(contentStr);
    if (parsed.flashcards && Array.isArray(parsed.flashcards)) {
      return parsed.flashcards;
    }
  } catch (e) {
    console.error(e);
  }

  return [
    { question: `What is the main topic of "${title}"?`, answer: 'You should review the note content to answer this.' },
    { question: 'Can you list 3 key points?', answer: 'Review the bullet points or main headings.' }
  ];
}

interface NoteWorkspaceModalProps {
  note: NoteType | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleted: (id: string | number) => void;
  onStarToggled: (id: string | number) => void;
  onUpdated: () => void;
  initialEditMode?: boolean;
  initialDeleteConfirm?: boolean;
}

export const NoteWorkspaceModal = ({
  note,
  isOpen,
  onClose,
  onDeleted,
  onStarToggled,
  onUpdated,
  initialEditMode,
  initialDeleteConfirm,
}: NoteWorkspaceModalProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingFlashcards, setIsGeneratingFlashcards] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [dbContent, setDbContent] = useState('');
  const [studioData, setStudioData] = useState<any>({});
  const [activeTab, setActiveTab] = useState<'notes' | 'study_guide' | 'mind_map' | 'slides' | 'report' | 'audio' | 'summary'>('notes');
  const [isGeneratingStudyGuide, setIsGeneratingStudyGuide] = useState(false);
  const [isGeneratingMindMap, setIsGeneratingMindMap] = useState(false);
  const [isGeneratingSlides, setIsGeneratingSlides] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);

  const [visibility, setVisibility] = useState<'private' | 'class' | 'public'>('private');
  const [shareLinkToken, setShareLinkToken] = useState<string | undefined>();
  const [hasFlashcards, setHasFlashcards] = useState(false);
  const [isStudyModalOpen, setIsStudyModalOpen] = useState(false);
  const [isSourcesCollapsed, setIsSourcesCollapsed] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [communityRole, setCommunityRole] = useState<string | null>(null);
  const [canUpdateCommunityNote, setCanUpdateCommunityNote] = useState<boolean>(true);
  const [isSavingToMyNotes, setIsSavingToMyNotes] = useState(false);
  const [activeMobilePanel, setActiveMobilePanel] = useState<'editor' | 'sources' | 'studio' | 'chat'>('editor');
  const [showMobileActions, setShowMobileActions] = useState(false);
  const [dbFileUrl, setDbFileUrl] = useState<string | null>(null);
  const { isAppFullScreen, setIsAppFullScreen } = useTopBarContext();

  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    if (isOpen && isMobile) {
      setIsAppFullScreen(true);
    }
    return () => setIsAppFullScreen(false);
  }, [isOpen, setIsAppFullScreen]);

  useEffect(() => {
    if (note && isOpen) {
      setEditTitle(note.title);
      setAiSummary('');
      setIsEditing(initialEditMode || false);
      setShowDeleteConfirm(initialDeleteConfirm || false);
      setVisibility(note.visibility || 'private');
      setShareLinkToken(note.sharedLinkToken);
      fetchContent(note.id);
      checkFlashcards(note.id);

      turso.auth.getUser().then(({ data: { user } }: any) => {
        if (user) {
          setCurrentUserId(user.id);
          if (note.community_id) {
            turso.from('community_members').select('role').eq('community_id', note.community_id).eq('user_id', user.id).single().then(({ data }: any) => {
              if (data) setCommunityRole(data.role);
            });
          }
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note, isOpen]);

  useEffect(() => {
    if (!note) return;
    if (note.community_id) {
      const isAuthor = note.author_id === currentUserId;
      const isAdmin = communityRole === 'admin' || communityRole === 'owner' || communityRole === 'moderator';
      const editPerm = studioData?.edit_permission || 'author';

      if (editPerm === 'all') {
        setCanUpdateCommunityNote(true);
      } else if (editPerm === 'admins') {
        setCanUpdateCommunityNote(isAuthor || isAdmin);
      } else {
        setCanUpdateCommunityNote(isAuthor || isAdmin);
      }
    } else {
      setCanUpdateCommunityNote(true);
    }
  }, [note, currentUserId, communityRole, studioData]);

  const canDeleteNote = !note?.community_id || note?.author_id === currentUserId || communityRole === 'owner' || communityRole === 'admin' || communityRole === 'moderator';

  const fetchContent = async (noteId: string | number) => {
    const { data } = await turso
      .from('notes')
      .select('content, ai_summary, studio_data, file_url')
      .eq('id', noteId)
      .single();
    if (data) {
      setDbContent(data.content || '');
      setEditContent(data.content || '');
      if (data.file_url) setDbFileUrl(data.file_url);
      if (data.ai_summary) setAiSummary(data.ai_summary);
      if (data.studio_data) {
        try {
          setStudioData(typeof data.studio_data === 'string' ? JSON.parse(data.studio_data) : data.studio_data);
        } catch {
          setStudioData({});
        }
      } else {
        setStudioData({});
      }
    }
  };

  const checkFlashcards = async (noteId: string | number) => {
    const { data, error } = await turso
      .from('flashcards')
      .select('id')
      .eq('note_id', noteId)
      .limit(1);

    setHasFlashcards(!error && Boolean(data && data.length > 0));
  };

  const handleSave = async () => {
    if (!note) return;
    setIsSaving(true);
    const { error } = await turso.from('notes').update({
      title: editTitle,
      content: editContent,
    }).eq('id', note.id);

    if (error) {
      toast.error('Failed to save note');
    } else {
      toast.success('Note saved!');
      setDbContent(editContent);
      setIsEditing(false);
      onUpdated();
    }
    setIsSaving(false);
  };

  const handleSaveToMyNotes = async () => {
    if (!note || !currentUserId) return;
    setIsSavingToMyNotes(true);

    const newNoteData = {
      title: editTitle + ' (Copy)',
      content: editContent,
      author_id: currentUserId,
      community_id: null,
      folder_id: null,
      visibility: 'private',
      ai_summary: aiSummary,
      studio_data: Object.keys(studioData).length > 0 ? JSON.stringify(studioData) : null
    };

    const { error } = await turso.from('notes').insert(newNoteData);

    if (error) {
      toast.error('Failed to save to your notes');
    } else {
      toast.success('Saved a copy to your notes!');
      onUpdated();
    }
    setIsSavingToMyNotes(false);
  };

  const handleDelete = async () => {
    if (!note) return;
    if (!canDeleteNote) {
      toast.error('You do not have permission to delete this resource.');
      setShowDeleteConfirm(false);
      return;
    }
    setIsDeleting(true);
    try {
      const { error } = await turso.from('notes').delete().eq('id', note.id);
      if (error) {
        toast.error(`Failed to delete note: ${error.message || 'Unknown error'}`);
      } else {
        toast.success('Note deleted');
        onDeleted(note.id);
        onClose();
      }
    } catch (err: any) {
      console.error('Delete error:', err);
      toast.error(`Unexpected error: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleGenerateSummary = async () => {
    if (!note) return;
    setIsGenerating(true);
    try {
      const cleanContent = stripHtml(dbContent);
      const summary = await generateSummary(note.title, cleanContent);
      setAiSummary(summary);
      await turso.from('notes').update({ ai_summary: summary, is_ai_summarized: true }).eq('id', note.id);
      setActiveTab('summary');
      toast.success('AI Summary generated!');
      onUpdated();
    } catch {
      toast.error('Failed to generate summary');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!note) return;
    setIsGeneratingFlashcards(true);
    try {
      const { data: { user } } = await turso.auth.getUser();
      if (!user) throw new Error('Not logged in');

      const cleanContent = stripHtml(dbContent);
      const flashcards = await generateFlashcardsWithGroq(note.title, cleanContent);

      if (flashcards.length === 0) {
        toast.error('No flashcards could be generated.');
        setIsGeneratingFlashcards(false);
        return;
      }

      const inserts = flashcards.map(fc => ({
        note_id: note.id,
        user_id: user.id,
        question: fc.question,
        answer: fc.answer,
        status: 'new'
      }));

      const { error } = await turso.from('flashcards').insert(inserts);
      if (error) throw error;

      toast.success(`${flashcards.length} Flashcards generated!`);
      setHasFlashcards(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate flashcards');
    } finally {
      setIsGeneratingFlashcards(false);
    }
  };

  const updateStudioData = async (key: string, value: string) => {
    if (!note) return;
    const newData = { ...studioData, [key]: value };
    setStudioData(newData);
    await turso.from('notes').update({ studio_data: JSON.stringify(newData) }).eq('id', note.id);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(dbContent || note?.title || '').then(() => {
      setCopied(true);
      toast.success('Content copied!');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleVisibilityChange = async (newVis: 'private' | 'class' | 'public') => {
    if (!note) return;

    let token = shareLinkToken;
    if (newVis !== 'private' && !token) {
      token = crypto.randomUUID();
      setShareLinkToken(token);
    }

    setVisibility(newVis);

    const { error } = await turso.from('notes').update({
      visibility: newVis,
      shared_link_token: token,
    }).eq('id', note.id);

    if (error) {
      toast.error('Failed to update visibility');
      setVisibility(note.visibility || 'private');
    } else {
      toast.success(`Visibility set to ${newVis}`);
      onUpdated();
    }
  };

  const handleEditPermissionChange = async (perm: 'author' | 'admins' | 'all') => {
    if (!note) return;
    const newData = { ...studioData, edit_permission: perm };
    setStudioData(newData);
    const { error } = await turso.from('notes').update({ studio_data: JSON.stringify(newData) }).eq('id', note.id);
    if (error) {
      toast.error('Failed to update edit permissions');
    } else {
      toast.success('Edit permissions updated');
      onUpdated();
    }
  };

  if (!isOpen || !note) return null;

  const activeNote = { ...note, fileUrl: dbFileUrl || note.fileUrl };

  return (
    <>
      <AnimatePresence>
        {isOpen && !isStudyModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-sm transition-all duration-200 ${isAppFullScreen ? 'p-0' : 'p-0 sm:p-2 md:p-4'}`}
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, y: 8 }}
              onClick={e => e.stopPropagation()}
              className={`w-full h-full bg-[var(--surface-0)] shadow-2xl flex flex-col overflow-hidden text-[var(--text-primary)] transition-all duration-200 ${isAppFullScreen ? 'max-w-none rounded-none border-0' : 'max-w-[1800px] border-0 sm:border sm:border-[var(--border-strong)] rounded-none sm:rounded-2xl'}`}
            >
              {/* Top Navigation Bar */}
              <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 bg-[var(--surface-1)] border-b border-[var(--border-subtle)] shrink-0">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-primary/12 border border-primary/25 flex items-center justify-center shrink-0 text-primary">
                    <BrainCircuit className="w-3.5 h-3.5" />
                  </div>
                  {isEditing ? (
                    <input
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      className="flex-1 max-w-[200px] sm:max-w-md bg-[var(--surface-2)] border border-primary/40 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none"
                      autoFocus
                    />
                  ) : (
                    <h2 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">{note.title}</h2>
                  )}
                </div>

                {/* Desktop actions */}
                <div className="hidden sm:flex items-center gap-1.5 shrink-0 ml-4">
                  <div className="relative group z-[70]">
                    <button
                      type="button"
                      className="flex items-center gap-1.5 bg-[var(--surface-2)] hover:border-[var(--border-strong)] transition-colors rounded-lg px-2.5 py-1.5 border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]"
                    >
                      {visibility === 'private' && <><Lock className="w-3.5 h-3.5" /> Private</>}
                      {visibility === 'class' && <><Users className="w-3.5 h-3.5 text-primary" /> Class</>}
                      {visibility === 'public' && <><Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Public</>}
                    </button>
                    <div className="absolute top-full right-0 mt-1 w-36 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all flex flex-col p-1">
                      <button type="button" onClick={() => handleVisibilityChange('private')} className="text-left px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] rounded-lg flex items-center gap-2"><Lock className="w-3.5 h-3.5" /> Private</button>
                      <button type="button" onClick={() => handleVisibilityChange('class')} className="text-left px-3 py-2 text-xs text-primary hover:bg-primary/10 rounded-lg flex items-center gap-2"><Users className="w-3.5 h-3.5" /> Class</button>
                      <button type="button" onClick={() => handleVisibilityChange('public')} className="text-left px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg flex items-center gap-2"><Globe className="w-3.5 h-3.5" /> Public</button>
                    </div>
                  </div>

                  {note.community_id && (note.author_id === currentUserId || communityRole === 'admin' || communityRole === 'owner') && (
                    <div className="relative group z-[70]">
                      <button
                        type="button"
                        className="flex items-center gap-1.5 bg-[var(--surface-2)] hover:border-[var(--border-strong)] transition-colors rounded-lg px-2.5 py-1.5 border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> {studioData?.edit_permission === 'all' ? 'All Members' : studioData?.edit_permission === 'admins' ? 'Admins Only' : 'Only Me'}
                      </button>
                      <div className="absolute top-full right-0 mt-1 w-36 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all flex flex-col p-1">
                        <button type="button" onClick={() => handleEditPermissionChange('author')} className="text-left px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] rounded-lg">Only Me</button>
                        <button type="button" onClick={() => handleEditPermissionChange('admins')} className="text-left px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] rounded-lg">Admins Only</button>
                        <button type="button" onClick={() => handleEditPermissionChange('all')} className="text-left px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] rounded-lg">All Members</button>
                      </div>
                    </div>
                  )}

                  {shareLinkToken && visibility !== 'private' && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/notes/share/${shareLinkToken}`);
                        toast.success('Share link copied!');
                      }}
                      className="flex items-center gap-1.5 text-primary bg-primary/10 hover:bg-primary/15 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border border-primary/25"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Get Link
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onStarToggled(note.id)}
                    aria-label="Toggle star"
                    className={`p-1.5 rounded-lg transition-colors ${note.starred ? 'text-amber-500 bg-amber-500/12' : 'text-[var(--text-muted)] hover:text-amber-500 hover:bg-[var(--surface-2)]'}`}
                  >
                    <Star className="w-4 h-4" fill={note.starred ? 'currentColor' : 'none'} />
                  </button>
                  {canDeleteNote && (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      aria-label="Delete note"
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAppFullScreen(!isAppFullScreen)}
                    aria-label="Toggle fullscreen"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                  >
                    {isAppFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close workspace"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Mobile actions */}
                <div className="flex sm:hidden items-center gap-1 shrink-0 ml-2">
                  <button
                    type="button"
                    onClick={() => onStarToggled(note.id)}
                    className={`p-1.5 rounded-lg transition-colors ${note.starred ? 'text-amber-500 bg-amber-500/12' : 'text-[var(--text-muted)]'}`}
                  >
                    <Star className="w-4 h-4" fill={note.starred ? 'currentColor' : 'none'} />
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowMobileActions(!showMobileActions)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    <AnimatePresence>
                      {showMobileActions && (
                        <>
                          <div className="fixed inset-0 z-[80]" onClick={() => setShowMobileActions(false)} />
                          <motion.div
                            initial={{ opacity: 0, scale: 0.94, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.94, y: -4 }}
                            className="absolute top-full right-0 mt-1 w-48 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl z-[90] flex flex-col p-1.5"
                          >
                            <button
                              type="button"
                              onClick={() => { handleVisibilityChange(visibility === 'private' ? 'public' : visibility === 'public' ? 'class' : 'private'); setShowMobileActions(false); }}
                              className="flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] rounded-lg"
                            >
                              {visibility === 'private' ? <Lock className="w-3.5 h-3.5" /> : visibility === 'class' ? <Users className="w-3.5 h-3.5 text-primary" /> : <Globe className="w-3.5 h-3.5 text-emerald-500" />}
                              {visibility === 'private' ? 'Private' : visibility === 'class' ? 'Class' : 'Public'} — Change
                            </button>
                            {shareLinkToken && visibility !== 'private' && (
                              <button
                                type="button"
                                onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/notes/share/${shareLinkToken}`); toast.success('Share link copied!'); setShowMobileActions(false); }}
                                className="flex items-center gap-2.5 px-3 py-2 text-xs text-primary hover:bg-primary/10 rounded-lg"
                              >
                                <Share2 className="w-3.5 h-3.5" /> Copy Share Link
                              </button>
                            )}
                            {canDeleteNote && (
                              <>
                                <div className="h-px bg-[var(--border-subtle)] my-1" />
                                <button
                                  type="button"
                                  onClick={() => { setShowDeleteConfirm(true); setShowMobileActions(false); }}
                                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-lg"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Delete Note
                                </button>
                              </>
                            )}
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                  <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Delete Confirm Bar */}
              <AnimatePresence>
                {showDeleteConfirm && canDeleteNote && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="bg-rose-500/12 border-b border-rose-500/25 px-5 py-2.5 flex items-center justify-between gap-3 shrink-0"
                  >
                    <span className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 font-medium">
                      Delete this note permanently?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="text-xs px-3 py-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600 transition-colors flex items-center gap-1.5 font-semibold"
                      >
                        {isDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />} Delete
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Workspace Body */}
              <div className="flex flex-1 overflow-hidden relative">
                <div className={`${activeMobilePanel === 'sources' ? 'flex absolute inset-0 z-20 md:relative md:inset-auto' : 'hidden md:flex'}`}>
                  <SourcesPane
                    note={activeNote}
                    isCollapsed={isSourcesCollapsed}
                    onToggleCollapse={() => setIsSourcesCollapsed(!isSourcesCollapsed)}
                    isMobileFullScreen={activeMobilePanel === 'sources'}
                  />
                </div>

                <div className={`flex-1 min-w-0 ${activeMobilePanel !== 'editor' ? 'hidden md:flex' : 'flex'}`}>
                  <EditorPane
                    note={activeNote}
                    isEditing={isEditing}
                    setIsEditing={setIsEditing}
                    editContent={editContent}
                    setEditContent={setEditContent}
                    dbContent={dbContent}
                    aiSummary={aiSummary}
                    isSaving={isSaving}
                    handleSave={handleSave}
                    copied={copied}
                    handleCopy={handleCopy}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    studioData={studioData}
                    hasFlashcards={hasFlashcards}
                    canUpdateCommunityNote={canUpdateCommunityNote}
                    isCommunityNote={!!note.community_id}
                    isSavingToMyNotes={isSavingToMyNotes}
                    handleSaveToMyNotes={handleSaveToMyNotes}
                  />
                </div>

                {activeMobilePanel === 'studio' && (
                  <div className="flex md:hidden absolute inset-0 z-20 bg-[var(--surface-1)]">
                    <ChatPane
                      note={activeNote}
                      noteTitle={note.title}
                      noteContent={stripHtml(dbContent)}
                      hasFlashcards={hasFlashcards}
                      setIsStudyModalOpen={setIsStudyModalOpen}
                      handleGenerateFlashcards={handleGenerateFlashcards}
                      isGeneratingFlashcards={isGeneratingFlashcards}
                      handleGenerateSummary={handleGenerateSummary}
                      isGenerating={isGenerating}
                      updateStudioData={updateStudioData}
                      setActiveTab={(tab: any) => { setActiveTab(tab); setActiveMobilePanel('editor'); }}
                      isGeneratingStudyGuide={isGeneratingStudyGuide}
                      setIsGeneratingStudyGuide={setIsGeneratingStudyGuide}
                      isGeneratingMindMap={isGeneratingMindMap}
                      setIsGeneratingMindMap={setIsGeneratingMindMap}
                      isGeneratingSlides={isGeneratingSlides}
                      setIsGeneratingSlides={setIsGeneratingSlides}
                      isGeneratingReport={isGeneratingReport}
                      setIsGeneratingReport={setIsGeneratingReport}
                      isGeneratingAudio={isGeneratingAudio}
                      setIsGeneratingAudio={setIsGeneratingAudio}
                      mobileMode="studio"
                    />
                  </div>
                )}

                {activeMobilePanel === 'chat' && (
                  <div className="flex md:hidden absolute inset-0 z-20 bg-[var(--surface-1)]">
                    <ChatPane
                      note={note}
                      noteTitle={note.title}
                      noteContent={stripHtml(dbContent)}
                      hasFlashcards={hasFlashcards}
                      setIsStudyModalOpen={setIsStudyModalOpen}
                      handleGenerateFlashcards={handleGenerateFlashcards}
                      isGeneratingFlashcards={isGeneratingFlashcards}
                      handleGenerateSummary={handleGenerateSummary}
                      isGenerating={isGenerating}
                      updateStudioData={updateStudioData}
                      setActiveTab={setActiveTab}
                      isGeneratingStudyGuide={isGeneratingStudyGuide}
                      setIsGeneratingStudyGuide={setIsGeneratingStudyGuide}
                      isGeneratingMindMap={isGeneratingMindMap}
                      setIsGeneratingMindMap={setIsGeneratingMindMap}
                      isGeneratingSlides={isGeneratingSlides}
                      setIsGeneratingSlides={setIsGeneratingSlides}
                      isGeneratingReport={isGeneratingReport}
                      setIsGeneratingReport={setIsGeneratingReport}
                      isGeneratingAudio={isGeneratingAudio}
                      setIsGeneratingAudio={setIsGeneratingAudio}
                      mobileMode="chat"
                    />
                  </div>
                )}

                <div className="hidden lg:flex">
                  <ChatPane
                    note={note}
                    noteTitle={note.title}
                    noteContent={stripHtml(dbContent)}
                    hasFlashcards={hasFlashcards}
                    setIsStudyModalOpen={setIsStudyModalOpen}
                    handleGenerateFlashcards={handleGenerateFlashcards}
                    isGeneratingFlashcards={isGeneratingFlashcards}
                    handleGenerateSummary={handleGenerateSummary}
                    isGenerating={isGenerating}
                    updateStudioData={updateStudioData}
                    setActiveTab={setActiveTab}
                    isGeneratingStudyGuide={isGeneratingStudyGuide}
                    setIsGeneratingStudyGuide={setIsGeneratingStudyGuide}
                    isGeneratingMindMap={isGeneratingMindMap}
                    setIsGeneratingMindMap={setIsGeneratingMindMap}
                    isGeneratingSlides={isGeneratingSlides}
                    setIsGeneratingSlides={setIsGeneratingSlides}
                    isGeneratingReport={isGeneratingReport}
                    setIsGeneratingReport={setIsGeneratingReport}
                    isGeneratingAudio={isGeneratingAudio}
                    setIsGeneratingAudio={setIsGeneratingAudio}
                  />
                </div>
              </div>

              {/* Mobile Bottom Nav */}
              <div className="flex md:hidden items-center justify-around bg-[var(--surface-1)] border-t border-[var(--border-subtle)] px-2 py-1.5 shrink-0">
                {[
                  { id: 'editor' as const, icon: FileText, label: 'Notes' },
                  { id: 'sources' as const, icon: Globe, label: 'Sources' },
                  { id: 'studio' as const, icon: Sparkles, label: 'Studio' },
                  { id: 'chat' as const, icon: MessageSquare, label: 'AI Chat' },
                ].map(tab => {
                  const isActive = activeMobilePanel === tab.id;
                  return (
                    <button
                      type="button"
                      key={tab.id}
                      onClick={() => setActiveMobilePanel(tab.id)}
                      className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors ${
                        isActive
                          ? 'text-primary bg-primary/10'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      <span className="text-[10px] font-semibold">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <FlashcardsStudyModal
        isOpen={isStudyModalOpen}
        onClose={() => setIsStudyModalOpen(false)}
        noteId={note.id}
      />
    </>
  );
};
