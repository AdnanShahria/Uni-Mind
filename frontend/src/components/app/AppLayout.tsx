import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Megaphone, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileBottomBar } from './MobileBottomBar';
import { TopBarProvider, useTopBarContext } from '../../contexts/TopBarContext';

interface Announcement {
  id: string;
  title?: string;
  message?: string;
  content?: string;
  severity?: 'info' | 'success' | 'warning' | 'danger' | string;
}

const DISMISSED_KEY = 'unimind_dismissed_announcements';
const ANNOUNCEMENTS_CACHE_TTL = 60_000; // 60 seconds
let announcementsCache: { data: Announcement[]; ts: number } | null = null;

const getDismissedIds = (): string[] => {
  try {
    const raw = sessionStorage.getItem(DISMISSED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const severityStyles: Record<
  string,
  { wrap: string; icon: React.ReactNode; label: string }
> = {
  info: {
    wrap: 'bg-primary/10 border-primary/25 text-[var(--text-primary)]',
    icon: <Megaphone className="w-4 h-4 text-primary shrink-0" />,
    label: 'Announcement',
  },
  success: {
    wrap: 'bg-emerald-500/10 border-emerald-500/25 text-[var(--text-primary)]',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />,
    label: 'Update',
  },
  warning: {
    wrap: 'bg-amber-500/10 border-amber-500/30 text-[var(--text-primary)]',
    icon: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />,
    label: 'Notice',
  },
  danger: {
    wrap: 'bg-rose-500/10 border-rose-500/30 text-[var(--text-primary)]',
    icon: <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />,
    label: 'Alert',
  },
};

const AppLayoutInner = () => {
  const { isAppFullScreen } = useTopBarContext();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>(getDismissedIds);

  useEffect(() => {
    let active = true;
    const fetchAnnouncements = async (force = false) => {
      if (!force && announcementsCache && Date.now() - announcementsCache.ts < ANNOUNCEMENTS_CACHE_TTL) {
        if (active) setAnnouncements(announcementsCache.data);
        return;
      }
      try {
        const token = localStorage.getItem('unimind_token');
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch('/api/announcements/active', { headers });
        if (!res.ok) return;
        const json = await res.json();
        const list: Announcement[] = Array.isArray(json)
          ? json
          : Array.isArray(json?.announcements)
            ? json.announcements
            : Array.isArray(json?.data)
              ? json.data
              : json?.id
                ? [json]
                : [];
        announcementsCache = { data: list, ts: Date.now() };
        if (active) setAnnouncements(list);
      } catch {
        // Silently ignore if endpoint unavailable
      }
    };
    fetchAnnouncements();

    const handleRefresh = () => {
      announcementsCache = null;
      fetchAnnouncements(true);
    };
    window.addEventListener('unimind:announcements-updated', handleRefresh);

    return () => {
      active = false;
      window.removeEventListener('unimind:announcements-updated', handleRefresh);
    };
  }, []);

  const dismissAnnouncement = (id: string) => {
    const next = Array.from(new Set([...dismissedIds, id]));
    setDismissedIds(next);
    try {
      sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const visibleAnnouncements = announcements.filter(
    (a) => a && a.id && !dismissedIds.includes(String(a.id))
  );

  return (
    <div
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
      className={`flex h-[100dvh] bg-[var(--surface-0)] text-[var(--text-primary)] overflow-hidden font-poppins selection:bg-primary/25 transition-colors duration-200 ${
        isAppFullScreen ? 'p-0 gap-0' : 'p-0 gap-0 md:p-3.5 md:gap-3.5'
      }`}
    >
      {/* Calm static ambient lighting — zero animating blobs */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-grid-pattern z-0 opacity-[0.22] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 40% at 15% 0%, rgba(var(--color-primary-rgb), 0.07), transparent 65%), radial-gradient(ellipse 50% 40% at 90% 95%, rgba(139, 92, 246, 0.06), transparent 65%)',
        }}
      />

      {/* Sidebar — Desktop Only */}
      {!isAppFullScreen && (
        <div className="hidden md:block relative z-20">
          <Sidebar />
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 relative z-10 ${
          isAppFullScreen ? 'gap-0' : 'gap-0 md:gap-3.5'
        }`}
      >
        {!isAppFullScreen && <TopBar />}

        {/* Scrollable Content Surface — no backdrop-blur inside scrolling layer */}
        <main
          className={`flex-1 flex flex-col overflow-y-auto overflow-x-hidden bg-[var(--surface-1)] relative transition-colors duration-200 pb-[calc(3.25rem+env(safe-area-inset-bottom)+0.5rem)] md:pb-0 ${
            isAppFullScreen
              ? 'rounded-none border-0 shadow-none'
              : 'rounded-none md:rounded-2xl border-0 md:border md:border-[var(--border-subtle)]'
          }`}
        >
          {/* Live System Announcement Banner */}
          {!isAppFullScreen && visibleAnnouncements.length > 0 && (
            <div className="px-3 pt-3 md:px-4 md:pt-4 space-y-2 shrink-0">
              {visibleAnnouncements.slice(0, 2).map((item) => {
                const sev = severityStyles[item.severity || 'info'] || severityStyles.info;
                const body = item.message || item.content || '';
                return (
                  <div
                    key={item.id}
                    role="status"
                    className={`flex items-start sm:items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs sm:text-[13px] td-fade-up ${sev.wrap}`}
                  >
                    <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                      <span className="mt-0.5 sm:mt-0">{sev.icon}</span>
                      <div className="min-w-0">
                        {item.title && (
                          <span className="font-semibold mr-1.5">{item.title}</span>
                        )}
                        <span className="text-[var(--text-secondary)]">{body}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissAnnouncement(String(item.id))}
                      aria-label={`Dismiss ${sev.label.toLowerCase()}`}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Bar — Mobile Only */}
      {!isAppFullScreen && <MobileBottomBar />}
    </div>
  );
};

export const AppLayout = () => {
  return (
    <TopBarProvider>
      <AppLayoutInner />
    </TopBarProvider>
  );
};
