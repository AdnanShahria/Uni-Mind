import { Calendar, Clock, MapPin, Type, AlignLeft, Tag, Image as ImageIcon, Upload } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { uploadImageToImgbb } from '../../../../utils/imgbbUpload';
import { SpringModal } from '../../../../components/libraries/transitions/SpringModal';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  communityId: string;
  onEventCreated: () => void;
  editEventData?: any;
}

const EVENT_TYPES = [
  { value: 'workshop', label: 'Workshop', active: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35' },
  { value: 'hackathon', label: 'Hackathon', active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35' },
  { value: 'lecture', label: 'Lecture', active: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/35' },
  { value: 'meetup', label: 'Meetup', active: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35' },
  { value: 'study_session', label: 'Study Session', active: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/35' },
  { value: 'general', label: 'General', active: 'bg-primary/15 text-primary border-primary/35' },
];

export const CreateEventModal = ({ isOpen, onClose, communityId, onEventCreated, editEventData }: CreateEventModalProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [eventType, setEventType] = useState('general');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editEventData) {
        setTitle(editEventData.title || '');
        setDescription(editEventData.description || '');
        const st = new Date(editEventData.start_time);
        const et = new Date(editEventData.end_time);
        const pad = (n: number) => n.toString().padStart(2, '0');

        setStartDate(`${st.getFullYear()}-${pad(st.getMonth() + 1)}-${pad(st.getDate())}`);
        setStartTime(`${pad(st.getHours())}:${pad(st.getMinutes())}`);
        setEndDate(`${et.getFullYear()}-${pad(et.getMonth() + 1)}-${pad(et.getDate())}`);
        setEndTime(`${pad(et.getHours())}:${pad(et.getMinutes())}`);
        setLocation(editEventData.location || '');
        setEventType(editEventData.event_type || 'general');
        setCoverFile(null);
        setCoverPreview(editEventData.image_url || null);
      } else {
        resetForm();
      }
    }
  }, [isOpen, editEventData]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStartDate('');
    setStartTime('');
    setEndDate('');
    setEndTime('');
    setLocation('');
    setEventType('general');
    setCoverFile(null);
    setCoverPreview(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be less than 5MB');
        return;
      }
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) { toast.error('Event title is required'); return; }
    if (!startDate || !startTime) { toast.error('Start date & time are required'); return; }
    if (!endDate || !endTime) { toast.error('End date & time are required'); return; }

    const startISO = new Date(`${startDate}T${startTime}`).toISOString();
    const endISO = new Date(`${endDate}T${endTime}`).toISOString();

    if (new Date(endISO) <= new Date(startISO)) {
      toast.error('End time must be after start time');
      return;
    }

    setIsSubmitting(true);
    try {
      let image_url = null;
      if (coverFile) {
        toast.loading('Uploading image...', { id: 'upload-event' });
        const uploadResult = await uploadImageToImgbb(coverFile, `event-${Date.now()}`);
        if (uploadResult.success) {
          image_url = uploadResult.url;
          toast.success('Image uploaded!', { id: 'upload-event' });
        } else {
          toast.error(`Image upload failed: ${uploadResult.error}`, { id: 'upload-event' });
          image_url = editEventData?.image_url || null;
        }
      } else if (editEventData && !coverFile && coverPreview === editEventData.image_url) {
        image_url = editEventData.image_url;
      }

      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const payload: any = {
        title: title.trim(),
        description: description.trim() || null,
        start_time: startISO,
        end_time: endISO,
        location: location.trim() || null,
        event_type: eventType,
        community_id: communityId,
        color: eventType === 'workshop' ? 'purple' :
               eventType === 'hackathon' ? 'emerald' :
               eventType === 'lecture' ? 'blue' :
               eventType === 'meetup' ? 'amber' :
               eventType === 'study_session' ? 'cyan' : 'slate',
        image_url: image_url,
        attendees_count: editEventData ? editEventData.attendees_count : 0,
        updated_at: new Date().toISOString(),
      };

      if (!editEventData) {
        payload.created_at = new Date().toISOString();
      } else {
        payload.id = editEventData.id;
      }

      const method = editEventData ? 'PUT' : 'POST';

      const res = await fetch('/api/dynamic/events', {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        toast.success(editEventData ? 'Event updated successfully!' : 'Event created successfully!');
        resetForm();
        onEventCreated();
        onClose();
      } else {
        toast.error(json.error || 'Failed to create event');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to create event');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title={editEventData ? 'Edit Event' : 'Create Event'}
      subtitle="Schedule a session for your community members"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            <Type className="w-3 h-3 text-primary" /> Title
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g., Guest Lecture: Advanced AI"
            className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50"
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            <Tag className="w-3 h-3 text-primary" /> Event Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {EVENT_TYPES.map(t => (
              <button
                key={t.value}
                type="button"
                onClick={() => setEventType(t.value)}
                className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  eventType === t.value
                    ? t.active
                    : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            <ImageIcon className="w-3 h-3 text-primary" /> Event Image (Optional)
          </label>
          <input
            type="file"
            accept="image/*"
            id="event-image-upload"
            onChange={handleFileChange}
            className="hidden"
          />
          <label
            htmlFor="event-image-upload"
            className="w-full h-20 border-2 border-dashed border-[var(--border-strong)] rounded-xl flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors relative overflow-hidden bg-[var(--surface-2)]/60"
          >
            {coverPreview ? (
              <>
                <img src={coverPreview} alt="Preview" className="w-full h-full object-cover opacity-55" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-medium text-white px-3 py-1 bg-black/60 rounded-lg flex items-center gap-1.5">
                    <Upload className="w-3 h-3" /> Change Image
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-1 text-[var(--text-muted)]">
                <ImageIcon className="w-5 h-5" />
                <span className="text-xs font-medium">Click to upload cover image</span>
              </div>
            )}
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
              <Calendar className="w-3 h-3 text-primary" /> Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => {
                setStartDate(e.target.value);
                if (!endDate) setEndDate(e.target.value);
              }}
              className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
              <Clock className="w-3 h-3 text-primary" /> Start Time
            </label>
            <input
              type="time"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
              <Calendar className="w-3 h-3 text-[var(--text-muted)]" /> End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
              <Clock className="w-3 h-3 text-[var(--text-muted)]" /> End Time
            </label>
            <input
              type="time"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
              className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50"
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            <MapPin className="w-3 h-3 text-primary" /> Location
          </label>
          <input
            type="text"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="e.g., Discord, Room 204, Online"
            className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50"
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            <AlignLeft className="w-3 h-3 text-primary" /> Description
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe the event..."
            rows={3}
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-10 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {editEventData ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            <>
              <Calendar className="w-4 h-4" />
              {editEventData ? 'Update Event' : 'Create Event'}
            </>
          )}
        </button>
      </form>
    </SpringModal>
  );
};
