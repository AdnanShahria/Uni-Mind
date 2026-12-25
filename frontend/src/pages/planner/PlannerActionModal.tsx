import { Send, Target, Layers, Calendar, Mountain, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomSelect } from '../../components/CustomSelect';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';

export interface EditItemProps {
  id: string;
  type: 'task' | 'weekly' | 'long-term';
  title: string;
  parentId?: string;
  parentType?: 'weekly' | 'long-term' | '';
  date?: Date;
  estimated_hours?: number;
}

interface PlannerActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  weeklyGoals: any[];
  longTermGoals: any[];
  onSubmit: (type: 'task' | 'weekly' | 'long-term', data: any) => void;
  editItem?: EditItemProps | null;
  defaultDate?: Date;
}

export const PlannerActionModal = ({
  isOpen,
  onClose,
  weeklyGoals,
  longTermGoals,
  onSubmit,
  editItem,
  defaultDate,
}: PlannerActionModalProps) => {
  const [activeTab, setActiveTab] = useState<'task' | 'weekly' | 'long-term'>('task');
  const [title, setTitle] = useState('');
  const [selectedParentId, setSelectedParentId] = useState('');
  const [selectedParentType, setSelectedParentType] = useState<'weekly' | 'long-term' | ''>('');
  const [taskDate, setTaskDate] = useState<Date>(new Date());
  const [taskTime, setTaskTime] = useState<string>('09:00 AM');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const timeOptions = Array.from({ length: 48 }).map((_, i) => {
    const hours = Math.floor(i / 2);
    const mins = i % 2 === 0 ? '00' : '30';
    const ampm = hours < 12 ? 'AM' : 'PM';
    const displayHours = hours % 12 === 0 ? 12 : hours % 12;
    const formatted = `${displayHours.toString().padStart(2, '0')}:${mins} ${ampm}`;
    return { value: formatted, label: formatted };
  });

  useEffect(() => {
    if (editItem) {
      setActiveTab(editItem.type);
      setTitle(editItem.title);
      setSelectedParentId(editItem.parentId || '');
      setSelectedParentType(editItem.parentType || '');
      if (editItem.date) {
        const d = new Date(editItem.date);
        setTaskDate(d);
        let h = d.getHours();
        const m = d.getMinutes() < 30 ? '00' : '30';
        const ampm = h < 12 ? 'AM' : 'PM';
        h = h % 12 || 12;
        setTaskTime(`${h.toString().padStart(2, '0')}:${m} ${ampm}`);
      } else {
        setTaskDate(defaultDate || new Date());
        setTaskTime('09:00 AM');
      }
      setEstimatedHours(
        editItem.estimated_hours !== undefined ? editItem.estimated_hours.toString() : ''
      );
    } else {
      setActiveTab('task');
      setTitle('');
      setSelectedParentId('');
      setSelectedParentType('');
      setTaskDate(defaultDate || new Date());
      setTaskTime('09:00 AM');
      setEstimatedHours('');
    }
  }, [editItem, isOpen, defaultDate]);

  const handleSubmit = () => {
    if (!title.trim()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      let finalDate = taskDate;
      if (activeTab === 'task' && taskTime) {
        finalDate = new Date(taskDate);
        const [timeMatch, hoursStr, minsStr, ampm] =
          taskTime.match(/(\d+):(\d+) (AM|PM)/) || [];
        if (timeMatch) {
          let h = parseInt(hoursStr, 10);
          if (ampm === 'PM' && h < 12) h += 12;
          if (ampm === 'AM' && h === 12) h = 0;
          finalDate.setHours(h, parseInt(minsStr, 10), 0, 0);
        }
      }

      onSubmit(activeTab, {
        id: editItem?.id,
        title,
        parentId: selectedParentId,
        parentType: selectedParentType || undefined,
        date: activeTab === 'task' ? finalDate : undefined,
        estimated_hours:
          activeTab === 'task' ? parseFloat(estimatedHours) || 0 : undefined,
      });
      setIsSubmitting(false);
      onClose();
    }, 300);
  };

  const modalTitle = editItem
    ? `Edit ${activeTab === 'task' ? 'Task' : activeTab === 'weekly' ? 'Weekly Goal' : 'Long-Term Goal'}`
    : 'Add New Objective';

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={modalTitle}
      subtitle="Connect daily tasks to weekly and long-term milestones"
    >
      <div className="space-y-4 font-poppins">
        {!editItem && (
          <SlidingTabs<'task' | 'weekly' | 'long-term'>
            className="w-full"
            activeTab={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              setSelectedParentId('');
              setSelectedParentType(
                tab === 'task' ? 'weekly' : tab === 'weekly' ? 'long-term' : ''
              );
            }}
            tabs={[
              { id: 'task', label: 'Task', icon: <Calendar className="w-3.5 h-3.5" /> },
              { id: 'weekly', label: 'Weekly Goal', icon: <Target className="w-3.5 h-3.5" /> },
              { id: 'long-term', label: 'Long-Term', icon: <Mountain className="w-3.5 h-3.5" /> },
            ]}
          />
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Title
          </label>
          <textarea
            placeholder={`Enter ${activeTab === 'task' ? 'task' : activeTab === 'weekly' ? 'weekly goal' : 'long-term goal'} details...`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full min-h-[92px] bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none outline-none transition-colors"
          />
        </div>

        {activeTab === 'task' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-2 p-3 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl">
                <label className="text-[11px] font-medium text-[var(--text-muted)] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-primary" /> Link To
                </label>
                <CustomSelect
                  value={selectedParentType}
                  onChange={(val) => {
                    setSelectedParentType(val as 'weekly' | 'long-term' | '');
                    setSelectedParentId('');
                  }}
                  options={[
                    { value: '', label: 'None' },
                    { value: 'weekly', label: 'Weekly Goal' },
                    { value: 'long-term', label: 'Long-Term Goal' },
                  ]}
                  placeholder="Select Type"
                />
              </div>

              <div className="flex flex-col gap-2 p-3 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl">
                <label className="text-[11px] font-medium text-[var(--text-muted)] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-primary" /> Date &amp; Time
                </label>
                <div className="flex flex-col gap-2">
                  <CustomDatePicker selectedDate={taskDate} onDateChange={setTaskDate} />
                  <CustomSelect
                    value={taskTime}
                    onChange={setTaskTime}
                    options={timeOptions}
                    placeholder="Select Time"
                  />
                </div>
              </div>
            </div>

            <div className={!selectedParentType ? 'opacity-50 pointer-events-none' : ''}>
              <CustomSelect
                value={selectedParentId}
                onChange={setSelectedParentId}
                options={
                  selectedParentType === 'weekly'
                    ? weeklyGoals.map((wg) => ({ value: wg.id, label: wg.goal || wg.title }))
                    : selectedParentType === 'long-term'
                    ? longTermGoals.map((ltg) => ({ value: ltg.id, label: ltg.title }))
                    : []
                }
                placeholder={
                  selectedParentType ? 'Select Target Objective' : 'Select Link To First'
                }
                disabled={!selectedParentType}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" /> Est. Time (Hours)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="e.g. 1.5"
                className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors tabular-nums"
              />
            </div>
          </div>
        )}

        {activeTab === 'weekly' && (
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 mb-1.5">
              <Layers className="w-3.5 h-3.5 text-primary" /> Link to Long-Term Goal (Optional)
            </label>
            <CustomSelect
              value={selectedParentId}
              onChange={setSelectedParentId}
              options={[
                { value: '', label: 'None' },
                ...longTermGoals.map((ltg) => ({ value: ltg.id, label: ltg.title })),
              ]}
              placeholder="Select Long-Term Goal"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-2)] border border-[var(--border-subtle)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !title.trim()}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            {isSubmitting ? 'Saving...' : editItem ? 'Save Changes' : 'Create Objective'}
          </button>
        </div>
      </div>
    </SpringModal>
  );
};
