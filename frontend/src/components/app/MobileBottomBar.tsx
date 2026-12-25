import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import {
  LayoutDashboard,
  Newspaper,
  StickyNote,
  Bot,
  MessageCircle,
  MoreHorizontal,
  Users,
  CalendarDays,
  FlaskConical,
  Trophy,
  Settings,
  LogOut,
  X,
  ShieldCheck,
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

const primaryNav: NavItem[] = [
  { icon: LayoutDashboard, label: 'Home', path: '/app', color: 'text-primary' },
  { icon: Newspaper, label: 'Feed', path: '/app/feed', color: 'text-blue-500 dark:text-blue-400' },
  { icon: StickyNote, label: 'Notes', path: '/app/notes', color: 'text-amber-600 dark:text-amber-400' },
  { icon: Bot, label: 'Tutor', path: '/app/ai', color: 'text-purple-600 dark:text-purple-400' },
  { icon: MessageCircle, label: 'Chat', path: '/app/messages', color: 'text-cyan-600 dark:text-cyan-400' },
];

const moreNav: NavItem[] = [
  { icon: GraduationCap, label: 'Exam Prep', path: '/app/exam-prep', color: 'text-indigo-500' },
  { icon: BarChart3, label: 'Analytics', path: '/app/analytics', color: 'text-sky-500' },
  { icon: Timer, label: 'Focus', path: '/app/focus', color: 'text-teal-500' },
  { icon: Trophy, label: 'Ranks', path: '/app/leaderboard', color: 'text-yellow-500' },
  { icon: Users, label: 'Groups', path: '/app/communities', color: 'text-emerald-500' },
  { icon: CalendarDays, label: 'Planner', path: '/app/planner', color: 'text-orange-500' },
  { icon: FlaskConical, label: 'Research', path: '/app/research', color: 'text-rose-500' },
  { icon: Settings, label: 'Settings', path: '/app/settings', color: 'text-[var(--text-secondary)]' },
];

export const MobileBottomBar = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await turso.auth.getUser();
      if (!user) return;
      let role = user.user_metadata?.role || '';
      try {
        const { data } = await turso.from('users').select('role').eq('id', user.id).single();
        if (data?.role) role = data.role;
      } catch {
        // fallback to metadata
      }
      setIsAdmin(String(role).toLowerCase() === 'admin');
    };
    checkAdmin();
  }, []);

  const isActive = (path: string) => {
    if (path === '/app') return location.pathname === '/app';
    return location.pathname.startsWith(path);
  };

  const isMoreActive =
    moreNav.some((item) => isActive(item.path)) || (isAdmin && isActive('/app/admin'));

  return (
    <>
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm z-[90] md:hidden"
              onClick={() => setMoreOpen(false)}
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 340 }}
              className="fixed bottom-0 left-0 right-0 z-[95] md:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="More navigation links"
            >
              <div className="bg-[var(--surface-1)] border-t border-[var(--border-strong)] rounded-t-3xl shadow-2xl pb-[env(safe-area-inset-bottom)]">
                <div className="flex items-center justify-between px-5 pt-3.5 pb-2">
                  <div className="w-9 h-1 rounded-full bg-[var(--border-strong)]" />
                  <button
                    type="button"
                    onClick={() => setMoreOpen(false)}
                    aria-label="Close navigation menu"
                    className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="px-4 pb-5 grid grid-cols-3 gap-2">
                  {moreNav.map((item) => {
                    const active = isActive(item.path);
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMoreOpen(false)}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border transition-colors ${
                          active
                            ? 'bg-[var(--surface-2)] border-[var(--border-strong)]'
                            : 'bg-[var(--surface-0)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <item.icon
                          className={`w-5 h-5 ${active ? item.color || 'text-primary' : 'text-[var(--text-muted)]'}`}
                          strokeWidth={active ? 2.2 : 1.8}
                        />
                        <span
                          className={`text-[11px] font-medium ${
                            active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </NavLink>
                    );
                  })}

                  {isAdmin && (
                    <NavLink
                      to="/app/admin"
                      onClick={() => setMoreOpen(false)}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border transition-colors ${
                        isActive('/app/admin')
                          ? 'bg-[var(--surface-2)] border-[var(--border-strong)]'
                          : 'bg-[var(--surface-0)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <ShieldCheck
                        className={`w-5 h-5 ${
                          isActive('/app/admin') ? 'text-rose-500' : 'text-[var(--text-muted)]'
                        }`}
                        strokeWidth={isActive('/app/admin') ? 2.2 : 1.8}
                      />
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                        Admin
                      </span>
                    </NavLink>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      setMoreOpen(false);
                      await turso.auth.signOut();
                      window.location.href = '/auth.html';
                    }}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  >
                    <LogOut className="w-5 h-5" strokeWidth={1.8} />
                    <span className="text-[11px] font-medium">Logout</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-[80] md:hidden"
      >
        <div className="glass-floating border-b-0 border-x-0 rounded-t-2xl pb-[max(env(safe-area-inset-bottom),6px)]">
          <div className="flex items-center justify-around h-13 py-1 px-1">
            {primaryNav.map((item) => {
              const active = isActive(item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/app'}
                  state={item.path === '/app/ai' ? { newChat: Date.now() } : undefined}
                  aria-label={item.label}
                  className="flex-1 flex flex-col items-center justify-center gap-0.5 py-1 relative"
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-nav-indicator"
                      className="absolute -top-1 w-6 h-0.5 rounded-full bg-primary"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    />
                  )}
                  <item.icon
                    className={`w-[18px] h-[18px] ${
                      active ? item.color || 'text-primary' : 'text-[var(--text-muted)]'
                    }`}
                    strokeWidth={active ? 2.2 : 1.7}
                  />
                  <span
                    className={`text-[10px] font-medium ${
                      active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label="Open more navigation options"
              aria-expanded={moreOpen}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 py-1 relative"
            >
              {isMoreActive && !moreOpen && (
                <span className="absolute -top-1 w-6 h-0.5 rounded-full bg-primary" />
              )}
              <MoreHorizontal
                className={`w-[18px] h-[18px] ${
                  isMoreActive || moreOpen ? 'text-primary' : 'text-[var(--text-muted)]'
                }`}
                strokeWidth={isMoreActive || moreOpen ? 2.2 : 1.7}
              />
              <span
                className={`text-[10px] font-medium ${
                  isMoreActive || moreOpen ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                More
              </span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};
