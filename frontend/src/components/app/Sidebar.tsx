import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import {
  LayoutDashboard,
  Newspaper,
  StickyNote,
  Bot,
  Users,
  MessageCircle,
  CalendarDays,
  FlaskConical,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ShieldCheck,
  Trophy,
  GraduationCap,
  BarChart3,
  Timer,
} from 'lucide-react';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  color?: string;
}

const mainNav: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/app', color: 'text-primary' },
  { icon: Newspaper, label: 'Feed', path: '/app/feed', color: 'text-blue-500 dark:text-blue-400' },
  { icon: StickyNote, label: 'Notes', path: '/app/notes', color: 'text-amber-600 dark:text-amber-400' },
  { icon: Bot, label: 'AI Tutor', path: '/app/ai', color: 'text-purple-600 dark:text-purple-400' },
  { icon: Users, label: 'Communities', path: '/app/communities', color: 'text-emerald-600 dark:text-emerald-400' },
  { icon: MessageCircle, label: 'Messages', path: '/app/messages', color: 'text-cyan-600 dark:text-cyan-400' },
];

const intelligenceNav: NavItem[] = [
  { icon: GraduationCap, label: 'Exam Prep', path: '/app/exam-prep', color: 'text-indigo-600 dark:text-indigo-400' },
  { icon: BarChart3, label: 'Analytics', path: '/app/analytics', color: 'text-sky-600 dark:text-sky-400' },
  { icon: Timer, label: 'Focus Studio', path: '/app/focus', color: 'text-teal-600 dark:text-teal-400' },
  { icon: CalendarDays, label: 'Planner', path: '/app/planner', color: 'text-orange-600 dark:text-orange-400' },
  { icon: FlaskConical, label: 'Research', path: '/app/research', color: 'text-rose-600 dark:text-rose-400' },
  { icon: Trophy, label: 'Leaderboard', path: '/app/leaderboard', color: 'text-yellow-600 dark:text-yellow-400' },
];

const adminNav: NavItem[] = [
  { icon: ShieldCheck, label: 'Admin Center', path: '/app/admin', color: 'text-rose-600 dark:text-rose-400' },
];

const bottomNav: NavItem[] = [
  { icon: Settings, label: 'Settings', path: '/app/settings', color: 'text-[var(--text-secondary)]' },
];

const SIDEBAR_STORAGE_KEY = 'unimind-sidebar-collapsed';

export const Sidebar = () => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [userName, setUserName] = useState('Scholar');
  const [userInitial, setUserInitial] = useState('S');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '[' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setCollapsed((c) => !c);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await turso.auth.getUser();
      if (user) {
        let profileData: any = null;
        try {
          const { data } = await turso
            .from('users')
            .select('name, avatar_url, role')
            .eq('id', user.id)
            .single();
          profileData = data;
        } catch {
          // fallback to metadata
        }
        const name = profileData?.name || user.user_metadata?.name || 'Scholar';
        const role = profileData?.role || user.user_metadata?.role || '';
        setUserName(name);
        setUserInitial(name[0]?.toUpperCase() || 'S');
        setAvatarUrl(profileData?.avatar_url || '');
        setIsAdmin(String(role).toLowerCase() === 'admin');
      }
    };
    fetchUser();
    window.addEventListener('profile-updated', fetchUser);
    return () => window.removeEventListener('profile-updated', fetchUser);
  }, []);

  const isActive = (path: string) => {
    if (path === '/app') return location.pathname === '/app';
    return location.pathname.startsWith(path);
  };

  const renderGroup = (label: string, items: NavItem[]) => (
    <div className="space-y-1">
      {!collapsed && (
        <p className="px-3 pt-2 pb-1 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.16em]">
          {label}
        </p>
      )}
      {items.map((item) => {
        const active = isActive(item.path);
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/app'}
            state={item.path === '/app/ai' ? { newChat: Date.now() } : undefined}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            className="block outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
          >
            <div
              className={`relative flex items-center gap-3 px-3 py-2 rounded-xl transition-colors duration-150 cursor-pointer group ${
                collapsed ? 'justify-center px-2' : ''
              } ${
                active
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)]/70'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[var(--surface-2)] border border-[var(--border-strong)]"
                  aria-hidden="true"
                />
              )}

              {active && (
                <motion.span
                  layoutId="sidebar-active-bar"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-primary"
                  aria-hidden="true"
                />
              )}

              <item.icon
                className={`relative z-10 shrink-0 transition-colors ${
                  active
                    ? item.color || 'text-primary'
                    : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                }`}
                style={{ width: 17, height: 17 }}
                strokeWidth={active ? 2.2 : 1.8}
              />

              {!collapsed && (
                <span className={`relative z-10 text-[13px] truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
              )}
            </div>
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <aside
      aria-label="Primary navigation"
      style={{ width: collapsed ? 72 : 232 }}
      className="h-[calc(100dvh-1.75rem)] flex flex-col bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl select-none overflow-hidden transition-[width] duration-200 ease-out shrink-0"
    >
      {/* Brand Header */}
      <div
        className={`h-[60px] flex items-center border-b border-[var(--border-subtle)] shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-3'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            title={collapsed ? userName : undefined}
            className="relative w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden shrink-0"
          >
            {avatarUrl ? (
              <img src={avatarUrl} className="w-full h-full object-cover" alt={userName} />
            ) : (
              <span className="text-[var(--text-primary)] font-bold text-sm">{userInitial}</span>
            )}
          </div>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.15 }}
                className="min-w-0"
              >
                <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate block leading-tight">
                  {userName}
                </span>
                <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-[0.14em] leading-none mt-1">
                  Academic OS
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar ([)"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] border border-transparent hover:border-[var(--border-subtle)] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dedicated Expand Button when collapsed (outside scroll/clip) */}
      {collapsed && (
        <div className="px-2 pt-2.5 pb-1 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar ([)"
            className="w-10 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-strong)] hover:border-primary/50 hover:text-primary text-[var(--text-secondary)] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Sections */}
      <nav className="flex-1 py-3 px-2.5 space-y-3 overflow-y-auto overflow-x-hidden scrollbar-none">
        {renderGroup('Main', mainNav)}
        <div className="h-px bg-[var(--border-subtle)] mx-2" />
        {renderGroup('Study & AI', intelligenceNav)}
        {isAdmin && (
          <>
            <div className="h-px bg-[var(--border-subtle)] mx-2" />
            {renderGroup('Admin', adminNav)}
          </>
        )}
      </nav>

      {/* Bottom section */}
      <div className="p-2.5 border-t border-[var(--border-subtle)] space-y-1 shrink-0">
        {bottomNav.map((item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                collapsed ? 'justify-center px-2' : ''
              } ${
                active
                  ? 'bg-[var(--surface-2)] border border-[var(--border-strong)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)]/70 border border-transparent font-medium'
              }`}
            >
              <item.icon style={{ width: 17, height: 17 }} strokeWidth={active ? 2.2 : 1.8} />
              {!collapsed && <span className="text-[13px] truncate">{item.label}</span>}
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={async () => {
            await turso.auth.signOut();
            window.location.href = '/auth.html';
          }}
          title={collapsed ? 'Log out' : undefined}
          aria-label="Log out"
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors duration-150 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut style={{ width: 17, height: 17 }} strokeWidth={1.8} />
          {!collapsed && <span className="text-[13px] truncate">Logout</span>}
        </button>
      </div>
    </aside>
  );
};
