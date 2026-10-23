'use client';

import React, { useState } from 'react';
import { MdFilledButton, MdTextButton, MdIconButton } from '@/components/md3';

export interface DatePickerValue {
  year: number;
  month: number; // 1-12
  day: number;
}

interface MdDatePickerProps {
  value?: DatePickerValue | null;
  onChange: (val: DatePickerValue | null) => void;
  onClose?: () => void;
  title?: string;
  lang?: 'vi' | 'en';
}

export default function MdDatePicker({
  value,
  onChange,
  onClose,
  title = 'Chọn ngày',
  lang = 'vi',
}: MdDatePickerProps) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState<number>(value?.year || today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>((value?.month ? value.month - 1 : today.getMonth()));
  const [selectedDay, setSelectedDay] = useState<DatePickerValue | null>(value || null);

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7; // Monday = 0

  function prevMonth() {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  }

  function nextMonth() {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  }

  function handleSelectDay(day: number) {
    setSelectedDay({
      year: currentYear,
      month: currentMonth + 1,
      day,
    });
  }

  function handleConfirm() {
    onChange(selectedDay);
    if (onClose) onClose();
  }

  function handleClear() {
    setSelectedDay(null);
    onChange(null);
    if (onClose) onClose();
  }

  const monthLabel = new Date(currentYear, currentMonth).toLocaleString(
    lang === 'vi' ? 'vi-VN' : 'en-US',
    { month: 'long', year: 'numeric' }
  );

  const selectedDateLabel = selectedDay
    ? new Date(selectedDay.year, selectedDay.month - 1, selectedDay.day).toLocaleDateString(
        lang === 'vi' ? 'vi-VN' : 'en-US',
        { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
      )
    : lang === 'vi'
    ? 'Chưa chọn ngày'
    : 'No date selected';

  const weekdays = lang === 'vi' ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full mx-auto space-y-4">
      {/* MD3 Date Picker Header */}
      <div className="bg-[var(--md-sys-color-surface-container)] p-5 border-b border-[var(--app-border)]">
        <p className="text-xs uppercase font-bold tracking-wider text-[var(--app-text-secondary)]">
          {title}
        </p>
        <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--app-title)] mt-1 capitalize">
          {selectedDateLabel}
        </h3>
      </div>

      {/* Month Navigation */}
      <div className="px-5 pt-2 flex items-center justify-between">
        <span className="font-bold text-sm capitalize text-[var(--app-text-primary)]">
          {monthLabel}
        </span>
        <div className="flex items-center space-x-1">
          <MdIconButton onClick={prevMonth} title="Previous month">
            <span className="material-symbols-outlined text-base">chevron_left</span>
          </MdIconButton>
          <MdIconButton onClick={nextMonth} title="Next month">
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </MdIconButton>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="px-4 grid grid-cols-7 text-center text-xs font-semibold text-[var(--app-text-secondary)]">
        {weekdays.map((w, i) => (
          <div key={i} className="py-1">
            {w}
          </div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="px-4 pb-2 grid grid-cols-7 gap-y-1 text-center">
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} className="w-10 h-10" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const isSelected =
            selectedDay?.year === currentYear &&
            selectedDay?.month === currentMonth + 1 &&
            selectedDay?.day === day;
          const isToday =
            today.getFullYear() === currentYear &&
            today.getMonth() === currentMonth &&
            today.getDate() === day;

          return (
            <button
              key={day}
              type="button"
              onClick={() => handleSelectDay(day)}
              className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-[var(--app-primary)] text-white dark:text-black font-bold shadow-sm'
                  : isToday
                  ? 'border border-[var(--app-primary)] text-[var(--app-primary)] font-bold'
                  : 'hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)]'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* MD3 Action Buttons */}
      <div className="p-4 border-t border-[var(--app-border)] flex items-center justify-between">
        <MdTextButton onClick={handleClear}>
          {lang === 'vi' ? 'Xoá hạn' : 'Clear'}
        </MdTextButton>
        <div className="flex items-center space-x-2">
          {onClose && (
            <MdTextButton onClick={onClose}>
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </MdTextButton>
          )}
          <MdFilledButton onClick={handleConfirm}>
            {lang === 'vi' ? 'Xác nhận' : 'OK'}
          </MdFilledButton>
        </div>
      </div>
    </div>
  );
}
