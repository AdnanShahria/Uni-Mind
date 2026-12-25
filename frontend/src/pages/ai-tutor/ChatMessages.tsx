import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Copy, ThumbsUp, ThumbsDown, Check, Lightbulb, BookOpen, FileText, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  fontFamily: 'Poppins, sans-serif'
});

const ThinkingIndicator = () => {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = ['Gathering information...', 'Analyzing query...', 'Checking knowledgebase...', 'Synthesizing response...'];

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex(prev => Math.min(prev + 1, steps.length - 1));
    }, 2500);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="flex flex-col gap-2 py-1 min-h-[40px] justify-center">
      <div className="flex items-center gap-1.5">
        <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-1.5 h-1.5 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-1.5 h-1.5 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <div className="text-[11px] text-[var(--text-muted)] font-medium">
        {steps[stepIndex]}
      </div>
    </div>
  );
};

const MermaidDiagram = ({ chart, isTyping }: { chart: string; isTyping: boolean }) => {
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!chart) return;
    let isCancelled = false;
    const renderChart = async () => {
      const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
      try {
        mermaid.initialize({ startOnLoad: false, theme: 'dark', suppressErrorRendering: true });
        const { svg } = await mermaid.render(id, chart.trim());
        if (!isCancelled) {
          setSvgContent(svg);
          setError('');
        }
      } catch (e: any) {
        if (!isCancelled) {
          setError(e.message || String(e));
          setSvgContent('');
        }
        const elementsToRemove = [id, `d${id}`, `bind-${id}`];
        elementsToRemove.forEach(elId => {
          const el = document.getElementById(elId);
          if (el) el.remove();
        });
      }
    };
    renderChart();
    return () => { isCancelled = true; };
  }, [chart]);

  return (
    <>
      <div className="relative group my-5">
        {!isTyping && (
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex z-10">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[var(--surface-1)] border border-[var(--border-strong)] hover:bg-[var(--surface-2)] rounded-lg shadow-sm text-xs font-medium text-[var(--text-primary)] transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>
        )}
        <div className="flex justify-center bg-[#0f1624] border border-[var(--border-subtle)] p-4 rounded-xl overflow-x-auto overflow-y-hidden min-h-[80px]">
          {error ? (
            isTyping ? (
              <div className="animate-pulse text-slate-300 text-sm p-4 flex items-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-primary/50 border-t-primary animate-spin" />
                Drawing diagram...
              </div>
            ) : (
              <pre className="text-rose-400 text-xs p-4 overflow-auto">Invalid Diagram Syntax:{'\n'}{error}</pre>
            )
          ) : (
            <div dangerouslySetInnerHTML={{ __html: svgContent }} className="mermaid-wrapper" />
          )}
        </div>
      </div>

      {typeof document !== 'undefined' ? createPortal(
        <AnimatePresence>
          {isModalOpen && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 md:p-8"
              onClick={() => setIsModalOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.96 }} animate={{ scale: 1 }} exit={{ scale: 0.96 }}
                className="relative w-full max-w-6xl h-[85vh] bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                onClick={e => e.stopPropagation()}
              >
                <TransformWrapper initialScale={1} minScale={0.1} maxScale={8} centerOnInit wheel={{ step: 0.1 }}>
                  {({ zoomIn, zoomOut, resetTransform }) => (
                    <>
                      <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] shrink-0 relative z-10">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Visual Diagram</h3>
                        <div className="flex items-center gap-3">
                          <div className="flex bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                            <button type="button" onClick={() => zoomIn()} className="w-8 h-8 flex items-center justify-center hover:bg-[var(--surface-1)] text-[var(--text-secondary)]"><ZoomIn className="w-4 h-4" /></button>
                            <button type="button" onClick={() => resetTransform()} className="px-2.5 h-8 flex items-center justify-center hover:bg-[var(--surface-1)] text-[var(--text-secondary)] text-[10px] font-semibold border-x border-[var(--border-subtle)]">RESET</button>
                            <button type="button" onClick={() => zoomOut()} className="w-8 h-8 flex items-center justify-center hover:bg-[var(--surface-1)] text-[var(--text-secondary)]"><ZoomOut className="w-4 h-4" /></button>
                          </div>
                          <button type="button" onClick={() => setIsModalOpen(false)} className="p-1.5 hover:bg-[var(--surface-2)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 overflow-hidden bg-[#0a0f1c] relative cursor-grab active:cursor-grabbing flex items-center justify-center">
                        <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full flex items-center justify-center p-4 md:p-8">
                          <div dangerouslySetInnerHTML={{ __html: svgContent }} className="mermaid-wrapper-large w-full flex items-center justify-center" />
                        </TransformComponent>
                      </div>
                    </>
                  )}
                </TransformWrapper>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      ) : null}
    </>
  );
};

