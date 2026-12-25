import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, MessageSquare, Sparkles, Headphones, Zap, Video, GraduationCap, BrainCircuit, BarChart, ChevronRight } from 'lucide-react';
import { generateStudyGuide, generateMindMap, generateSlideDeck, generateReport, generateAudioScript } from './studioUtils';
import { NoteType } from '../types';
import { toast } from 'react-hot-toast';
import { callAI } from '../../../utils/aiClient';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatPaneProps {
  note: NoteType;
  noteTitle: string;
  noteContent: string;
  hasFlashcards: boolean;
  setIsStudyModalOpen: (v: boolean) => void;
  handleGenerateFlashcards: () => void;
  isGeneratingFlashcards: boolean;
  handleGenerateSummary: () => void;
  isGenerating: boolean;
  updateStudioData: (key: string, value: string) => Promise<void>;
  setActiveTab: (tab: any) => void;
  isGeneratingStudyGuide: boolean;
  setIsGeneratingStudyGuide: (v: boolean) => void;
  isGeneratingMindMap: boolean;
  setIsGeneratingMindMap: (v: boolean) => void;
  isGeneratingSlides: boolean;
  setIsGeneratingSlides: (v: boolean) => void;
  isGeneratingReport: boolean;
  setIsGeneratingReport: (v: boolean) => void;
  isGeneratingAudio: boolean;
  setIsGeneratingAudio: (v: boolean) => void;
  mobileMode?: 'studio' | 'chat';
}

interface ToolChipProps {
  icon: React.ReactNode;
  label: string;
  description?: string;
  isLoading: boolean;
  onClick: () => void;
  accentBg: string;
  isMobile?: boolean;
}

const ToolChip = ({ icon, label, description, isLoading, onClick, accentBg, isMobile }: ToolChipProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={isLoading}
    className={`flex items-center gap-2.5 rounded-xl text-left transition-colors group
      bg-[var(--surface-2)]/70 hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] w-full
      ${isMobile ? 'px-4 py-3.5' : 'px-2.5 py-2'}`}
  >
    <div className={`${isMobile ? 'w-9 h-9' : 'w-6 h-6'} rounded-lg flex items-center justify-center shrink-0 ${accentBg}`}>
      {isLoading ? <Loader2 className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} animate-spin`} /> : icon}
    </div>
    <div className="flex-1 min-w-0">
      <span className={`${isMobile ? 'text-xs' : 'text-[11px]'} font-medium text-[var(--text-primary)] block truncate`}>
        {isLoading ? 'Generating...' : label}
      </span>
      {isMobile && description && !isLoading && (
        <span className="text-[11px] text-[var(--text-muted)] block truncate mt-0.5">{description}</span>
      )}
    </div>
    {!isLoading && (
      <ChevronRight className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-[var(--text-muted)] shrink-0`} />
    )}
  </button>
);

