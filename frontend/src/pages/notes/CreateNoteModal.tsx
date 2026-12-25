import { motion } from 'framer-motion';
import { Send, FolderOpen, Sparkles, Loader2, UploadCloud, CheckCircle2, PenLine } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { turso } from '../../utils/tursoClient';
import { toast } from 'react-hot-toast';
import { extractFileContent as extractFile, getTitleFromFilename, ACCEPTED_FILE_TYPES } from './fileExtractor';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';

const NOTE_COLORS = [
  { label: 'Blue', value: 'text-blue-400', bg: 'bg-blue-500' },
  { label: 'Emerald', value: 'text-emerald-400', bg: 'bg-emerald-500' },
  { label: 'Purple', value: 'text-purple-400', bg: 'bg-purple-500' },
  { label: 'Amber', value: 'text-amber-400', bg: 'bg-amber-500' },
  { label: 'Rose', value: 'text-rose-400', bg: 'bg-rose-500' },
  { label: 'Cyan', value: 'text-cyan-400', bg: 'bg-cyan-500' },
];

interface CreateNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (newNoteId?: string | number) => void;
  initialContent?: string;
  initialTitle?: string;
  currentFolderId: string | null;
  communityId?: string;
}

export const CreateNoteModal = ({
  isOpen,
  onClose,
  onCreated,
  initialContent = '',
  initialTitle = '',
  currentFolderId,
  communityId,
}: CreateNoteModalProps) => {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [selectedFolder, setSelectedFolder] = useState(currentFolderId || '');
  const [folders, setFolders] = useState<{ id: string; name: string }[]>([]);
  const [color, setColor] = useState('text-blue-400');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [creationMode, setCreationMode] = useState<'upload' | 'manual'>('upload');

  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setContent(initialContent);
      setUploadedFile(null);
      setIsExtracting(false);
      setSelectedFolder(currentFolderId || '');
      setCreationMode(initialContent ? 'manual' : 'upload');
      fetchFolders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialTitle, initialContent, currentFolderId]);

  const fetchFolders = async () => {
    const { data: { user } } = await turso.auth.getUser();
    if (!user) return;
    let query = turso.from('folders').select('id, name').eq('user_id', user.id);
    if (communityId) query = query.eq('community_id', communityId);
    else query = query.is('community_id', null);
    const { data } = await query;
    if (data) setFolders(data);
  };

  const [fileBlobUrl, setFileBlobUrl] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setUploadedFile(file);
    setIsExtracting(true);
    setTitle(getTitleFromFilename(file.name));

    try {
      const result = await extractFile(file);
      setContent(result.content);
      setFileBlobUrl(result.blobUrl);

      const label = result.fileType === 'pdf' && result.pageCount
        ? `Extracted ${result.pageCount} PDF pages!`
        : result.fileType === 'image'
          ? 'Image loaded!'
          : 'File content loaded!';
      toast.success(label);
    } catch (err) {
      console.error('File extraction error:', err);
      setContent(`[Error extracting ${file.name}]`);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error('Please enter a note title');
      return;
    }
    setIsSubmitting(true);

    try {
      const { data: { user } } = await turso.auth.getUser();
      if (!user) { toast.error('Please sign in first'); return; }

      const folderId: string | null = selectedFolder || currentFolderId;

      let base64FileUrl = fileBlobUrl;
      if (uploadedFile) {
        const fileToBase64 = (file: File): Promise<string> => {
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = error => reject(error);
          });
        };
        try {
          base64FileUrl = await fileToBase64(uploadedFile);
        } catch (e) {
          console.error('Failed to convert file to base64', e);
        }
      }

      const { error, data } = await turso.from('notes').insert([{
        author_id: user.id,
        title: title.trim(),
        content: content.trim(),
        folder_id: folderId,
        community_id: communityId || null,
        file_url: base64FileUrl || (uploadedFile ? uploadedFile.name : null),
        is_starred: false,
        is_ai_summarized: false,
      }]);

      if (error) throw error;

      toast.success('Note created!');
      setTitle('');
      setContent('');
      setSelectedFolder(currentFolderId || '');
      setUploadedFile(null);
      const newId = data?.id || (Array.isArray(data) && data[0]?.id);
      onCreated(newId);
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create note');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title="Smart Note Upload"
      subtitle="Upload a document for automatic extraction or start writing fresh"
      size="lg"
    >
      <div className="space-y-5">
        <div className="flex justify-center">
          <SlidingTabs
            activeTab={creationMode}
            onChange={setCreationMode}
            tabs={[
              { id: 'upload', label: 'Upload Document', icon: <UploadCloud className="w-3.5 h-3.5" /> },
              { id: 'manual', label: 'Write Manually', icon: <PenLine className="w-3.5 h-3.5" /> },
            ]}
          />
        </div>

        {creationMode === 'upload' && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isExtracting && fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-2xl p-7 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-primary bg-primary/10'
                : 'border-[var(--border-strong)] bg-[var(--surface-2)]/60 hover:bg-[var(--surface-2)]'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept={ACCEPTED_FILE_TYPES}
              onChange={(e) => e.target.files && handleFile(e.target.files[0])}
            />

            {isExtracting ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-9 h-9 text-primary animate-spin" />
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-0.5">
                    Extracting Document Content...
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">Parsing text, pages, and structure</p>
                </div>
                <div className="w-48 h-1.5 bg-[var(--surface-1)] rounded-full overflow-hidden mt-1">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 2.2, ease: 'easeInOut' }}
                    className="h-full bg-primary rounded-full"
                  />
                </div>
              </div>
            ) : uploadedFile ? (
              <div className="flex flex-col items-center gap-2.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{uploadedFile.name}</h3>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">Successfully processed. Content ready below.</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2.5">
                <div className="w-11 h-11 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">Drag & Drop Any Document</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Supports PDF, Word, Code, Text, and Images.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={`grid gap-5 ${creationMode === 'upload' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold mb-1.5 block">
                Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Quantum Mechanics Chapter 5"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50 transition-colors"
              />
            </div>

            <div>
              <label className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold mb-1.5 flex items-center gap-1">
                <FolderOpen className="w-3.5 h-3.5" /> Save to Folder
              </label>
              <select
                value={selectedFolder}
                onChange={e => setSelectedFolder(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50 transition-colors"
              >
                <option value="">Home (Root)</option>
                {folders.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold mb-2 block">
                Color Tag
              </label>
              <div className="flex gap-2">
                {NOTE_COLORS.map(c => (
                  <button
                    type="button"
                    key={c.value}
                    aria-label={c.label}
                    onClick={() => setColor(c.value)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${c.bg} ${
                      color === c.value ? 'border-[var(--text-primary)] scale-110' : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {creationMode === 'upload' ? (
            <div className="flex flex-col h-full">
              <label className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold mb-1.5 block">
                Extracted Content
              </label>
              <textarea
                placeholder="Content will appear here after parsing..."
                value={content}
                onChange={e => setContent(e.target.value)}
                className="w-full flex-1 min-h-[200px] bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] resize-none outline-none focus:border-primary/50 transition-colors"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[160px] bg-[var(--surface-2)]/60 border border-dashed border-[var(--border-strong)] rounded-xl p-6 text-center">
              <div className="w-10 h-10 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary mb-2.5">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Ready for Deep Work</h3>
              <p className="text-xs text-[var(--text-muted)] max-w-sm">
                Create an empty note and enter the rich text workspace immediately.
              </p>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {content.length > 0 ? `${content.length} characters` : 'No content yet'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || !title.trim() || isExtracting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              {isSubmitting ? 'Saving...' : creationMode === 'manual' ? 'Create & Open Workspace' : 'Save Document'}
            </button>
          </div>
        </div>
      </div>
    </SpringModal>
  );
};
