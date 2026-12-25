import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface CustomDatePickerProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
}

export const CustomDatePicker = ({ selectedDate, onDateChange }: CustomDatePickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(new Date(selectedDate));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setViewDate(new Date(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonthTotalDays = new Date(viewYear, viewMonth, 0).getDate();

  const handlePrevMonth = () => setViewDate(new Date(viewYear, viewMonth - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(viewYear, viewMonth + 1, 1));

  const handleSelectDay = (day: number, isCurrentMonth: 'prev' | 'current' | 'next') => {
    let targetDate: Date;
    if (isCurrentMonth === 'prev') {
      targetDate = new Date(viewYear, viewMonth - 1, day);
    } else if (isCurrentMonth === 'next') {
      targetDate = new Date(viewYear, viewMonth + 1, day);
    } else {
      targetDate = new Date(viewYear, viewMonth, day);
    }
    onDateChange(targetDate);
    setIsOpen(false);
  };

  const handleGoToToday = () => {
    const today = new Date();
    onDateChange(today);
    setViewDate(today);
    setIsOpen(false);
  };

  const gridCells: { day: number; monthType: 'prev' | 'current' | 'next'; key: string }[] = [];

  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const day = prevMonthTotalDays - i;
    gridCells.push({ day, monthType: 'prev', key: `prev-${day}` });
  }
  for (let day = 1; day <= totalDays; day++) {
    gridCells.push({ day, monthType: 'current', key: `current-${day}` });
  }
  const remainingCells = 42 - gridCells.length;
  for (let day = 1; day <= remainingCells; day++) {
    gridCells.push({ day, monthType: 'next', key: `next-${day}` });
  }

  const formatDateString = (date: Date) =>
    date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] active:scale-[0.98] px-3 py-1.5 rounded-xl transition-all cursor-pointer select-none font-poppins text-xs font-medium text-[var(--text-primary)]"
      >
        <CalendarIcon className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="tabular-nums">{formatDateString(selectedDate)}</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="absolute right-0 top-11 w-72 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-2xl shadow-xl p-4 z-[100] select-none font-poppins"
          >
            <div className="flex items-center justify-between mb-3.5">
              <h4 className="text-xs font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
                {monthNames[viewMonth]} {viewYear}
              </h4>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {weekDays.map((day) => (
                <span key={day} className="text-[10px] font-semibold text-[var(--text-muted)] uppercase">
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {gridCells.map(({ day, monthType, key }) => {
                const cellDate = new Date(
                  viewYear,
                  monthType === 'prev' ? viewMonth - 1 : monthType === 'next' ? viewMonth + 1 : viewMonth,
                  day
                );
                const isSelected = cellDate.toDateString() === selectedDate.toDateString();
                const isToday = cellDate.toDateString() === new Date().toDateString();
                const isCurrentMonth = monthType === 'current';

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectDay(day, monthType)}
                    className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs transition-colors font-medium tabular-nums ${
                      isSelected
                        ? 'bg-primary text-white font-semibold'
                        : isToday
                        ? 'bg-[var(--surface-2)] border border-primary/40 text-primary'
                        : isCurrentMonth
                        ? 'text-[var(--text-primary)] hover:bg-[var(--surface-2)]'
                        : 'text-[var(--text-muted)] opacity-50 hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] mt-3.5 pt-2.5">
              <button
                type="button"
                onClick={handleGoToToday}
                className="text-xs font-medium text-primary hover:underline transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