export const ChatPane = ({
  note,
  noteTitle,
  noteContent,
  hasFlashcards,
  setIsStudyModalOpen,
  handleGenerateFlashcards,
  isGeneratingFlashcards,
  handleGenerateSummary,
  isGenerating,
  updateStudioData,
  setActiveTab,
  isGeneratingStudyGuide,
  setIsGeneratingStudyGuide,
  isGeneratingMindMap,
  setIsGeneratingMindMap,
  isGeneratingSlides,
  setIsGeneratingSlides,
  isGeneratingReport,
  setIsGeneratingReport,
  isGeneratingAudio,
  setIsGeneratingAudio,
  mobileMode,
}: ChatPaneProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [showTools, setShowTools] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isMobile = !!mobileMode;
  const showStudioSection = !mobileMode || mobileMode === 'studio';
  const showChatSection = !mobileMode || mobileMode === 'chat';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleGenerate = async (
    key: string,
    tab: string,
    generatorFn: (t: string, c: string) => Promise<string>,
    setLoading: (v: boolean) => void
  ) => {
    if (!note) {
      toast.error('Note data is missing!');
      return;
    }
    setLoading(true);
    try {
      toast.loading(`Generating ${key}...`, { id: 'gen' });
      const res = await generatorFn(note.title, noteContent);
      await updateStudioData(key, res);
      setActiveTab(tab);
      toast.success(`${key} generated successfully!`, { id: 'gen' });
    } catch (e: any) {
      toast.error(e.message || `Failed to generate ${key}`, { id: 'gen' });
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoadingChat) return;

    const userMessage: ChatMessage = { role: 'user', content: trimmed };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoadingChat(true);
    if (showTools) setShowTools(false);

    try {
      const systemPrompt = `You are a helpful AI study assistant. The user is studying a note titled "${noteTitle}". 
Here is the note content for context:
---
${noteContent || 'No content available yet.'}
---
Answer the user's questions based on this note content. Be concise, helpful, and use markdown formatting when appropriate. If the question is outside the scope of the notes, say so but still try to help.`;

      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...updatedMessages.map(m => ({ role: m.role, content: m.content }))
      ];

      try {
        const assistantContent = await callAI(apiMessages, {
          groqModel: 'llama-3.1-8b-instant',
          temperature: 0.6,
          max_tokens: 1024,
          provider: 'agent-router'
        });
        setMessages(prev => [...prev, { role: 'assistant', content: assistantContent }]);
      } catch {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Failed to get a response. Please try again.' }]);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages(prev => [...prev, { role: 'assistant', content: 'An error occurred. Please try again.' }]);
    } finally {
      setIsLoadingChat(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={`bg-[var(--surface-1)] border-l border-[var(--border-subtle)] flex flex-col shrink-0 ${
        isMobile ? 'w-full' : 'w-[288px] xl:w-[320px] hidden lg:flex'
      }`}
    >
      {/* Studio Tools */}
      {showStudioSection && (
        <div className={`border-b border-[var(--border-subtle)] ${mobileMode === 'studio' ? 'flex-1 flex flex-col overflow-hidden' : ''}`}>
          {mobileMode === 'studio' ? (
            <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border-subtle)]">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-[var(--text-primary)]">AI Studio Tools</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowTools(!showTools)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-[var(--surface-2)]/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Studio</span>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 text-[var(--text-muted)] transition-transform duration-200 ${showTools ? 'rotate-90' : ''}`} />
            </button>
          )}

          {(mobileMode === 'studio' || showTools) && (
            <div className={`space-y-1.5 ${mobileMode === 'studio' ? 'flex-1 overflow-y-auto p-4 space-y-2' : 'px-2.5 pb-2.5'}`}>
              <ToolChip
                icon={<Sparkles className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-indigo-600 dark:text-indigo-400`} />}
                label="Generate Summary"
                description="Get AI-powered key points from your notes"
                isLoading={isGenerating}
                onClick={handleGenerateSummary}
                accentBg="bg-indigo-500/12"
                isMobile={mobileMode === 'studio'}
              />
              <ToolChip
                icon={<Headphones className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-blue-600 dark:text-blue-400`} />}
                label="Audio Overview"
                description="Listen to a spoken summary of your notes"
                isLoading={isGeneratingAudio}
                onClick={() => handleGenerate('audio', 'audio', generateAudioScript, setIsGeneratingAudio)}
                accentBg="bg-blue-500/12"
                isMobile={mobileMode === 'studio'}
              />
              <ToolChip
                icon={<Zap className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-emerald-600 dark:text-emerald-400`} />}
                label={hasFlashcards ? 'Study Flashcards' : 'Create Flashcards'}
                description={hasFlashcards ? 'Review your existing flashcard deck' : 'Generate study flashcards from notes'}
                isLoading={isGeneratingFlashcards}
                onClick={() => hasFlashcards ? setIsStudyModalOpen(true) : handleGenerateFlashcards()}
                accentBg="bg-emerald-500/12"
                isMobile={mobileMode === 'studio'}
              />

              {mobileMode === 'studio' && <div className="h-px bg-[var(--border-subtle)] my-1" />}

              <div className={mobileMode === 'studio' ? 'space-y-2' : 'grid grid-cols-2 gap-1.5'}>
                <ToolChip
                  icon={<Video className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-orange-600 dark:text-orange-400`} />}
                  label="Slides"
                  description="Create a presentation slide deck"
                  isLoading={isGeneratingSlides}
                  onClick={() => handleGenerate('slides', 'slides', generateSlideDeck, setIsGeneratingSlides)}
                  accentBg="bg-orange-500/12"
                  isMobile={mobileMode === 'studio'}
                />
                <ToolChip
                  icon={<GraduationCap className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-purple-600 dark:text-purple-400`} />}
                  label="Study Guide"
                  description="Generate a comprehensive study guide"
                  isLoading={isGeneratingStudyGuide}
                  onClick={() => handleGenerate('study_guide', 'study_guide', generateStudyGuide, setIsGeneratingStudyGuide)}
                  accentBg="bg-purple-500/12"
                  isMobile={mobileMode === 'studio'}
                />
                <ToolChip
                  icon={<BrainCircuit className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-pink-600 dark:text-pink-400`} />}
                  label="Mind Map"
                  description="Visualize concepts as a mind map"
                  isLoading={isGeneratingMindMap}
                  onClick={() => handleGenerate('mind_map', 'mind_map', generateMindMap, setIsGeneratingMindMap)}
                  accentBg="bg-pink-500/12"
                  isMobile={mobileMode === 'studio'}
                />
                <ToolChip
                  icon={<BarChart className={`${isMobile ? 'w-4 h-4' : 'w-3 h-3'} text-cyan-600 dark:text-cyan-400`} />}
                  label="Reports"
                  description="Generate a detailed analysis report"
                  isLoading={isGeneratingReport}
                  onClick={() => handleGenerate('report', 'report', generateReport, setIsGeneratingReport)}
                  accentBg="bg-cyan-500/12"
                  isMobile={mobileMode === 'studio'}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Chat Section */}
      {showChatSection && (
        <>
          <div className={`border-b border-[var(--border-subtle)] flex items-center gap-2 ${isMobile ? 'px-4 py-3' : 'px-3.5 py-2.5'}`}>
            <div className={`${isMobile ? 'w-7 h-7' : 'w-5 h-5'} rounded-md bg-primary/12 flex items-center justify-center text-primary`}>
              <MessageSquare className={`${isMobile ? 'w-3.5 h-3.5' : 'w-3 h-3'}`} />
            </div>
            <span className={`${isMobile ? 'text-sm font-semibold text-[var(--text-primary)]' : 'text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]'}`}>
              {isMobile ? 'Ask AI About This Note' : 'Ask AI'}
            </span>
          </div>

          <div className={`flex-1 overflow-y-auto space-y-3 custom-scrollbar ${isMobile ? 'p-4' : 'p-3'}`}>
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center px-3 py-6">
                <div className={`${isMobile ? 'w-12 h-12' : 'w-10 h-10'} rounded-xl bg-primary/12 border border-primary/20 flex items-center justify-center mb-3 text-primary`}>
                  <Sparkles className={`${isMobile ? 'w-5 h-5' : 'w-4 h-4'}`} />
                </div>
                <h4 className={`${isMobile ? 'text-sm' : 'text-xs'} font-semibold text-[var(--text-primary)] mb-1`}>
                  Ask about this note
                </h4>
                <p className={`${isMobile ? 'text-xs' : 'text-[11px]'} text-[var(--text-muted)] leading-relaxed mb-4`}>
                  Ask questions, get explanations, or quiz yourself from this material.
                </p>
                <div className="space-y-1.5 w-full">
                  {[
                    'Summarize the key points',
                    'Explain the main concepts',
                    'Quiz me on this topic',
                  ].map((suggestion, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => {
                        setInput(suggestion);
                        inputRef.current?.focus();
                      }}
                      className={`w-full text-left rounded-xl bg-[var(--surface-2)]/70 hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors ${
                        isMobile ? 'px-4 py-3 text-xs' : 'px-3 py-2 text-[11px]'
                      }`}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className={`${isMobile ? 'w-6 h-6' : 'w-5 h-5'} rounded-md bg-primary/12 flex items-center justify-center shrink-0 mt-0.5 text-primary`}>
                    <Bot className="w-3 h-3" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-xl leading-relaxed ${isMobile ? 'text-xs' : 'text-[11px]'} ${
                    msg.role === 'user'
                      ? 'bg-primary text-white rounded-br-sm'
                      : 'bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-sm'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>
                {msg.role === 'user' && (
                  <div className={`${isMobile ? 'w-6 h-6' : 'w-5 h-5'} rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mt-0.5 text-[var(--text-muted)]`}>
                    <User className="w-3 h-3" />
                  </div>
                )}
              </div>
            ))}

            {isLoadingChat && (
              <div className="flex gap-2 justify-start">
                <div className={`${isMobile ? 'w-6 h-6' : 'w-5 h-5'} rounded-md bg-primary/12 flex items-center justify-center shrink-0 mt-0.5 text-primary`}>
                  <Bot className="w-3 h-3" />
                </div>
                <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl rounded-bl-sm px-3 py-2 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 text-primary animate-spin" />
                  <span className="text-[11px] text-[var(--text-muted)]">Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className={`border-t border-[var(--border-subtle)] ${isMobile ? 'p-3' : 'p-2.5'}`}>
            <div className={`flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl focus-within:border-primary/40 transition-colors ${isMobile ? 'px-3.5 py-2' : 'px-3 py-1.5'}`}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question..."
                className={`flex-1 bg-transparent text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none ${isMobile ? 'text-sm' : 'text-xs'}`}
                disabled={isLoadingChat}
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() || isLoadingChat}
                aria-label="Send question"
                className="p-1.5 rounded-lg text-primary hover:bg-primary/10 disabled:opacity-30 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
