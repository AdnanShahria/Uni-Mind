import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  LayoutDashboard,
  Users,
  Flag,
  GraduationCap,
  Megaphone,
  ScrollText,
  Search,
  RefreshCw,
  Check,
  X,
  Plus,
  Trash2,
  BookOpen,
  FileText,
  Clock,
  Activity,
  BadgeCheck,
  Ban,
  CheckCircle2,
  AlertTriangle,
  School,
  ArrowRight,
  Mail,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { turso } from '../../utils/tursoClient';
import { authHeaders } from '../../utils/aiClient';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { LiquidToggle } from '../../components/libraries/bencho/LiquidToggle';
import { MetricCard } from '../../components/base/MetricCard';
import { DataTable } from '../../components/base/DataTable';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

type AdminTab =
  | 'overview'
  | 'users'
  | 'moderation'
  | 'registry'
  | 'announcements'
  | 'audit';

const ROLE_OPTIONS = [
  'Undergraduate',
  'Graduate / PhD',
  'Researcher',
  'Professor',
  'admin',
];

const parseRegistryValue = (val: string | null | undefined) => {
  if (!val) return { value: '', university: null as string | null };
  if (val.includes(' | University: ')) {
    const [value, uni] = val.split(' | University: ');
    return { value, university: uni };
  }
  return { value: val, university: null as string | null };
};

const formatDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const AdminPanel = () => {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [userRole, setUserRole] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Overview
  const [overview, setOverview] = useState<any>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  // Users
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');

  // Moderation
  const [reports, setReports] = useState<any[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportStatusFilter, setReportStatusFilter] = useState<'pending' | 'resolved' | 'dismissed'>('pending');

  // Registry
  const [requests, setRequests] = useState<any[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [registryFilter, setRegistryFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [registryQuery, setRegistryQuery] = useState('');
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);

  // Announcements
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    message: '',
    severity: 'info',
    target_institution: '',
  });
  const [isCreatingAnnouncement, setIsCreatingAnnouncement] = useState(false);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const fetchOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { headers: authHeaders() });
      if (res.status === 401 || res.status === 403) {
        setIsAdmin(false);
        return false;
      }
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setOverview(json.data);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams();
      if (userQuery.trim()) params.set('q', userQuery.trim());
      if (userRoleFilter) params.set('role', userRoleFilter);
      if (userStatusFilter) params.set('status', userStatusFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`, { headers: authHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load users');
      setUsers(json.data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  }, [userQuery, userRoleFilter, userStatusFilter]);

  const fetchModeration = useCallback(async () => {
    setReportsLoading(true);
    try {
      const res = await fetch(`/api/admin/moderation?status=${reportStatusFilter}`, {
        headers: authHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load moderation queue');
      setReports(json.data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load moderation queue');
    } finally {
      setReportsLoading(false);
    }
  }, [reportStatusFilter]);

  const fetchRegistry = useCallback(async () => {
    setRequestsLoading(true);
    try {
      const { data, error } = await turso
        .from('metadata_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      setRequests(data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load registry requests');
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  const fetchAnnouncements = useCallback(async () => {
    setAnnouncementsLoading(true);
    try {
      const res = await fetch('/api/admin/announcements', { headers: authHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load announcements');
      setAnnouncements(json.data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load announcements');
    } finally {
      setAnnouncementsLoading(false);
    }
  }, []);

  const fetchAuditLogs = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await fetch('/api/admin/audit-logs?limit=50', { headers: authHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to load audit logs');
      setAuditLogs(json.data || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load audit logs');
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const { data: { user } } = await turso.auth.getUser();
        if (!user) {
          setIsAdmin(false);
          return;
        }
        let detectedRole = user.user_metadata?.role || '';
        const meRes = await fetch('/auth/me', { headers: authHeaders() }).catch(() => null);
        if (meRes && meRes.ok) {
          const meJson = await meRes.json().catch(() => ({}));
          detectedRole = meJson?.user?.role || meJson?.data?.role || detectedRole;
        } else {
          const { data: profile } = await turso.from('users').select('role').eq('id', user.id).single();
          detectedRole = profile?.role || detectedRole;
        }
        setUserRole(detectedRole);

        if (String(detectedRole).toLowerCase() === 'admin') {
          setIsAdmin(true);
          await fetchOverview();
        } else {
          setIsAdmin(false);
        }
      } catch {
        setIsAdmin(false);
      }
    };
    checkAccess();
  }, [fetchOverview]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === 'overview') fetchOverview();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'moderation') fetchModeration();
    if (activeTab === 'registry') fetchRegistry();
    if (activeTab === 'announcements') fetchAnnouncements();
    if (activeTab === 'audit') fetchAuditLogs();
  }, [
    isAdmin,
    activeTab,
    fetchOverview,
    fetchUsers,
    fetchModeration,
    fetchRegistry,
    fetchAnnouncements,
    fetchAuditLogs,
  ]);

  // Handlers
  const handleUpdateUser = async (
    id: string,
    patch: { role?: string; status?: string; verified_educator?: boolean | number }
  ) => {
    const prev = [...users];
    setUsers((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ id, ...patch }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Failed to update user');
      toast.success('User updated');
      fetchOverview();
    } catch (err: any) {
      setUsers(prev);
      toast.error(err.message || 'Update failed');
    }
  };

  const handleModerate = async (
    id: string,
    action: 'dismiss' | 'resolve' | 'remove_content'
  ) => {
    const prev = [...reports];
    setReports((list) => list.filter((r) => r.id !== id));
    try {
      const res = await fetch('/api/admin/moderation', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          id,
          action,
          resolution_note:
            action === 'remove_content'
              ? 'Content removed by admin moderation.'
              : action === 'resolve'
                ? 'Marked resolved by admin.'
                : 'Report dismissed after review.',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Moderation action failed');
      toast.success(
        action === 'remove_content'
          ? 'Content removed and report resolved'
          : action === 'resolve'
            ? 'Report marked resolved'
            : 'Report dismissed'
      );
      fetchOverview();
    } catch (err: any) {
      setReports(prev);
      toast.error(err.message || 'Action failed');
    }
  };

  const handleRegistryAction = async (id: string, status: 'approved' | 'rejected') => {
    const prev = [...requests];
    setRequests((list) => list.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      const { error } = await turso
        .from('metadata_requests')
        .update({ status })
        .eq('id', id);
      if (error) throw new Error(error.message);
      toast.success(`Request ${status}`);
      fetchOverview();
    } catch (err: any) {
      setRequests(prev);
      toast.error(err.message || 'Failed to update registry request');
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!newAnnouncement.title.trim() || !newAnnouncement.message.trim()) {
      toast.error('Title and message are required');
      return;
    }
    setIsCreatingAnnouncement(true);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: newAnnouncement.title.trim(),
          message: newAnnouncement.message.trim(),
          severity: newAnnouncement.severity,
          target_institution: newAnnouncement.target_institution.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Failed to create announcement');
      toast.success('Announcement published');
      setNewAnnouncement({ title: '', message: '', severity: 'info', target_institution: '' });
      setIsAnnouncementModalOpen(false);
      fetchAnnouncements();
      window.dispatchEvent(new CustomEvent('unimind:announcements-updated'));
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish announcement');
    } finally {
      setIsCreatingAnnouncement(false);
    }
  };

  const handleToggleAnnouncement = async (id: string, is_active: boolean) => {
    const prev = [...announcements];
    setAnnouncements((list) =>
      list.map((a) => (a.id === id ? { ...a, is_active: is_active ? 1 : 0 } : a))
    );
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ id, is_active }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Failed to toggle announcement');
      toast.success(is_active ? 'Announcement activated' : 'Announcement paused');
      window.dispatchEvent(new CustomEvent('unimind:announcements-updated'));
    } catch (err: any) {
      setAnnouncements(prev);
      toast.error(err.message || 'Failed to update announcement');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    const prev = [...announcements];
    setAnnouncements((list) => list.filter((a) => a.id !== id));
    try {
      const res = await fetch(`/api/admin/announcements?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Failed to delete announcement');
      toast.success('Announcement deleted');
      window.dispatchEvent(new CustomEvent('unimind:announcements-updated'));
    } catch (err: any) {
      setAnnouncements(prev);
      toast.error(err.message || 'Failed to delete announcement');
    }
  };

  const filteredRequests = useMemo(() => {
    const q = registryQuery.trim().toLowerCase();
    return requests.filter((req) => {
      const matchesTab = req.status === registryFilter;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        String(req.requester_email || '').toLowerCase().includes(q) ||
        String(req.new_value || '').toLowerCase().includes(q) ||
        String(req.old_value || '').toLowerCase().includes(q)
      );
    });
  }, [requests, registryFilter, registryQuery]);

  const stats = overview?.stats || overview?.totals || {};
  const activitySeries: { label?: string; date?: string; count: number; value: number }[] =
    Array.isArray(overview?.activitySeries)
      ? overview.activitySeries.map((d: any) => {
          const score = Number(
            d.count ??
              d.value ??
              Number(d.posts || 0) * 10 + Number(d.notes || 0) * 10 + Number(d.studyMinutes || 0)
          );
          return { ...d, count: score, value: score };
        })
      : [];
  const institutions: { name?: string; institution?: string; count: number }[] =
    Array.isArray(overview?.institutions) ? overview.institutions : [];
  const health = overview?.health || overview?.dbHealth || {};

  const maxActivity = Math.max(1, ...activitySeries.map((d) => Number(d.count ?? d.value ?? 0)));
  const maxInstitution = Math.max(1, ...institutions.map((i) => Number(i.count || 0)));

  const tabs = [
    { id: 'overview' as AdminTab, label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'users' as AdminTab, label: 'Users & Roles', icon: <Users className="w-3.5 h-3.5" /> },
    {
      id: 'moderation' as AdminTab,
      label: 'Moderation',
      icon: <Flag className="w-3.5 h-3.5" />,
      badge: stats.pending_reports ?? stats.pendingReports ?? undefined,
    },
    {
      id: 'registry' as AdminTab,
      label: 'Registry',
      icon: <GraduationCap className="w-3.5 h-3.5" />,
      badge: stats.pending_registry ?? stats.pendingRegistry ?? stats.pendingMetadata ?? undefined,
    },
    { id: 'announcements' as AdminTab, label: 'Announcements', icon: <Megaphone className="w-3.5 h-3.5" /> },
    { id: 'audit' as AdminTab, label: 'Audit Logs', icon: <ScrollText className="w-3.5 h-3.5" /> },
  ];

  if (isAdmin === null) {
    return <SkeletonLoader variant="page" lines={6} />;
  }

  if (isAdmin === false) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto"
      >
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-500 mb-5">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight mb-2">
          Restricted Access
        </h2>
        <p className="text-sm text-[var(--text-muted)] leading-relaxed mb-6">
          Your current role is{' '}
          <span className="font-semibold text-rose-500">{userRole || 'Guest'}</span>. Only
          administrators can access the Uni-Mind governance console.
        </p>
        <a
          href="/app"
          className="px-5 py-2.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-1)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] transition-colors"
        >
          Return to Dashboard
        </a>
      </motion.div>
    );
  }

  const refreshActiveTab = () => {
    if (activeTab === 'overview') fetchOverview();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'moderation') fetchModeration();
    if (activeTab === 'registry') fetchRegistry();
    if (activeTab === 'announcements') fetchAnnouncements();
    if (activeTab === 'audit') fetchAuditLogs();
  };

  const handleSeedDemoData = async () => {
    setIsSeedingDemo(true);
    try {
      const res = await fetch('/api/admin/seed-demo', {
        method: 'POST',
        headers: authHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'Failed to seed demo data');
      const totalAdded = Object.values(json?.data?.seededCounts || {}).reduce(
        (acc: number, v: any) => acc + Number(v || 0),
        0
      );
      toast.success(
        totalAdded > 0
          ? `Seeded ${totalAdded} demo records across all pages & tabs!`
          : 'All demo data is already seeded and ready.'
      );
      window.dispatchEvent(new CustomEvent('unimind:announcements-updated'));
      fetchOverview();
      refreshActiveTab();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to seed demo data');
    } finally {
      setIsSeedingDemo(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-poppins">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            <ShieldAlert className="w-4 h-4" />
            <span>Governance Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
            Admin Panel
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            Monitor platform health, manage scholars, moderate content, and broadcast campus updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {activeTab === 'announcements' && (
            <button
              onClick={() => setIsAnnouncementModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Announcement
            </button>
          )}
          <button
            onClick={handleSeedDemoData}
            disabled={isSeedingDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400 transition-colors disabled:opacity-60"
          >
            <Plus className={`w-3.5 h-3.5 ${isSeedingDemo ? 'animate-spin' : ''}`} />
            {isSeedingDemo ? 'Seeding...' : 'Seed Demo Data'}
          </button>
          <button
            onClick={refreshActiveTab}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs sm:text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <SlidingTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {overviewLoading && !overview ? (
            <SkeletonLoader variant="page" lines={4} />
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <MetricCard
                  label="Total Users"
                  value={Number(stats.users ?? stats.total_users ?? stats.totalUsers ?? 0).toLocaleString()}
                  icon={<Users className="w-4 h-4" />}
                />
                <MetricCard
                  label="Notes Created"
                  value={Number(stats.notes ?? stats.total_notes ?? stats.totalNotes ?? 0).toLocaleString()}
                  icon={<BookOpen className="w-4 h-4" />}
                />
                <MetricCard
                  label="Feed Posts"
                  value={Number(stats.posts ?? stats.total_posts ?? stats.totalPosts ?? 0).toLocaleString()}
                  icon={<FileText className="w-4 h-4" />}
                />
                <MetricCard
                  label="Study Hours"
                  value={Number(
                    stats.study_hours ??
                      stats.studyHours ??
                      (stats.totalStudyMinutes !== undefined
                        ? Math.round((Number(stats.totalStudyMinutes) / 60) * 10) / 10
                        : 0)
                  ).toLocaleString()}
                  icon={<Clock className="w-4 h-4" />}
                />
                <MetricCard
                  label="Pending Reports"
                  value={Number(stats.pending_reports ?? stats.pendingReports ?? 0).toLocaleString()}
                  icon={<Flag className="w-4 h-4" />}
                />
                <MetricCard
                  label="Pending Registry"
                  value={Number(stats.pending_registry ?? stats.pendingRegistry ?? stats.pendingMetadata ?? 0).toLocaleString()}
                  icon={<GraduationCap className="w-4 h-4" />}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* 7-Day Activity Chart */}
                <div className="lg:col-span-8 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        7-Day Platform Activity
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Daily notes, posts, and study events recorded
                      </p>
                    </div>
                    <StatusPill label="Live Telemetry" variant="success" dot />
                  </div>

                  {activitySeries.length === 0 ? (
                    <EmptyState
                      icon={<Activity className="w-5 h-5" />}
                      title="No activity recorded"
                      description="Activity metrics will appear as scholars create notes and complete focus sessions."
                    />
                  ) : (
                    <div className="w-full overflow-x-auto">
                      <svg
                        viewBox="0 0 640 210"
                        className="w-full h-52 min-w-[420px]"
                        role="img"
                        aria-label="7-day activity chart"
                      >
                        <defs>
                          <linearGradient id="adminActivityGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="rgb(99, 102, 241)" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="rgb(99, 102, 241)" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                          const y = 168 - t * 136;
                          return (
                            <line
                              key={t}
                              x1="36"
                              y1={y}
                              x2="620"
                              y2={y}
                              stroke="currentColor"
                              className="text-[var(--border-subtle)]"
                              strokeDasharray={t === 0 ? undefined : '4 4'}
                            />
                          );
                        })}

                        {(() => {
                          const step = activitySeries.length > 1 ? 540 / (activitySeries.length - 1) : 0;
                          const points = activitySeries.map((d, i) => {
                            const val = Number(d.count ?? d.value ?? 0);
                            const x = 56 + i * step;
                            const y = 168 - (val / maxActivity) * 132;
                            return { x, y, val, label: d.label || (d.date ? d.date.slice(5) : `D${i + 1}`) };
                          });
                          const linePath = points
                            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                            .join(' ');
                          const areaPath = `${linePath} L ${points[points.length - 1].x} 168 L ${points[0].x} 168 Z`;

                          return (
                            <>
                              <path d={areaPath} fill="url(#adminActivityGrad)" />
                              {points.map((p, i) => (
                                <rect
                                  key={`bar-${i}`}
                                  x={p.x - 16}
                                  y={p.y}
                                  width="32"
                                  height={Math.max(2, 168 - p.y)}
                                  rx="6"
                                  fill="rgb(99, 102, 241)"
                                  fillOpacity="0.18"
                                />
                              ))}
                              <path
                                d={linePath}
                                fill="none"
                                stroke="rgb(99, 102, 241)"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              {points.map((p, i) => (
                                <g key={`pt-${i}`}>
                                  <circle
                                    cx={p.x}
                                    cy={p.y}
                                    r="4"
                                    fill="rgb(99, 102, 241)"
                                    stroke="var(--surface-1)"
                                    strokeWidth="2"
                                  />
                                  <text
                                    x={p.x}
                                    y={p.y - 10}
                                    textAnchor="middle"
                                    className="fill-[var(--text-primary)] text-[11px] font-semibold"
                                  >
                                    {p.val}
                                  </text>
                                  <text
                                    x={p.x}
                                    y="190"
                                    textAnchor="middle"
                                    className="fill-[var(--text-muted)] text-[11px]"
                                  >
                                    {p.label}
                                  </text>
                                </g>
                              ))}
                            </>
                          );
                        })()}
                      </svg>
                    </div>
                  )}
                </div>

                {/* Institution Breakdown + System Health */}
                <div className="lg:col-span-4 space-y-5">
                  <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                      System Health
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <StatusPill
                        label={`DB: ${health.database || health.db || health.status || 'Healthy'}`}
                        variant="success"
                        dot
                      />
                      <StatusPill
                        label={`API: ${health.api || 'Operational'}`}
                        variant="success"
                        dot
                      />
                      <StatusPill
                        label={`AI Proxy: ${health.ai_proxy || health.aiProxy || 'Ready'}`}
                        variant="primary"
                        dot
                      />
                    </div>
                    {health.latency_ms !== undefined && (
                      <p className="text-xs text-[var(--text-muted)] mt-3 tabular-nums">
                        Edge latency: {health.latency_ms} ms
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
                      Institutions
                    </h3>
                    {institutions.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No institution records yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {institutions.slice(0, 6).map((inst, idx) => {
                          const label = inst.name || inst.institution || 'Unspecified';
                          const pct = Math.round((Number(inst.count || 0) / maxInstitution) * 100);
                          return (
                            <div key={`${label}-${idx}`} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="text-[var(--text-primary)] font-medium truncate">
                                  {label}
                                </span>
                                <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                                  {inst.count}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary transition-all duration-500"
                                  style={{ width: `${Math.max(6, pct)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: USERS & ROLES */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                placeholder="Search scholars by name, email, or institution..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] outline-none focus:border-primary"
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={userStatusFilter}
              onChange={(e) => setUserStatusFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] outline-none focus:border-primary"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <button
              onClick={fetchUsers}
              className="h-10 px-4 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shrink-0"
            >
              Apply
            </button>
          </div>

          <DataTable
            loading={usersLoading}
            rows={users}
            keyExtractor={(u) => u.id}
            emptyTitle="No scholars match filters"
            emptyDescription="Try broadening your search query or clearing role filters."
            columns={[
              {
                key: 'user',
                label: 'Scholar',
                render: (u) => (
                  <div className="min-w-[180px]">
                    <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <span>{u.name || 'Scholar'}</span>
                      {Boolean(u.verified_educator) && (
                        <BadgeCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] truncate">{u.email}</p>
                    {u.institution && (
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{u.institution}</p>
                    )}
                  </div>
                ),
              },
              {
                key: 'role',
                label: 'Role',
                render: (u) => (
                  <select
                    value={u.role || 'Undergraduate'}
                    onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                    className="h-8 px-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] outline-none focus:border-primary"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                key: 'verified',
                label: 'Verified Educator',
                render: (u) => (
                  <LiquidToggle
                    checked={Boolean(u.verified_educator)}
                    onChange={(checked) =>
                      handleUpdateUser(u.id, { verified_educator: checked })
                    }
                    ariaLabel={`Toggle verified educator for ${u.name || u.email}`}
                  />
                ),
              },
              {
                key: 'status',
                label: 'Status',
                render: (u) => {
                  const suspended = String(u.status || 'active').toLowerCase() === 'suspended';
                  return (
                    <StatusPill
                      label={suspended ? 'Suspended' : 'Active'}
                      variant={suspended ? 'danger' : 'success'}
                      dot
                    />
                  );
                },
              },
              {
                key: 'score',
                label: 'XP',
                className: 'tabular-nums',
                render: (u) => (
                  <span className="font-medium text-[var(--text-primary)]">
                    {Number(u.knowledge_score || 0).toLocaleString()}
                  </span>
                ),
              },
              {
                key: 'actions',
                label: 'Action',
                render: (u) => {
                  const suspended = String(u.status || 'active').toLowerCase() === 'suspended';
                  return (
                    <button
                      onClick={() =>
                        handleUpdateUser(u.id, {
                          status: suspended ? 'active' : 'suspended',
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        suspended
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25 hover:bg-rose-500/20'
                      }`}
                    >
                      {suspended ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Reactivate
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          Suspend
                        </>
                      )}
                    </button>
                  );
                },
              },
            ]}
          />
        </div>
      )}

      {/* TAB 3: MODERATION QUEUE */}
      {activeTab === 'moderation' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['pending', 'resolved', 'dismissed'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setReportStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize border transition-colors ${
                  reportStatusFilter === status
                    ? 'bg-primary text-white border-primary'
                    : 'bg-[var(--surface-1)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {reportsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SkeletonLoader variant="card" lines={4} />
              <SkeletonLoader variant="card" lines={4} />
            </div>
          ) : reports.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
              <EmptyState
                icon={<Flag className="w-5 h-5" />}
                title={`No ${reportStatusFilter} reports`}
                description="All flagged content in this queue has been handled."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill
                        label={String(report.target_type || 'post').toUpperCase()}
                        variant="info"
                      />
                      <StatusPill
                        label={report.status || reportStatusFilter}
                        variant={
                          report.status === 'resolved'
                            ? 'success'
                            : report.status === 'dismissed'
                              ? 'neutral'
                              : 'warning'
                        }
                        dot
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] leading-relaxed">
                      {report.target_preview || `Target ID: ${report.target_id}`}
                    </div>

                    <div className="space-y-1 text-xs text-[var(--text-muted)]">
                      <p>
                        <strong className="text-[var(--text-primary)]">Reason:</strong>{' '}
                        {report.reason || 'Unspecified'}
                      </p>
                      <p>
                        <strong className="text-[var(--text-primary)]">Reporter:</strong>{' '}
                        {report.reporter_email || report.reporter_name || report.reporter_id || 'Anonymous'}
                      </p>
                      <p>
                        <strong className="text-[var(--text-primary)]">Submitted:</strong>{' '}
                        {formatDateTime(report.created_at)}
                      </p>
                      {report.resolution_note && (
                        <p className="text-emerald-600 dark:text-emerald-400 pt-1">
                          Note: {report.resolution_note}
                        </p>
                      )}
                    </div>
                  </div>

                  {reportStatusFilter === 'pending' && (
                    <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--border-subtle)]">
                      <button
                        onClick={() => handleModerate(report.id, 'dismiss')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--surface-2)] hover:bg-[var(--border-strong)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors"
                      >
                        Dismiss
                      </button>
                      <button
                        onClick={() => handleModerate(report.id, 'resolve')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 transition-colors"
                      >
                        Mark Resolved
                      </button>
                      <button
                        onClick={() => handleModerate(report.id, 'remove_content')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-500/25 transition-colors inline-flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove Content & Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ACADEMIC REGISTRY */}
      {activeTab === 'registry' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex gap-2">
              {(['pending', 'approved', 'rejected'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setRegistryFilter(status)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize border transition-colors ${
                    registryFilter === status
                      ? 'bg-primary text-white border-primary'
                      : 'bg-[var(--surface-1)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <div className="relative md:w-80">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={registryQuery}
                onChange={(e) => setRegistryQuery(e.target.value)}
                placeholder="Search email or proposed value..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>
          </div>

          {requestsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SkeletonLoader variant="card" lines={4} />
              <SkeletonLoader variant="card" lines={4} />
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
              <EmptyState
                icon={<GraduationCap className="w-5 h-5" />}
                title={`No ${registryFilter} registry requests`}
                description="Peer-submitted institution, major, session, and role requests appear here."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRequests.map((req) => {
                const parsedNew = parseRegistryValue(req.new_value);
                const parsedOld = req.old_value ? parseRegistryValue(req.old_value) : null;
                return (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <StatusPill
                          label={String(req.request_type || 'entry').toUpperCase()}
                          variant="primary"
                        />
                        <StatusPill
                          label={req.action_type === 'add' ? 'Add Option' : 'Rename Option'}
                          variant={req.action_type === 'add' ? 'success' : 'info'}
                        />
                      </div>

                      <div className="rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] p-3.5 space-y-2">
                        {req.action_type === 'rename' ? (
                          <div className="flex items-center gap-3 text-xs">
                            <div className="flex-1 min-w-0">
                              <span className="text-[10px] uppercase text-[var(--text-muted)] block">
                                Current
                              </span>
                              <span className="text-rose-500 line-through truncate block">
                                {parsedOld?.value || req.old_value}
                              </span>
                            </div>
                            <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                            <div className="flex-1 min-w-0">
                              <span className="text-[10px] uppercase text-[var(--text-muted)] block">
                                Proposed
                              </span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate block">
                                {parsedNew.value}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span className="text-[10px] uppercase text-[var(--text-muted)] block">
                              Proposed Entry
                            </span>
                            <span className="text-sm font-semibold text-[var(--text-primary)]">
                              {parsedNew.value}
                            </span>
                          </div>
                        )}
                        {parsedNew.university && (
                          <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                            <School className="w-3.5 h-3.5 text-primary" />
                            <span>{parsedNew.university}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" />
                          {req.requester_email}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDate(req.created_at)}
                        </span>
                      </div>
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                        <button
                          onClick={() => handleRegistryAction(req.id, 'approved')}
                          className="flex-1 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          onClick={() => handleRegistryAction(req.id, 'rejected')}
                          className="flex-1 h-9 rounded-xl bg-[var(--surface-2)] hover:bg-rose-500/15 border border-[var(--border-subtle)] hover:border-rose-500/25 text-[var(--text-primary)] hover:text-rose-500 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          {announcementsLoading ? (
            <SkeletonLoader variant="table" lines={4} />
          ) : announcements.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
              <EmptyState
                icon={<Megaphone className="w-5 h-5" />}
                title="No announcements yet"
                description="Publish a campus-wide or institution-targeted notice to notify scholars in real time."
                action={
                  <button
                    onClick={() => setIsAnnouncementModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create Announcement
                  </button>
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {announcements.map((a) => {
                const isActive = Boolean(a.is_active);
                const sevVariant =
                  a.severity === 'critical' || a.severity === 'danger'
                    ? 'danger'
                    : a.severity === 'warning'
                      ? 'warning'
                      : a.severity === 'success'
                        ? 'success'
                        : 'info';
                return (
                  <div
                    key={a.id}
                    className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill label={a.severity || 'info'} variant={sevVariant} dot />
                          {a.target_institution && (
                            <StatusPill label={a.target_institution} variant="neutral" />
                          )}
                        </div>
                        <LiquidToggle
                          checked={isActive}
                          onChange={(checked) => handleToggleAnnouncement(a.id, checked)}
                          ariaLabel={`Toggle announcement ${a.title}`}
                        />
                      </div>
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {a.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                        {a.message}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                      <span>{formatDateTime(a.created_at)}</span>
                      <button
                        onClick={() => handleDeleteAnnouncement(a.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <DataTable
          loading={auditLoading}
          rows={auditLogs}
          keyExtractor={(log, ) => String(log.id)}
          emptyTitle="No audit entries yet"
          emptyDescription="Administrative actions such as role changes, moderation decisions, and announcements will be logged here."
          columns={[
            {
              key: 'action',
              label: 'Action',
              render: (log) => <StatusPill label={log.action || 'event'} variant="primary" />,
            },
            {
              key: 'admin',
              label: 'Admin',
              render: (log) => (
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {log.admin_email || log.admin_id || 'system'}
                </span>
              ),
            },
            {
              key: 'target',
              label: 'Target',
              render: (log) => (
                <span className="text-xs text-[var(--text-muted)]">
                  {log.target_type || '—'}
                  {log.target_id ? ` · ${String(log.target_id).slice(0, 8)}` : ''}
                </span>
              ),
            },
            {
              key: 'details',
              label: 'Details',
              render: (log) => {
                let text = '';
                if (typeof log.details === 'string') {
                  text = log.details;
                } else if (log.details) {
                  text = JSON.stringify(log.details);
                }
                return (
                  <span className="text-xs text-[var(--text-muted)] max-w-sm block truncate">
                    {text || '—'}
                  </span>
                );
              },
            },
            {
              key: 'time',
              label: 'Timestamp',
              className: 'whitespace-nowrap',
              render: (log) => (
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatDateTime(log.created_at)}
                </span>
              ),
            },
          ]}
        />
      )}

      {/* Create Announcement Modal */}
      <SpringModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        title="Publish Announcement"
        subtitle="Displayed live in the application banner across matching scholars."
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={newAnnouncement.title}
              onChange={(e) =>
                setNewAnnouncement((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="e.g. Midterm Exam Prep Week is live"
              className="w-full h-10 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Message
            </label>
            <textarea
              rows={3}
              value={newAnnouncement.message}
              onChange={(e) =>
                setNewAnnouncement((p) => ({ ...p, message: e.target.value }))
              }
              placeholder="Share key details, dates, or action links..."
              className="w-full p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none resize-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Severity
              </label>
              <select
                value={newAnnouncement.severity}
                onChange={(e) =>
                  setNewAnnouncement((p) => ({ ...p, severity: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
              >
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Target University (optional)
              </label>
              <input
                type="text"
                value={newAnnouncement.target_institution}
                onChange={(e) =>
                  setNewAnnouncement((p) => ({ ...p, target_institution: e.target.value }))
                }
                placeholder="Leave blank for all"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Active announcements appear immediately in the global top banner.</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsAnnouncementModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-[var(--surface-2)] text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--border-strong)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateAnnouncement}
              disabled={isCreatingAnnouncement}
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isCreatingAnnouncement ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </div>
      </SpringModal>
    </div>
  );
};