const ModernTable = ({ children, isTyping, ...props }: any) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const TableContent = () => (
    <table className="w-full text-left border-collapse text-sm whitespace-nowrap md:whitespace-normal" {...props}>
      {children}
    </table>
  );

  return (
    <>
      <div className="relative group my-5">
        {!isTyping && (
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex z-10">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[var(--surface-1)] border border-[var(--border-strong)] hover:bg-[var(--surface-2)] rounded-lg shadow-sm text-xs font-medium text-[var(--text-primary)] transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>
        )}
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/40">
          <TableContent />
        </div>
      </div>

      {typeof document !== 'undefined' ? createPortal(
        <AnimatePresence>
          {isModalOpen && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 md:p-8"
              onClick={() => setIsModalOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.96 }} animate={{ scale: 1 }} exit={{ scale: 0.96 }}
                className="relative w-full max-w-6xl h-[85vh] bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                onClick={e => e.stopPropagation()}
              >
                <TransformWrapper initialScale={1} minScale={0.1} maxScale={8} centerOnInit wheel={{ step: 0.1 }}>
                  {({ zoomIn, zoomOut, resetTransform }) => (
                    <>
                      <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] shrink-0 relative z-10">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Data Table</h3>
                        <div className="flex items-center gap-3">
                          <div className="flex bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                            <button type="button" onClick={() => zoomIn()} className="w-8 h-8 flex items-center justify-center hover:bg-[var(--surface-1)] text-[var(--text-secondary)]"><ZoomIn className="w-4 h-4" /></button>
                            <button type="button" onClick={() => resetTransform()} className="px-2.5 h-8 flex items-center justify-center hover:bg-[var(--surface-1)] text-[var(--text-secondary)] text-[10px] font-semibold border-x border-[var(--border-subtle)]">RESET</button>
                            <button type="button" onClick={() => zoomOut()} className="w-8 h-8 flex items-center justify-center hover:bg-[var(--surface-1)] text-[var(--text-secondary)]"><ZoomOut className="w-4 h-4" /></button>
                          </div>
                          <button type="button" onClick={() => setIsModalOpen(false)} className="p-1.5 hover:bg-[var(--surface-2)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 overflow-hidden bg-[var(--surface-0)] relative cursor-grab active:cursor-grabbing flex items-center justify-center">
                        <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full flex items-center justify-center p-4 md:p-8">
                          <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl p-4 shadow-sm min-w-max">
                            <TableContent />
                          </div>
                        </TransformComponent>
                      </div>
                    </>
                  )}
                </TransformWrapper>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      ) : null}
    </>
  );
};

