import { motion } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Clock, MapPin, Users, Trash2, Pencil } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { CreateEventModal } from './CreateEventModal';
import { SlidingTabs } from '../../../../components/libraries/transitions/SlidingTabs';
import { StatusPill, type StatusPillVariant } from '../../../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../../../components/base/EmptyState';
import { SkeletonLoader } from '../../../../components/base/SkeletonLoader';

interface EventItem {
  id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  event_type: string;
  color: string;
  community_id: string;
  user_id: string;
  attendees_count: number;
  created_at: string;
  image_url?: string | null;
}

const TYPE_PILL_VARIANT: Record<string, StatusPillVariant> = {
  workshop: 'info',
  hackathon: 'success',
  lecture: 'primary',
  meetup: 'warning',
  study_session: 'info',
  general: 'neutral',
};

const DATE_COLOR: Record<string, string> = {
  workshop: 'bg-purple-500/12 border-purple-500/25 text-purple-700 dark:text-purple-400',
  hackathon: 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400',
  lecture: 'bg-blue-500/12 border-blue-500/25 text-blue-700 dark:text-blue-400',
  meetup: 'bg-amber-500/12 border-amber-500/25 text-amber-700 dark:text-amber-400',
  study_session: 'bg-cyan-500/12 border-cyan-500/25 text-cyan-700 dark:text-cyan-400',
  general: 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
};

export const EventsTab = ({ communityId, userRole }: { communityId: string; userRole?: string | null }) => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<EventItem | null>(null);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'archived'>('upcoming');
  const [isEditMode, setIsEditMode] = useState(false);

  const fetchEvents = useCallback(async () => {
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/dynamic/events?eq_community_id=${communityId}&order=start_time&dir=asc`, { headers });
      const json = await res.json();
      if (json.success) {
        setEvents(json.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setIsLoading(false);
    }
  }, [communityId]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleDeleteEvent = async (eventId: string) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/dynamic/events?eq_id=${eventId}`, {
        method: 'DELETE',
        headers,
      });
      const json = await res.json();
      if (json.success) {
        setEvents(prev => prev.filter(e => e.id !== eventId));
        toast.success('Event deleted');
      } else {
        toast.error('Failed to delete event');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete event');
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return { month: d.toLocaleString('default', { month: 'short' }), day: d.getDate() };
  };

  const canManageEvents = userRole === 'owner' || userRole === 'admin' || userRole === 'moderator';

  const now = new Date();
  const upcomingEvents = events.filter(e => new Date(e.end_time) >= now);
  const archivedEvents = events.filter(e => new Date(e.end_time) < now);
  const displayedEvents = activeTab === 'upcoming' ? upcomingEvents : archivedEvents;

  return (
    <motion.div
      key="events-panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'upcoming', label: 'Upcoming', icon: <Calendar className="w-3.5 h-3.5" />, badge: upcomingEvents.length },
            { id: 'archived', label: 'Archived', icon: <Clock className="w-3.5 h-3.5" />, badge: archivedEvents.length },
          ]}
        />
        {canManageEvents && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditMode(!isEditMode)}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-2 border rounded-xl text-xs font-semibold transition-colors ${
                isEditMode
                  ? 'bg-primary text-white border-primary'
                  : 'bg-[var(--surface-1)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{isEditMode ? 'Done' : 'Manage'}</span>
            </button>
            <button
              type="button"
              onClick={() => { setEventToEdit(null); setShowCreateModal(true); }}
              className="shrink-0 flex items-center justify-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Create Event</span>
              <span className="sm:hidden">Create</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <SkeletonLoader variant="card" lines={3} />
          <SkeletonLoader variant="card" lines={3} />
        </div>
      ) : displayedEvents.length === 0 ? (
        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] py-6">
          <EmptyState
            icon={<Calendar className="w-6 h-6" />}
            title={`No ${activeTab} events`}
            description={
              activeTab === 'upcoming' && canManageEvents
                ? 'Click "Create Event" to schedule a workshop, lecture, or study session.'
                : 'Check back later for updates.'
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {displayedEvents.map((event) => {
            const pillVariant = TYPE_PILL_VARIANT[event.event_type] || 'neutral';
            const dateCls = DATE_COLOR[event.event_type] || DATE_COLOR.general;
            const { month, day } = formatDate(event.start_time);

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl p-4 md:p-5 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-1)] flex flex-row gap-4 items-center transition-colors"
              >
                <div className={`w-14 h-14 md:w-16 md:h-16 rounded-xl border flex flex-col items-center justify-center shrink-0 overflow-hidden relative ${dateCls}`}>
                  {event.image_url ? (
                    <img src={event.image_url} alt={event.title} className="w-full h-full object-cover absolute inset-0" />
                  ) : (
                    <>
                      <span className="text-[10px] font-semibold uppercase tracking-wide">{month}</span>
                      <span className="text-lg md:text-xl text-[var(--text-primary)] font-bold tabular-nums leading-tight">{day}</span>
                    </>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {event.title}
                    </h4>
                    <StatusPill
                      label={(event.event_type || 'general').replace('_', ' ')}
                      variant={pillVariant}
                      className="capitalize py-0 text-[10px]"
                    />
                  </div>
                  {event.description && (
                    <p className="text-xs text-[var(--text-secondary)] mb-2 line-clamp-2">{event.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {formatTime(event.start_time)} – {formatTime(event.end_time)}
                    </span>
                    {event.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {event.location}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {event.attendees_count || 0} attending
                    </span>
                  </div>
                </div>

                {isEditMode && canManageEvents && (
                  <div className="shrink-0 flex flex-col gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setEventToEdit(event); setShowCreateModal(true); }}
                      className="px-2.5 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1"
                      title="Edit event"
                    >
                      <Pencil className="w-3.5 h-3.5" /> <span className="hidden md:inline">Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDeleteEvent(event.id); }}
                      className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1"
                      title="Delete event"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> <span className="hidden md:inline">Delete</span>
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <CreateEventModal
        isOpen={showCreateModal}
        onClose={() => { setShowCreateModal(false); setEventToEdit(null); }}
        communityId={communityId}
        onEventCreated={fetchEvents}
        editEventData={eventToEdit}
      />
    </motion.div>
  );
};
