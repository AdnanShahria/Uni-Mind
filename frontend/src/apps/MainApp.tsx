import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';

// Layout & Primitives
import { AppLayout } from '../components/app/AppLayout';
import { SkeletonLoader } from '../components/base/SkeletonLoader';
import { ThemeProvider } from '../contexts/ThemeContext';

// Primary landing route (eager for instant first paint)
import { DashboardPage } from '../pages/dashboard/DashboardPage';

// Lazy-loaded pages
const FeedPage = lazy(() => import('../pages/FeedPage').then((m) => ({ default: m.FeedPage })));
const NotesPage = lazy(() => import('../pages/notes/NotesPage').then((m) => ({ default: m.NotesPage })));
const AITutorPage = lazy(() => import('../pages/ai-tutor/AITutorPage').then((m) => ({ default: m.AITutorPage })));
const CommunitiesPage = lazy(() => import('../pages/communities/CommunitiesPage').then((m) => ({ default: m.CommunitiesPage })));
const CommunityDetailPage = lazy(() => import('../pages/communities/CommunityDetailPage').then((m) => ({ default: m.CommunityDetailPage })));
const MessagesPage = lazy(() => import('../pages/messages/MessagesPage').then((m) => ({ default: m.MessagesPage })));
const PlannerPage = lazy(() => import('../pages/planner/PlannerPage').then((m) => ({ default: m.PlannerPage })));
const ResearchPage = lazy(() => import('../pages/research/ResearchPage').then((m) => ({ default: m.ResearchPage })));
const ResearchDetailPage = lazy(() => import('../pages/research/ResearchDetailPage').then((m) => ({ default: m.ResearchDetailPage })));
const ResearchAuditPage = lazy(() => import('../pages/research/ResearchAuditPage').then((m) => ({ default: m.ResearchAuditPage })));
const PaperWritingStudio = lazy(() => import('../pages/research/PaperWritingStudio').then((m) => ({ default: m.PaperWritingStudio })));
const LeaderboardPage = lazy(() => import('../pages/leaderboard/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })));
const AdminPanel = lazy(() => import('../pages/admin/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));

// New Uni-Mind v2.0 Intelligence Modules
const ExamPrepPage = lazy(() => import('../pages/exam-prep/ExamPrepPage').then((m) => ({ default: m.ExamPrepPage })));
const AnalyticsPage = lazy(() => import('../pages/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const FocusStudioPage = lazy(() => import('../pages/focus/FocusStudioPage').then((m) => ({ default: m.FocusStudioPage })));

// Settings Pages (lazy-loaded)
const SettingsPage = lazy(() => import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const ProfileSettingsPage = lazy(() => import('../pages/settings/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage })));
const EmailSettingsPage = lazy(() => import('../pages/settings/EmailSettingsPage').then((m) => ({ default: m.EmailSettingsPage })));
const PasswordSettingsPage = lazy(() => import('../pages/settings/PasswordSettingsPage').then((m) => ({ default: m.PasswordSettingsPage })));
const ApiKeysPage = lazy(() => import('../pages/settings/ApiKeysPage').then((m) => ({ default: m.ApiKeysPage })));
const AppearanceSettingsPage = lazy(() => import('../pages/settings/AppearanceSettingsPage').then((m) => ({ default: m.AppearanceSettingsPage })));
const NotificationsSettingsPage = lazy(() => import('../pages/settings/NotificationsSettingsPage').then((m) => ({ default: m.NotificationsSettingsPage })));
const LanguageSettingsPage = lazy(() => import('../pages/settings/LanguageSettingsPage').then((m) => ({ default: m.LanguageSettingsPage })));
const AccessibilitySettingsPage = lazy(() => import('../pages/settings/AccessibilitySettingsPage').then((m) => ({ default: m.AccessibilitySettingsPage })));
const DataManagementPage = lazy(() => import('../pages/settings/DataManagementPage').then((m) => ({ default: m.DataManagementPage })));
const StorageUsagePage = lazy(() => import('../pages/settings/StorageUsagePage').then((m) => ({ default: m.StorageUsagePage })));
const PrivacySettingsPage = lazy(() => import('../pages/settings/PrivacySettingsPage').then((m) => ({ default: m.PrivacySettingsPage })));
const PreferencesHubPage = lazy(() => import('../pages/settings/PreferencesHubPage').then((m) => ({ default: m.PreferencesHubPage })));
const DataStorageHubPage = lazy(() => import('../pages/settings/DataStorageHubPage').then((m) => ({ default: m.DataStorageHubPage })));
const MyPostsPage = lazy(() => import('../pages/settings/MyPostsPage').then((m) => ({ default: m.MyPostsPage })));
const MyLikesPage = lazy(() => import('../pages/settings/MyLikesPage').then((m) => ({ default: m.MyLikesPage })));
const MyCommentsPage = lazy(() => import('../pages/settings/MyCommentsPage').then((m) => ({ default: m.MyCommentsPage })));
const MySharesPage = lazy(() => import('../pages/settings/MySharesPage').then((m) => ({ default: m.MySharesPage })));

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('unimind_token'));
    } catch {
      return false;
    }
  });
  const redirectingRef = useRef(false);

  useEffect(() => {
    const clearAndRedirect = () => {
      if (redirectingRef.current) return;
      redirectingRef.current = true;
      try {
        localStorage.removeItem('unimind_token');
        localStorage.removeItem('unimind_user');
      } catch {
        // ignore storage errors
      }
      setAuthorized(false);
      window.location.replace('/auth.html?tab=login');
    };

    let token: string | null = null;
    try {
      token = localStorage.getItem('unimind_token');
    } catch {
      token = null;
    }

    if (!token) {
      clearAndRedirect();
      return;
    }

    setAuthorized(true);

    const controller = new AbortController();
    fetch('/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((res) => {
        if (res.status === 401) {
          clearAndRedirect();
        }
      })
      .catch(() => {
        // Fail softly on network/transient errors so offline users aren't kicked out
      });

    const onUnauthorized = () => clearAndRedirect();
    window.addEventListener('unimind:unauthorized', onUnauthorized);

    return () => {
      controller.abort();
      window.removeEventListener('unimind:unauthorized', onUnauthorized);
    };
  }, []);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[var(--surface-0)] flex items-center justify-center p-6">
        <SkeletonLoader variant="page" lines={3} />
      </div>
    );
  }

  return <>{children}</>;
}

const PageSuspense = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<SkeletonLoader variant="page" />}>{children}</Suspense>
);

