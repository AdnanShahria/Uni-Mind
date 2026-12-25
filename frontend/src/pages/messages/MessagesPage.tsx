import { useState, useEffect, useRef } from 'react';
import { turso } from '../../utils/tursoClient';
import { MessagesSidebar } from './MessagesSidebar';
import { ChatArea } from './ChatArea';
import { NewChatModal } from './NewChatModal';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, MessageCircle, Edit, MoreHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTopBarContext } from '../../contexts/TopBarContext';

import { callAI, authHeaders } from '../../utils/aiClient';

export const MessagesPage = () => {
  const [dbConversations, setDbConversations] = useState<any[]>([]);
  const [dbMessages, setDbMessages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState('');
  const [smartReplies, setSmartReplies] = useState<string[]>([]);
  const [lastAiReplyId, setLastAiReplyId] = useState<string | null>(null);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const { setLeftContent } = useTopBarContext();

  const activeConvRef = useRef(activeConv);
  const currentUserRef = useRef(currentUser);

  useEffect(() => { activeConvRef.current = activeConv; }, [activeConv]);
  useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);

  useEffect(() => {
    setLeftContent(
      <div className="flex items-center justify-between w-full pr-2">
        <h2 className="text-lg font-bold font-outfit text-white flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-cyan-400" />
          UniChat
        </h2>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setIsNewChatOpen(true)}
            className="w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="New Message"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center text-slate-400 hover:text-white transition-colors">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
    return () => setLeftContent(null);
  }, [setIsNewChatOpen, setLeftContent]);

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/chat/conversations', { headers: authHeaders() });
      if (!res.ok) return;
      const json = await res.json();
      const rows = json?.data || [];
      if (Array.isArray(rows)) {
        setDbConversations(
          rows.map((c: any) => {
            const displayName = c.display_name || c.name || c.other_user_name || 'Direct Message';
            const lastTime = c.last_message_at || c.updated_at;
            return {
              id: c.id,
              name: displayName,
              avatar: displayName.substring(0, 2).toUpperCase(),
              color: c.type === 'group' ? 'from-indigo-500 to-purple-500' : 'from-emerald-500 to-teal-500',
              lastMsg: c.last_message || 'No messages yet',
              time: lastTime
                ? new Date(lastTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : 'New',
              unread: Number(c.unread_count || 0),
              online: false,
              isGroup: c.type === 'group',
            };
          })
        );
      }
    } catch (e) {
      console.error('Failed to fetch conversations:', e);
    }
  };

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await turso.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }
      setCurrentUser(user);
      await fetchConversations();
      setIsLoading(false);
    };
    init();
  }, []);

  const generateSmartReplies = async (lastMsgContent: string) => {
    const prompt = `Generate 3 short, conversational reply suggestions (max 5 words each) to the following message. Return ONLY a JSON array of strings, nothing else. Message: "${lastMsgContent}"`;
    
    try {
      const content = await callAI(
        [{ role: 'user', content: prompt }],
        {
          groqModel: 'llama-3.1-8b-instant',
          temperature: 0.7
        }
      );
      
      const match = content.match(/\[.*\]/s);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (Array.isArray(parsed)) setSmartReplies(parsed.slice(0, 3));
      }
    } catch (e) {
      console.error('Failed to generate smart replies', e);
    }
  };

  const fetchMessages = async (convId: string, userId: string) => {
    try {
      const res = await fetch(`/api/chat/messages?conversation_id=${encodeURIComponent(convId)}`, {
        headers: authHeaders(),
      });
      if (!res.ok) return;
      const json = await res.json();
      const data = json?.data || [];

      const msgs = data.map((m: any) => {
        let parsedMeta: any = {};
        if (typeof m.metadata === 'string') {
          try { parsedMeta = JSON.parse(m.metadata); } catch { parsedMeta = {}; }
        } else if (m.metadata && typeof m.metadata === 'object') {
          parsedMeta = m.metadata;
        }
        return {
          id: m.id,
          sender: m.sender_name || m.users?.name || 'Scholar',
          content: m.content,
          time: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '',
          isOwn: m.sender_id === userId,
          read: Boolean(m.is_read),
          metadata: parsedMeta,
        };
      });
      setDbMessages(msgs);

      // Set last message for smart suggestions
      if (msgs.length > 0) {
        const lastMsg = msgs[msgs.length - 1];
        if (!lastMsg.isOwn && lastMsg.id !== lastAiReplyId) {
          setLastAiReplyId(lastMsg.id);
          generateSmartReplies(lastMsg.content);
        } else if (lastMsg.isOwn) {
          setSmartReplies([]);
        }
      }

      // Refresh unread counts if server marked messages read
      const hadUnread = data.some((m: any) => !m.is_read && m.sender_id !== userId);
      if (hadUnread) {
        fetchConversations();
      }
    } catch (e) {
      console.error('Failed to fetch messages:', e);
    }
  };

   
  useEffect(() => {
    if (activeConv && currentUser) {
      fetchMessages(activeConv.id, currentUser.id);
    } else {
      setDbMessages([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv, currentUser]);

  // Visibility-aware polling (every 6 seconds, paused in background tabs)
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      if (currentUserRef.current) {
        fetchConversations();
        if (activeConvRef.current) {
          fetchMessages(activeConvRef.current.id, currentUserRef.current.id);
        }
      }
    };
    const intervalId = setInterval(tick, 6000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendMessage = async (content: string, metadata: any = {}) => {
    if (!currentUser || !activeConv) return;
    
    const { error } = await turso.from('messages').insert([{
      conversation_id: activeConv.id,
      sender_id: currentUser.id,
      content: content,
      metadata: JSON.stringify(metadata)
    }]);

    if (error) {
      toast.error('Failed to send message');
      throw error;
    } else {
      // Refresh messages immediately
      fetchMessages(activeConv.id, currentUser.id);
      
      // Update conversation updated_at for sorting
      await turso.from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', activeConv.id);
        
      fetchConversations();
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    const msg = dbMessages.find(m => m.id === messageId);
    if (!msg) return;
    
    const newMetadata = { ...msg.metadata };
    newMetadata.reactions = newMetadata.reactions || [];
    if (!newMetadata.reactions.includes(emoji)) {
      newMetadata.reactions.push(emoji);
      
      // Optimistic update
      setDbMessages(prev => prev.map(m => m.id === messageId ? { ...m, metadata: newMetadata } : m));
      
      await turso.from('messages').update({ metadata: JSON.stringify(newMetadata) }).eq('id', messageId);
    }
  };

  const handleSummarize = async () => {
    if (!dbMessages.length) {
      toast.error('No messages to summarize.');
      return;
    }
    setIsSummarizing(true);
    
    const convoText = dbMessages.map(m => `${m.sender}: ${m.content}`).join('\n');
    const prompt = `You are a helpful AI assistant. Summarize the following chat thread in a few concise bullet points so the user can quickly catch up on what they missed.

Chat Thread:
${convoText}

Format your output as a markdown list of key points. Keep it brief.`;

    try {
      const summaryContent = await callAI(
        [{ role: 'user', content: prompt }],
        {
          groqModel: 'llama-3.1-8b-instant',
          temperature: 0.3
        }
      );
      setSummary(summaryContent || 'Could not generate summary.');
    } catch (e) {
      toast.error('Network error. Failed to summarize thread.');
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <>
      <div className="flex h-[calc(100vh-120px)] md:h-[calc(100vh-64px)]">
        {/* On mobile: show sidebar when no active conv, hide when conv is selected */}
        <div className={`${activeConv ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 shrink-0`}>
          <MessagesSidebar
            isLoading={isLoading}
            conversations={dbConversations}
            activeConv={activeConv}
            setActiveConv={setActiveConv}
          />
        </div>
        {/* On mobile: show chat area only when a conv is selected */}
        <div className={`${activeConv ? 'flex' : 'hidden md:flex'} flex-col flex-1 min-w-0`}>
          <ChatArea
            activeConv={activeConv}
            messages={dbMessages}
            onSendMessage={handleSendMessage}
            onSummarize={handleSummarize}
            isSummarizing={isSummarizing}
            smartReplies={smartReplies}
            onReact={handleReaction}
            onBack={() => setActiveConv(null)}
          />
        </div>
      </div>

      <NewChatModal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        currentUserId={currentUser?.id}
        onChatCreated={(conv) => {
          setDbConversations(prev => [conv, ...prev]);
          setActiveConv(conv);
        }}
      />

      {/* AI Summary Modal */}
      <AnimatePresence>
        {summary && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSummary('')}
              className="absolute inset-0"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900/90 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 shadow-2xl font-poppins"
            >
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-outfit text-white">Thread Summary</h3>
                    <p className="text-[11px] text-slate-400">AI-generated recap of the conversation</p>
                  </div>
                </div>
                <button
                  onClick={() => setSummary('')}
                  className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 bg-white/[0.02] border border-white/[0.04] p-4 rounded-xl max-h-[60vh] overflow-y-auto custom-scrollbar text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                {summary}
              </div>
              
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSummary('')}
                  className="px-5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-glow rounded-xl transition-all shadow-[0_0_15px_rgba(59,130,246,0.3)]"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
