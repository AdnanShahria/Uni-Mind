import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  Sparkles,
  Command,
  X,
  TrendingUp,
  FileText,
  Users,
  Zap,
  Sun,
  Moon,
  MessageSquare,
  Heart,
  Megaphone,
  UserCheck,
  StickyNote,
  Users2,
  User,
  GraduationCap,
  FlaskConical,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { turso } from '../../utils/tursoClient';
import toast from 'react-hot-toast';
import { useTopBarContext } from '../../contexts/TopBarContext';
import { useLocation, useNavigate } from 'react-router-dom';

interface SearchPayload {
  notes: any[];
  communities: any[];
  users: any[];
  exam_papers: any[];
  research_papers: any[];
}

const emptySearch: SearchPayload = {
  notes: [],
  communities: [],
  users: [],
  exam_papers: [],
  research_papers: [],
};

const quickSearchSuggestions = [
  { icon: TrendingUp, label: 'Open Learning Analytics', path: '/app/analytics', color: 'text-emerald-500' },
  { icon: GraduationCap, label: 'Exam Predictor Studio', path: '/app/exam-prep', color: 'text-indigo-500' },
  { icon: FileText, label: 'Recent uploaded notes', path: '/app/notes', color: 'text-amber-500' },
  { icon: Users, label: 'Active study groups', path: '/app/communities', color: 'text-cyan-500' },
  { icon: Zap, label: 'Focus Studio & Pomodoro', path: '/app/focus', color: 'text-purple-500' },
];

