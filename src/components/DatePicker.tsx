import React from 'react';
import { ChevronLeft, ChevronRight, Calendar } from '../icons';
import { Modal } from './ui';
import { ROYAL } from '../lib/theme';
import { todayISO, ACK_TZ } from '../lib/dates';

interface DatePickerProps {
  value: string; // ISO date string YYYY-MM-DD
  onChange: (date: string) => void;
  label?: string;
  maxDate?: string;
}

export function DatePicker({ value, onChange, label: _label, maxDate }: DatePickerProps) {
  const [showCalendar, setShowCalendar] = React.useState(false);

  const safeValue = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayISO();

  const displayDate = React.useMemo(() => {
    const [y, m, d] = safeValue.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    return utcDate.toLocaleDateString('en-GB', {
      timeZone: ACK_TZ,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [safeValue]);

  return (
    <>
      <button
        onClick={() => setShowCalendar(true)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl transition-colors active:scale-[0.98]"
        style={{ background: 'var(--ack-surface-2)' }}
      >
        <Calendar size={16} color="var(--ack-heading)" />
        <span className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
          {displayDate}
        </span>
      </button>

      {showCalendar && (
        <CalendarModal
          value={safeValue}
          maxDate={maxDate}
          onChange={(newDate) => {
            onChange(newDate);
            setShowCalendar(false);
          }}
          onClose={() => setShowCalendar(false)}
        />
      )}
    </>
  );
}

interface CalendarModalProps {
  value: string;
  onChange: (date: string) => void;
  onClose: () => void;
  maxDate?: string;
}

function CalendarModal({ value, onChange, onClose, maxDate }: CalendarModalProps) {
  // Parse the current value to get the month view
  const [viewYear, setViewYear] = React.useState(() => parseInt(value.split('-')[0]));
  const [viewMonth, setViewMonth] = React.useState(() => parseInt(value.split('-')[1]) - 1); // 0-indexed

  // Generate calendar days for the current view month
  const calendarDays = React.useMemo(() => {
    // Get today's date fresh each time the calendar recalculates
    const today = todayISO();

    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const lastDay = new Date(Date.UTC(viewYear, viewMonth + 1, 0));

    // Get the day of week (0 = Sunday, 6 = Saturday)
    const startDayOfWeek = firstDay.getUTCDay();
    const daysInMonth = lastDay.getUTCDate();

    // Calculate previous month days to show
    const prevMonth = new Date(Date.UTC(viewYear, viewMonth, 0));
    const daysInPrevMonth = prevMonth.getUTCDate();

    const days: Array<{
      date: string;
      day: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
    }> = [];

    // Add previous month days
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const prevMonthDate = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevMonthYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      const dateStr = `${prevMonthYear}-${String(prevMonthDate + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        date: dateStr,
        day,
        isCurrentMonth: false,
        isToday: dateStr === today,
        isSelected: dateStr === value,
      });
    }

    // Add current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        date: dateStr,
        day,
        isCurrentMonth: true,
        isToday: dateStr === today,
        isSelected: dateStr === value,
      });
    }

    // Add next month days to fill the grid
    const remainingDays = 42 - days.length; // 6 rows × 7 days
    for (let day = 1; day <= remainingDays; day++) {
      const nextMonthDate = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateStr = `${nextMonthYear}-${String(nextMonthDate + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        date: dateStr,
        day,
        isCurrentMonth: false,
        isToday: dateStr === today,
        isSelected: dateStr === value,
      });
    }

    return days;
  }, [viewYear, viewMonth, value]);

  const monthName = new Date(Date.UTC(viewYear, viewMonth, 1)).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: ACK_TZ,
  });

  function previousMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  }

  function goToToday() {
    const today = todayISO();
    const [y, m] = today.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    onChange(today);
  }

  return (
    <Modal title="Select Date" onClose={onClose}>
      <div className="pb-2">
        {/* Month/Year navigation */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={previousMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center active:scale-90 transition"
            style={{ background: 'var(--ack-surface-2)' }}
          >
            <ChevronLeft size={16} color="var(--ack-heading)" />
          </button>

          <span className="text-sm font-bold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            {monthName}
          </span>

          <button
            onClick={nextMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center active:scale-90 transition"
            style={{ background: 'var(--ack-surface-2)' }}
          >
            <ChevronRight size={16} color="var(--ack-heading)" />
          </button>
        </div>

        {/* Today shortcut */}
        <button
          onClick={goToToday}
          className="w-full mb-3 py-2 rounded-xl text-xs font-bold"
          style={{ background: `${ROYAL}18`, color: ROYAL }}
        >
          Go to Today
        </button>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-[10px] font-bold py-1" style={{ color: 'var(--ack-muted)' }}>
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, idx) => {
            const isDisabled = Boolean(maxDate && day.date > maxDate);
            return (
              <button
                key={idx}
                type="button"
                disabled={isDisabled}
                onClick={() => onChange(day.date)}
                aria-label={day.isToday ? `${day.date} (Today)` : day.date}
                aria-current={day.isToday ? 'date' : undefined}
                className="aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-semibold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{
                  background: day.isSelected
                    ? ROYAL
                    : day.isToday
                      ? `${ROYAL}18`
                      : day.isCurrentMonth
                        ? 'var(--ack-surface-2)'
                        : 'transparent',
                  color: day.isSelected ? '#fff' : day.isToday ? ROYAL : day.isCurrentMonth ? 'var(--ack-heading)' : 'var(--ack-muted)',
                  opacity: isDisabled ? 0.3 : day.isCurrentMonth ? 1 : 0.45,
                  border: day.isToday && !day.isSelected ? `1.5px solid ${ROYAL}` : '1.5px solid transparent',
                }}
              >
                <span>{day.day}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