function MainApp() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'var(--surface-1)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            },
          }}
        />
        <AuthGuard>
          <BrowserRouter>
            <Routes>
              <Route path="/app" element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="feed" element={<PageSuspense><FeedPage /></PageSuspense>} />
                <Route path="notes" element={<PageSuspense><NotesPage /></PageSuspense>} />
                <Route path="ai" element={<PageSuspense><AITutorPage /></PageSuspense>} />
                <Route path="communities" element={<PageSuspense><CommunitiesPage /></PageSuspense>} />
                <Route path="communities/:id" element={<PageSuspense><CommunityDetailPage /></PageSuspense>} />
                <Route path="messages" element={<PageSuspense><MessagesPage /></PageSuspense>} />
                <Route path="messeges" element={<Navigate to="messages" replace />} />
                <Route path="exam-prep" element={<PageSuspense><ExamPrepPage /></PageSuspense>} />
                <Route path="analytics" element={<PageSuspense><AnalyticsPage /></PageSuspense>} />
                <Route path="focus" element={<PageSuspense><FocusStudioPage /></PageSuspense>} />
                <Route path="planner" element={<PageSuspense><PlannerPage /></PageSuspense>} />
                <Route path="research" element={<PageSuspense><ResearchPage /></PageSuspense>} />
                <Route path="research/:id" element={<PageSuspense><ResearchDetailPage /></PageSuspense>} />
                <Route path="research/:id/audit" element={<PageSuspense><ResearchAuditPage /></PageSuspense>} />
                <Route path="research/:id/write" element={<PageSuspense><PaperWritingStudio /></PageSuspense>} />
                <Route path="leaderboard" element={<PageSuspense><LeaderboardPage /></PageSuspense>} />
                <Route path="admin" element={<PageSuspense><AdminPanel /></PageSuspense>} />
                <Route path="settings">
                  <Route index element={<PageSuspense><SettingsPage /></PageSuspense>} />
                  <Route path="profile" element={<PageSuspense><ProfileSettingsPage /></PageSuspense>} />
                  <Route path="email" element={<PageSuspense><EmailSettingsPage /></PageSuspense>} />
                  <Route path="password" element={<PageSuspense><PasswordSettingsPage /></PageSuspense>} />
                  <Route path="api-keys" element={<PageSuspense><ApiKeysPage /></PageSuspense>} />
                  <Route path="appearance" element={<PageSuspense><AppearanceSettingsPage /></PageSuspense>} />
                  <Route path="notifications" element={<PageSuspense><NotificationsSettingsPage /></PageSuspense>} />
                  <Route path="language" element={<PageSuspense><LanguageSettingsPage /></PageSuspense>} />
                  <Route path="accessibility" element={<PageSuspense><AccessibilitySettingsPage /></PageSuspense>} />
                  <Route path="data" element={<PageSuspense><DataManagementPage /></PageSuspense>} />
                  <Route path="storage" element={<PageSuspense><StorageUsagePage /></PageSuspense>} />
                  <Route path="privacy" element={<PageSuspense><PrivacySettingsPage /></PageSuspense>} />
                  <Route path="preferences" element={<PageSuspense><PreferencesHubPage /></PageSuspense>} />
                  <Route path="data-storage" element={<PageSuspense><DataStorageHubPage /></PageSuspense>} />
                  <Route path="my-posts" element={<PageSuspense><MyPostsPage /></PageSuspense>} />
                  <Route path="my-likes" element={<PageSuspense><MyLikesPage /></PageSuspense>} />
                  <Route path="my-comments" element={<PageSuspense><MyCommentsPage /></PageSuspense>} />
                  <Route path="my-shares" element={<PageSuspense><MySharesPage /></PageSuspense>} />
                </Route>
                <Route path="profile/:id" element={<PageSuspense><ProfilePage /></PageSuspense>} />
              </Route>
              <Route path="/app.html/*" element={<Navigate to="/app" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthGuard>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default MainApp;