const SearchResults = ({
  globalSearchQuery,
  isSearching,
  searchResults,
  onNavigate,
  onClear,
}: {
  globalSearchQuery: string;
  isSearching: boolean;
  searchResults: SearchPayload;
  onNavigate: (path: string) => void;
  onClear: () => void;
}) => {
  const hasResults =
    searchResults.notes.length > 0 ||
    searchResults.communities.length > 0 ||
    searchResults.users.length > 0 ||
    searchResults.exam_papers.length > 0 ||
    searchResults.research_papers.length > 0;

  if (globalSearchQuery.length < 2) {
    return (
      <>
        <p className="px-3 py-1.5 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.16em]">
          Quick Access
        </p>
        {quickSearchSuggestions.map((item) => (
          <button
            key={item.path}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onNavigate(item.path);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors text-left group"
          >
            <item.icon className={`w-4 h-4 ${item.color} shrink-0`} />
            <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
              {item.label}
            </span>
          </button>
        ))}
      </>
    );
  }

  if (isSearching) {
    return (
      <div className="py-8 flex flex-col items-center justify-center gap-2">
        <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        <span className="text-xs text-[var(--text-muted)]">Searching workspace...</span>
      </div>
    );
  }

  if (!hasResults) {
    return (
      <div className="py-8 text-center">
        <Search className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-2" />
        <p className="text-[var(--text-muted)] text-xs">No results for</p>
        <p className="text-[var(--text-primary)] text-sm font-semibold mt-0.5">
          "{globalSearchQuery}"
        </p>
      </div>
    );
  }

  return (
    <>
      {searchResults.notes.length > 0 && (
        <div className="mb-1.5">
          <p className="px-3 py-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-[0.14em]">
            Notes
          </p>
          {searchResults.notes.map((n) => (
            <button
              key={n.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onNavigate('/app/notes');
                onClear();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-500/12 border border-amber-500/20 flex items-center justify-center shrink-0">
                <StickyNote className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-[var(--text-primary)] font-medium truncate block">
                  {n.title}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {n.folder_name || n.subject || 'Note'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {searchResults.exam_papers.length > 0 && (
        <div className="mb-1.5">
          <p className="px-3 py-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.14em]">
            Exam Papers
          </p>
          {searchResults.exam_papers.map((ep) => (
            <button
              key={ep.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onNavigate('/app/exam-prep');
                onClear();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-indigo-500/12 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-[var(--text-primary)] font-medium truncate block">
                  {ep.title || ep.course_name || 'Exam Paper'}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] truncate block">
                  {ep.course_code || ep.year || 'Exam Prep'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {searchResults.research_papers.length > 0 && (
        <div className="mb-1.5">
          <p className="px-3 py-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-[0.14em]">
            Research Papers
          </p>
          {searchResults.research_papers.map((rp) => (
            <button
              key={rp.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onNavigate(`/app/research/${rp.id}`);
                onClear();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-rose-500/12 border border-rose-500/20 flex items-center justify-center shrink-0">
                <FlaskConical className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-[var(--text-primary)] font-medium truncate block">
                  {rp.title}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] truncate block">
                  {rp.status || rp.domain || 'Research'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {searchResults.communities.length > 0 && (
        <div className="mb-1.5">
          <p className="px-3 py-1 text-[10px] font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-[0.14em]">
            Communities
          </p>
          {searchResults.communities.map((c) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onNavigate(`/app/communities/${c.id}`);
                onClear();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-cyan-500/12 border border-cyan-500/20 flex items-center justify-center shrink-0">
                <Users2 className="w-3.5 h-3.5 text-cyan-500" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-[var(--text-primary)] font-medium truncate block">
                  {c.name}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] capitalize">
                  {c.type || 'Community'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {searchResults.users.length > 0 && (
        <div className="mb-1">
          <p className="px-3 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.14em]">
            People
          </p>
          {searchResults.users.map((u) => (
            <button
              key={u.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onNavigate(`/app/profile/${u.id}`);
                onClear();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-500/20 flex items-center justify-center shrink-0 overflow-hidden">
                {u.avatar_url ? (
                  <img src={u.avatar_url} alt={u.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-3.5 h-3.5 text-emerald-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-[var(--text-primary)] font-medium truncate block">
                  {u.name}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] truncate block">
                  {u.institution || 'UniMind Scholar'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
};

export const TopBar = () => {
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const { theme, toggleTheme } = useTheme();
  const { leftContent, globalSearchQuery, setGlobalSearchQuery } = useTopBarContext();
  const location = useLocation();
  const navigate = useNavigate();
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const lastNotifFetchRef = useRef(0);

  const [searchResults, setSearchResults] = useState<SearchPayload>(emptySearch);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setShowNotifications(false);
  }, [location.pathname]);

  // ⌘K / Ctrl+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        desktopInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Debounced unified search via GET /api/search?q=...
  useEffect(() => {
    const q = (globalSearchQuery || '').trim();
    if (q.length < 2) {
      setSearchResults(emptySearch);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const token = localStorage.getItem('unimind_token');
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          headers,
          signal: controller.signal,
        });

        if (res.ok) {
          const data = await res.json();
          const bucket = data?.results || data || {};
          setSearchResults({
            notes: Array.isArray(bucket.notes) ? bucket.notes : [],
            communities: Array.isArray(bucket.communities) ? bucket.communities : [],
            users: Array.isArray(bucket.users) ? bucket.users : [],
            exam_papers: Array.isArray(bucket.exam_papers) ? bucket.exam_papers : [],
            research_papers: Array.isArray(bucket.research_papers) ? bucket.research_papers : [],
          });
        } else {
          setSearchResults(emptySearch);
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setSearchResults(emptySearch);
        }
      } finally {
        setIsSearching(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [globalSearchQuery]);

  const fetchNotifications = useCallback(async (force = false) => {
    if (!force && lastNotifFetchRef.current && Date.now() - lastNotifFetchRef.current < 15_000) {
      return;
    }
    try {
      const { data: { user } } = await turso.auth.getUser();
      if (!user) return;
      lastNotifFetchRef.current = Date.now();
      const { data: notifs } = await turso
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(15);
      if (Array.isArray(notifs)) setNotifications(notifs);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    fetchNotifications(true);
  }, [fetchNotifications]);

  const clearSearch = useCallback(() => {
    setGlobalSearchQuery('');
    setSearchResults(emptySearch);
  }, [setGlobalSearchQuery]);

  const handleNavigate = useCallback(
    (path: string) => {
      navigate(path);
      setSearchFocused(false);
      setMobileSearchOpen(false);
    },
    [navigate]
  );

  const getPageName = () => {
    const path = location.pathname;
    if (path.startsWith('/app/feed')) return 'UniFeed';
    if (path.startsWith('/app/notes')) return 'UniNote';
    if (path.startsWith('/app/ai')) return 'UniTutor';
    if (path.startsWith('/app/messages')) return 'UniChat';
    if (path.startsWith('/app/exam-prep')) return 'Exam Prep';
    if (path.startsWith('/app/analytics')) return 'Analytics';
    if (path.startsWith('/app/focus')) return 'Focus Studio';
    if (path.startsWith('/app/leaderboard')) return 'UniBoard';
    if (path.startsWith('/app/communities')) return 'UniGroup';
    if (path.startsWith('/app/planner')) return 'UniPlan';
    if (path.startsWith('/app/research')) return 'UniLab';
    if (path.startsWith('/app/admin')) return 'Admin Center';
    if (path.startsWith('/app/settings')) return 'Settings';
    if (path === '/app') return 'Dashboard';
    return 'UniMind';
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    try {
      await turso.from('notifications').update({ is_read: true }).eq('id', id);
      lastNotifFetchRef.current = 0;
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers,
      });
      if (res.ok) {
        lastNotifFetchRef.current = 0;
        toast.success('All notifications marked as read', { id: 'notif-read-toast' });
      }
    } catch {
      toast.error('Could not mark notifications as read', { id: 'notif-read-toast' });
    }
  };

  const clearAllNotifications = async () => {
    setNotifications([]);
    try {
      const { data: { user } } = await turso.auth.getUser();
      if (user) {
        await turso.from('notifications').delete().eq('user_id', user.id);
        lastNotifFetchRef.current = 0;
        toast.success('Notifications cleared', { id: 'notif-clear-toast' });
      }
    } catch {
      // ignore
    }
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
      case 'comment':
        return <MessageSquare className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
      case 'announcement':
        return <Megaphone className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'connection':
        return <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
      default:
        return <Bell className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />;
    }
  };

  return (
    <>
      {/* Floating Functional Layer — Liquid Glass allowed here only */}
      <header className="h-14 md:h-[60px] glass-floating flex items-center justify-between px-3 md:px-5 z-30 shrink-0 rounded-none md:rounded-2xl border-x-0 md:border-x border-t-0 md:border-t">
        {/* Left */}
        <div className="relative flex-1 max-w-xl min-w-0">
          {leftContent ? (
            leftContent
          ) : (
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                className="w-6 h-6 shrink-0"
                alt="UniMind logo"
              />
              <span className="text-sm md:text-[15px] font-semibold text-[var(--text-primary)] tracking-tight truncate">
                {getPageName()}
              </span>
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 md:gap-2 ml-2 shrink-0">
          {/* Mobile Search Button */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="Open search"
            className="sm:hidden w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] border border-transparent hover:border-[var(--border-subtle)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                const next = !showNotifications;
                setShowNotifications(next);
                if (next) fetchNotifications();
              }}
              aria-label={
                unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : 'Notifications'
              }
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] border border-transparent hover:border-[var(--border-subtle)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-[9px] font-bold text-white flex items-center justify-center leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute top-full right-0 mt-2 w-80 glass-floating border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      Notifications
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      aria-label="Close notifications"
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto custom-scrollbar">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                        You're all caught up
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          type="button"
                          key={n.id}
                          onClick={() => markAsRead(n.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-[var(--surface-2)]/70 transition-colors border-b border-[var(--border-subtle)] last:border-0 flex gap-3 ${
                            !n.is_read ? 'bg-primary/[0.06]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-center shrink-0 w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)]">
                            {getNotificationIcon(n.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-xs leading-snug truncate ${
                                  !n.is_read
                                    ? 'text-[var(--text-primary)] font-semibold'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                {n.title}
                              </p>
                              {!n.is_read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed mt-0.5 line-clamp-2">
                              {n.content}
                            </p>
                            <p className="text-[10px] text-[var(--text-muted)] mt-1">
                              {formatTime(n.created_at)}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="border-t border-[var(--border-subtle)] px-4 py-2.5 flex justify-between items-center bg-[var(--surface-2)]/40">
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium transition-colors"
                    >
                      Mark all read
                    </button>
                    <button
                      type="button"
                      onClick={clearAllNotifications}
                      className="text-[11px] text-primary hover:underline font-medium transition-colors"
                    >
                      Clear all
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop Search Bar */}
          <div className="hidden sm:block relative w-56 lg:w-72 ml-1">
            <div
              className={`flex items-center gap-2 h-9 px-3 rounded-xl border transition-colors ${
                searchFocused || globalSearchQuery
                  ? 'bg-[var(--surface-1)] border-primary/50'
                  : 'bg-[var(--surface-2)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Search
                className={`w-3.5 h-3.5 shrink-0 ${
                  searchFocused || globalSearchQuery
                    ? 'text-primary'
                    : 'text-[var(--text-muted)]'
                }`}
              />
              <input
                ref={desktopInputRef}
                type="text"
                name="global-search"
                aria-label="Global workspace search"
                autoComplete="off"
                placeholder="Search workspace..."
                value={globalSearchQuery ?? ''}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                className="flex-1 bg-transparent text-xs sm:text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none min-w-0"
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              />
              {globalSearchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    clearSearch();
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded hover:bg-[var(--surface-2)] shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <div className="hidden lg:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[var(--surface-1)] border border-[var(--border-subtle)] shrink-0">
                  <Command className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                  <span className="text-[10px] text-[var(--text-muted)] font-medium">K</span>
                </div>
              )}
            </div>

            {/* Search Dropdown */}
            <AnimatePresence>
              {searchFocused && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute top-full right-0 mt-2 w-80 lg:w-96 glass-floating border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="p-2 max-h-[65vh] overflow-y-auto custom-scrollbar">
                    <SearchResults
                      globalSearchQuery={globalSearchQuery}
                      isSearching={isSearching}
                      searchResults={searchResults}
                      onNavigate={handleNavigate}
                      onClear={clearSearch}
                    />
                  </div>
                  <div className="border-t border-[var(--border-subtle)] px-4 py-2 flex items-center gap-2 bg-[var(--surface-2)]/40">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Unified search across notes, exams, research & people
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile Search Modal */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm sm:hidden"
            onClick={() => setMobileSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute top-14 left-3 right-3 glass-floating border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-2 p-2.5 border-b border-[var(--border-subtle)]">
                <div className="flex-1 flex items-center gap-2.5 h-10 px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)]">
                  <Search className="w-4 h-4 text-primary shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    aria-label="Search workspace"
                    placeholder="Search notes, exams, people..."
                    value={globalSearchQuery ?? ''}
                    onChange={(e) => setGlobalSearchQuery(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none min-w-0"
                  />
                  {globalSearchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onMouseDown={() => clearSearch()}
                      className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-[var(--surface-1)]"
                    >
                      <X className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => {
                    setMobileSearchOpen(false);
                    clearSearch();
                  }}
                  className="w-10 h-10 flex items-center justify-center shrink-0 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-2 max-h-[55vh] overflow-y-auto custom-scrollbar">
                <SearchResults
                  globalSearchQuery={globalSearchQuery}
                  isSearching={isSearching}
                  searchResults={searchResults}
                  onNavigate={handleNavigate}
                  onClear={() => {
                    clearSearch();
                    setMobileSearchOpen(false);
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