const UserMessageContent = ({ content }: { content: string }) => {
  const attachmentMatch = content.match(/^\*\(\s*Attached:\s*(.*?)\s*\)\*\n\n?/);

  if (attachmentMatch) {
    const fileNames = attachmentMatch[1].split(', ');
    const remainingText = content.replace(/^\*\(\s*Attached:\s*(.*?)\s*\)\*\n\n?/, '');

    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-1.5 mb-0.5">
          {fileNames.map((name, i) => {
            return (
              <div
                key={i}
                className="flex items-center gap-1.5 bg-white/15 px-2.5 py-1.5 rounded-lg text-xs text-white border border-white/20"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[160px] md:max-w-[210px] font-medium">{name}</span>
              </div>
            );
          })}
        </div>
        {remainingText && (
          <p className="text-[13px] md:text-[14px] leading-relaxed whitespace-pre-wrap">{remainingText}</p>
        )}
      </div>
    );
  }

  return <p className="text-[13px] md:text-[14px] leading-relaxed whitespace-pre-wrap">{content}</p>;
};

export const ChatMessages = ({
  messages,
  isTyping,
  userName,
  onAction
}: {
  messages: any[];
  isTyping: boolean;
  userName: string;
  onAction?: (prompt: string) => void;
}) => {
  const [copiedId, setCopiedId] = useState<any>(null);
  const [likedId, setLikedId] = useState<any>(null);

  const handleCopy = (id: any, content: string) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedId(id);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const actionButtons = [
    { label: 'Quiz Me', icon: <Lightbulb className="w-3 h-3 mr-1" />, prompt: 'Can you give me a short quiz based on what you just explained about ... ?' },
    { label: 'Explain Simpler', icon: <BookOpen className="w-3 h-3 mr-1" />, prompt: 'Can you explain this again, but much simpler, like I am 5 years old?' },
    { label: 'Summarize', icon: <FileText className="w-3 h-3 mr-1" />, prompt: 'Can you provide a bulleted summary of this for my notes?' }
  ];

  return (
    <>
      {messages.map((msg, index) => {
        const isLastAiMessage = (msg.role === 'ai' || msg.role === 'assistant') && index === messages.length - 1;
        const isUser = msg.role === 'user';

        return (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex gap-3 ${isUser ? 'justify-end' : ''}`}
          >
            {!isUser && (
              <div className="hidden md:flex w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 items-center justify-center shrink-0 mt-1 text-primary">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`${isUser ? 'max-w-[92%] md:max-w-[82%] order-first' : 'flex-1 min-w-0'}`}>
              <div
                className={`rounded-2xl px-4 py-3 border ${
                  isUser
                    ? 'bg-primary border-primary/40 text-white rounded-br-md shadow-sm'
                    : 'bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-primary)] rounded-bl-md'
                }`}
              >
                {isUser ? (
                  <UserMessageContent content={msg.content} />
                ) : (
                  <div className="prose dark:prose-invert prose-p:leading-relaxed prose-pre:p-0 prose-pre:bg-transparent prose-p:my-2 prose-headings:font-semibold prose-headings:text-[var(--text-primary)] prose-strong:font-semibold prose-strong:text-[var(--text-primary)] prose-p:text-[var(--text-secondary)] prose-li:text-[var(--text-secondary)] prose-h1:text-lg prose-h2:text-base prose-h3:text-[15px] max-w-none text-[13px] md:text-[14px]">
                    {msg.content === '' && isTyping && isLastAiMessage ? (
                      <ThinkingIndicator />
                    ) : (
                      <ReactMarkdown
                        remarkPlugins={[remarkMath, remarkGfm]}
                        rehypePlugins={[rehypeKatex]}
                        components={{
                          table({ children, ...props }: any) {
                            return <ModernTable isTyping={isTyping && isLastAiMessage} {...props}>{children}</ModernTable>;
                          },
                          th({ children, ...props }: any) {
                            return (
                              <th className="px-4 py-2.5 bg-[var(--surface-2)] border-b border-[var(--border-subtle)] font-semibold text-[var(--text-primary)] uppercase text-[11px] tracking-wider" {...props}>
                                {children}
                              </th>
                            );
                          },
                          td({ children, ...props }: any) {
                            return (
                              <td className="px-4 py-2.5 border-b border-[var(--border-subtle)]/70 text-[var(--text-secondary)] text-[13px]" {...props}>
                                {children}
                              </td>
                            );
                          },
                          // eslint-disable-next-line @typescript-eslint/no-unused-vars
                          code({ node: _node, inline, className, children, ...props }: any) {
                            const match = /language-(\w+)/.exec(className || '');
                            const language = match ? match[1] : '';

                            if (!inline && language === 'mermaid') {
                              return <MermaidDiagram chart={String(children)} isTyping={isTyping && isLastAiMessage} />;
                            }

                            return !inline && match ? (
                              <div className="rounded-xl overflow-hidden my-4 border border-[var(--border-subtle)] bg-[#0f1624]">
                                <div className="flex items-center justify-between px-4 py-2 bg-[#161f33] border-b border-white/10 text-xs font-mono text-slate-300">
                                  <span>{match[1]}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
                                      toast.success('Code copied');
                                    }}
                                    className="hover:text-white transition-colors flex items-center gap-1"
                                  >
                                    <Copy className="w-3 h-3" /> Copy
                                  </button>
                                </div>
                                <SyntaxHighlighter
                                  {...props}
                                  children={String(children).replace(/\n$/, '')}
                                  style={vscDarkPlus}
                                  language={match[1]}
                                  PreTag="div"
                                  customStyle={{ margin: 0, padding: '1rem', background: '#0f1624' }}
                                />
                              </div>
                            ) : (
                              <code
                                {...props}
                                className="bg-[var(--surface-2)] text-primary border border-[var(--border-subtle)] px-1.5 py-0.5 rounded text-[12px] font-mono"
                              >
                                {children}
                              </code>
                            );
                          }
                        }}
                      >
                        {(() => {
                          let text = msg.content;
                          const boldCount = (text.match(/\*\*/g) || []).length;
                          if (boldCount % 2 !== 0) {
                            text += '**';
                          }
                          return text + (isTyping && isLastAiMessage ? ' ▍' : '');
                        })()}
                      </ReactMarkdown>
                    )}
                  </div>
                )}
              </div>

              {!isUser && (
                <div className="mt-1.5 flex items-center gap-2 ml-1 overflow-x-auto scrollbar-none pb-0.5 w-full">
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      title="Copy response"
                      className={`w-6 h-6 rounded-md hover:bg-[var(--surface-2)] flex items-center justify-center transition-colors ${
                        copiedId === msg.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setLikedId(msg.id); toast.success('Feedback noted!'); }}
                      className={`w-6 h-6 rounded-md hover:bg-emerald-500/10 flex items-center justify-center transition-colors ${
                        likedId === msg.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-muted)] hover:text-emerald-600 dark:hover:text-emerald-400'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      className="w-6 h-6 rounded-md hover:bg-rose-500/10 flex items-center justify-center text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>

                  {isLastAiMessage && !isTyping && onAction && !msg.id?.toString().startsWith('welcome') && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {actionButtons.map((btn, i) => (
                        <button
                          type="button"
                          key={i}
                          onClick={() => onAction(btn.prompt)}
                          className="flex items-center px-2 py-0.5 bg-[var(--surface-1)] hover:bg-primary/10 border border-[var(--border-subtle)] hover:border-primary/30 rounded-full text-[11px] font-medium text-[var(--text-secondary)] hover:text-primary transition-colors whitespace-nowrap"
                        >
                          {React.cloneElement(btn.icon as React.ReactElement, { className: 'w-3 h-3 mr-1' })}
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {isUser && (
              <div className="hidden md:flex w-8 h-8 rounded-xl bg-primary/15 border border-primary/25 items-center justify-center text-primary text-xs font-semibold shrink-0 mt-1">
                {userName.charAt(0).toUpperCase()}
              </div>
            )}
          </motion.div>
        );
      })}
    </>
  );
};
