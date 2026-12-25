import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  Video,
  Pin,
  MessageCircle,
  Paperclip,
  Image as ImageIcon,
  Smile,
  Send,
  CheckCheck,
  Sparkles,
  Reply,
  X,
  ThumbsUp,
  Heart,
  ArrowLeft,
  Download,
  FileText,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { EmptyState } from '../../components/base/EmptyState';

interface ChatAreaProps {
  activeConv: any;
  messages: any[];
  onSendMessage: (content: string, metadata?: any) => Promise<void>;
  onSummarize: () => void;
  isSummarizing: boolean;
  smartReplies?: string[];
  onReact?: (messageId: string, emoji: string) => void;
  onBack?: () => void;
  summary?: string;
  onDismissSummary?: () => void;
}

export const ChatArea = ({
  activeConv,
  messages,
  onSendMessage,
  onSummarize,
  isSummarizing,
  smartReplies = [],
  onReact,
  onBack,
  summary,
  onDismissSummary,
}: ChatAreaProps) => {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [replyToMsg, setReplyToMsg] = useState<any>(null);
  const [attachments, setAttachments] = useState<{ type: string; name: string; url: string }[]>([]);
  const [activeViewAttachment, setActiveViewAttachment] = useState<{ type: string; name: string; url: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, smartReplies, replyToMsg, attachments]);

  const removeAttachment = (idx: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const handleAttachmentClick = (att: any) => {
    setActiveViewAttachment(att);
  };

  const handleDownloadAttachment = (att: { name: string; url: string }) => {
    const link = document.createElement('a');
    link.href = att.url;
    link.download = att.name || 'file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSend = async (overrideContent?: string) => {
    const content = overrideContent || inputValue;
    if ((!content.trim() && attachments.length === 0) || isSending) return;

    setIsSending(true);
    setInputValue('');

    const metadata: any = {};
    if (replyToMsg) {
      metadata.replyTo = { id: replyToMsg.id, sender: replyToMsg.sender, content: replyToMsg.content };
      setReplyToMsg(null);
    }
    if (attachments.length > 0) {
      metadata.attachments = attachments;
      setAttachments([]);
    }

    try {
      await onSendMessage(content, metadata);
    } catch (e) {
      console.error(e);
      if (!overrideContent) setInputValue(content);
    } finally {
      setIsSending(false);
      scrollToBottom();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

      const reader = new FileReader();
      reader.onload = (event) => {
        const url = event.target?.result as string;
        setAttachments(prev => [...prev, {
          type: isImage ? 'image' : isPdf ? 'pdf' : 'file',
          name: file.name,
          url: url
        }]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerFileSelect = (acceptType: string) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = acceptType;
      fileInputRef.current.click();
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full bg-[var(--surface-0)] relative">
      {activeConv ? (
        <>
          {/* Chat Header */}
          <div className="h-14 md:h-16 px-3 md:px-6 flex items-center justify-between border-b border-[var(--border-subtle)] shrink-0 bg-[var(--surface-1)] z-10">
            <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="md:hidden w-8 h-8 rounded-xl hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors shrink-0"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${activeConv.color || 'from-emerald-500 to-teal-500'} flex items-center justify-center text-white text-xs font-semibold shrink-0`}>
                {activeConv.avatar || 'DM'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{activeConv.name}</p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {activeConv.isGroup ? 'Group chat' : 'Direct message'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onSummarize}
                  disabled={isSummarizing}
                  className="px-3 h-8 mr-1 rounded-xl bg-primary/10 hover:bg-primary/15 border border-primary/25 flex items-center justify-center text-primary font-medium text-xs transition-colors disabled:opacity-50"
                  title="Summarize this thread with AI"
                >
                  <Sparkles className={`w-3.5 h-3.5 sm:mr-1.5 ${isSummarizing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{isSummarizing ? 'Summarizing...' : 'AI Summary'}</span>
                </button>
              )}
              <button type="button" aria-label="Voice call" className="w-8 h-8 rounded-xl hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <Phone className="w-4 h-4" />
              </button>
              <button type="button" aria-label="Video call" className="w-8 h-8 rounded-xl hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <Video className="w-4 h-4" />
              </button>
              <button type="button" aria-label="Pinned messages" className="w-8 h-8 rounded-xl hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <Pin className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Inline AI Summary Strip (when available) */}
          <AnimatePresence>
            {summary && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border-b border-[var(--border-subtle)] bg-[var(--surface-2)]/70 px-4 md:px-6 py-2.5 flex items-center justify-between gap-3 overflow-hidden"
              >
                <div className="flex items-center gap-2 min-w-0 text-xs text-[var(--text-secondary)]">
                  <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate font-medium">AI summary ready for this conversation.</span>
                </div>
                {onDismissSummary && (
                  <button
                    type="button"
                    onClick={onDismissSummary}
                    className="p-1 rounded-lg hover:bg-[var(--surface-1)] text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
                    aria-label="Dismiss summary strip"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto px-3 md:px-6 py-4 md:py-6 space-y-4 custom-scrollbar">
            {messages.map((msg, i) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, delay: i * 0.02 > 0.2 ? 0 : i * 0.02 }}
                className={`flex group ${msg.isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[82%] md:max-w-[66%] flex flex-col relative ${msg.isOwn ? 'items-end' : 'items-start'}`}>
                  {!msg.isOwn && (
                    <span className="text-[11px] font-medium text-[var(--text-muted)] mb-1 ml-1">
                      {msg.sender}
                    </span>
                  )}

                  <div className={`flex items-center gap-2 ${msg.isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Message Bubble */}
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed relative border ${
                        msg.isOwn
                          ? 'bg-primary text-white border-primary/40 rounded-br-md shadow-sm'
                          : 'bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-primary)] rounded-bl-md'
                      }`}
                    >
                      {/* Replied To Block */}
                      {msg.metadata?.replyTo && (
                        <div
                          className={`mb-2 p-2 rounded-lg text-[11px] border-l-2 ${
                            msg.isOwn
                              ? 'bg-white/15 border-white/60 text-white/90'
                              : 'bg-[var(--surface-2)] border-primary/60 text-[var(--text-secondary)]'
                          }`}
                        >
                          <span className="font-semibold block">{msg.metadata.replyTo.sender}</span>
                          <p className="truncate opacity-85">{msg.metadata.replyTo.content}</p>
                        </div>
                      )}

                      {/* Attachment Rendering */}
                      {msg.metadata?.attachment && (
                        <div
                          onClick={() => handleAttachmentClick({ type: msg.metadata.attachment.type, name: 'Attachment', url: msg.metadata.attachment.url })}
                          className="mb-2 rounded-lg overflow-hidden border border-[var(--border-subtle)] cursor-pointer hover:opacity-90 transition-opacity"
                        >
                          {msg.metadata.attachment.type === 'image' ? (
                            <img src={msg.metadata.attachment.url} alt="attachment" className="max-w-full h-auto object-cover max-h-48" />
                          ) : (
                            <div className="p-2.5 bg-black/15 flex items-center justify-between text-xs gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Paperclip className="w-4 h-4 shrink-0" />
                                <span className="truncate max-w-[160px]">{msg.metadata.attachment.url}</span>
                              </div>
                              <Download className="w-4 h-4 shrink-0" />
                            </div>
                          )}
                        </div>
                      )}

                      {msg.metadata?.attachments && msg.metadata.attachments.length > 0 && (
                        <div className="space-y-2 mb-2">
                          {msg.metadata.attachments.map((att: any, idx: number) => (
                            <div
                              key={idx}
                              onClick={() => handleAttachmentClick(att)}
                              className="rounded-lg overflow-hidden border border-[var(--border-subtle)] cursor-pointer hover:opacity-90 transition-opacity"
                            >
                              {att.type === 'image' ? (
                                <img src={att.url} alt="attachment" className="max-w-full h-auto object-cover max-h-48" />
                              ) : (
                                <div className="p-2.5 bg-black/15 flex items-center justify-between text-xs gap-2">
                                  <div className="flex items-center gap-2 truncate">
                                    <Paperclip className="w-4 h-4 shrink-0" />
                                    <span className="truncate max-w-[160px]">{att.name || 'Attachment'}</span>
                                  </div>
                                  <Download className="w-4 h-4 shrink-0" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.content}
                    </div>

                    {/* Hover Actions — solid surface, zero backdrop-blur */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl p-1 shadow-sm shrink-0">
                      <button
                        type="button"
                        onClick={() => setReplyToMsg(msg)}
                        className="p-1.5 hover:bg-[var(--surface-2)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        title="Reply"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                      {onReact && (
                        <>
                          <button
                            type="button"
                            onClick={() => onReact(msg.id, '👍')}
                            className="p-1.5 hover:bg-[var(--surface-2)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            title="React 👍"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onReact(msg.id, '❤️')}
                            className="p-1.5 hover:bg-[var(--surface-2)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            title="React ❤️"
                          >
                            <Heart className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Meta Row: Time & Reactions */}
                  <div className={`flex items-center gap-1.5 mt-1 ${msg.isOwn ? 'justify-end' : 'justify-start'}`}>
                    <span className="text-[10px] text-[var(--text-muted)] tabular-nums">{msg.time}</span>
                    {msg.isOwn && (
                      <CheckCheck className={`w-3.5 h-3.5 ${msg.read ? 'text-primary' : 'text-[var(--text-muted)]'}`} />
                    )}

                    {msg.metadata?.reactions && msg.metadata.reactions.length > 0 && (
                      <div className="flex items-center gap-1 ml-1.5">
                        {msg.metadata.reactions.map((emoji: string, idx: number) => (
                          <span
                            key={idx}
                            className="bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[10px] px-1.5 py-0.5 rounded-full"
                          >
                            {emoji}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* AI Smart Replies Container */}
          <AnimatePresence>
            {smartReplies.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="px-4 md:px-6 pb-2.5 flex items-center gap-2 overflow-x-auto scrollbar-none"
              >
                <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                {smartReplies.map((reply, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => handleSend(reply)}
                    className="px-3 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-1)] hover:border-primary/40 hover:bg-primary/10 text-[var(--text-secondary)] hover:text-primary text-xs font-medium whitespace-nowrap transition-colors"
                  >
                    {reply}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Input Area */}
          <div className="px-3 md:px-6 py-3 md:py-4 border-t border-[var(--border-subtle)] bg-[var(--surface-1)] relative z-20">
            {/* Attachment Preview */}
            <AnimatePresence>
              {attachments.length > 0 && (
                <div className="absolute bottom-[calc(100%+10px)] left-4 md:left-6 flex flex-wrap gap-2 max-w-[calc(100%-32px)] max-h-40 overflow-y-auto p-2 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl shadow-lg z-50">
                  {attachments.map((att, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, scale: 0.92, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: 6 }}
                      className="relative p-2 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-lg flex items-center gap-2.5 pr-7"
                    >
                      {att.type === 'image' ? (
                        <img src={att.url} alt="preview" className="w-10 h-10 object-cover rounded-md" />
                      ) : (
                        <div className="w-10 h-10 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-md flex items-center justify-center text-primary">
                          <Paperclip className="w-4 h-4" />
                        </div>
                      )}
                      <span className="text-[11px] text-[var(--text-secondary)] max-w-[110px] truncate">{att.name}</span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(idx)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 hover:bg-rose-600 rounded-full flex items-center justify-center text-white transition-colors"
                        aria-label="Remove attachment"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>

            {/* Reply Preview */}
            <AnimatePresence>
              {replyToMsg && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-3 pl-3 border-l-2 border-primary relative bg-[var(--surface-2)] p-2.5 rounded-r-xl"
                >
                  <span className="text-[11px] text-primary font-semibold block mb-0.5">
                    Replying to {replyToMsg.sender}
                  </span>
                  <p className="text-xs text-[var(--text-secondary)] truncate pr-6">{replyToMsg.content}</p>
                  <button
                    type="button"
                    onClick={() => setReplyToMsg(null)}
                    className="absolute top-2.5 right-2.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Cancel reply"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-2.5">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                multiple
                onChange={handleFileChange}
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => triggerFileSelect('.pdf,.doc,.docx,.txt')}
                  className="w-9 h-9 rounded-xl hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  title="Attach file"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerFileSelect('image/*')}
                  className="w-9 h-9 rounded-xl hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  title="Attach image"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center focus-within:border-primary/40 transition-colors">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none py-2.5"
                />
                <button
                  type="button"
                  aria-label="Emoji"
                  className="w-7 h-7 rounded-lg hover:bg-[var(--surface-1)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors ml-2"
                >
                  <Smile className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={(!inputValue.trim() && attachments.length === 0) || isSending}
                className="w-10 h-10 shrink-0 rounded-xl bg-primary hover:bg-primary/90 flex items-center justify-center text-white transition-colors disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            icon={<MessageCircle className="w-6 h-6" />}
            title="Select a conversation"
            description="Choose a thread from the sidebar or start a new message to collaborate with peers."
          />
        </div>
      )}

      {/* File Viewer Modal */}
      <SpringModal
        isOpen={Boolean(activeViewAttachment)}
        onClose={() => setActiveViewAttachment(null)}
        title={activeViewAttachment?.name || 'Attachment Preview'}
        size="xl"
      >
        {activeViewAttachment && (
          <div className="flex flex-col gap-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleDownloadAttachment(activeViewAttachment)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
            <div className="flex items-center justify-center min-h-[240px]">
              {activeViewAttachment.type === 'image' ? (
                <img
                  src={activeViewAttachment.url}
                  alt={activeViewAttachment.name}
                  className="max-w-full max-h-[65vh] object-contain rounded-xl border border-[var(--border-subtle)]"
                />
              ) : activeViewAttachment.type === 'pdf' || activeViewAttachment.url.startsWith('data:application/pdf') ? (
                <iframe
                  src={activeViewAttachment.url}
                  title={activeViewAttachment.name}
                  className="w-full h-[65vh] rounded-xl border border-[var(--border-subtle)] bg-white"
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
                  <FileText className="w-14 h-14 text-[var(--text-muted)] mb-3" />
                  <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">
                    {activeViewAttachment.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mb-5 max-w-sm">
                    This file type cannot be previewed directly. Download it to open on your device.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDownloadAttachment(activeViewAttachment)}
                    className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download File
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </SpringModal>
    </div>
  );
};
