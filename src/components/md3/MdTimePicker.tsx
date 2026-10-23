'use client';

import React, { useState } from 'react';
import { MdFilledButton, MdTextButton, MdIconButton } from '@/components/md3';

export interface TimePickerValue {
  hours: number; // 0-23
  minutes: number; // 0-59
}

interface MdTimePickerProps {
  value?: TimePickerValue | null;
  onChange: (val: TimePickerValue | null) => void;
  onClose?: () => void;
  title?: string;
  lang?: 'vi' | 'en';
}

export default function MdTimePicker({
  value,
  onChange,
  onClose,
  title = 'Chọn giờ',
  lang = 'vi',
}: MdTimePickerProps) {
  const initialHours = value?.hours !== undefined ? value.hours : 23;
  const initialMinutes = value?.minutes !== undefined ? value.minutes : 59;

  const [mode, setMode] = useState<'hours' | 'minutes'>('hours');
  const [selectedHour24, setSelectedHour24] = useState<number>(initialHours);
  const [selectedMinute, setSelectedMinute] = useState<number>(initialMinutes);
  const [isPM, setIsPM] = useState<boolean>(initialHours >= 12);
  const [isDialMode, setIsDialMode] = useState<boolean>(true);

  // 12-hour format representation
  const hour12 = selectedHour24 % 12 === 0 ? 12 : selectedHour24 % 12;

  function selectHour(h12: number) {
    const h24 = isPM ? (h12 === 12 ? 12 : h12 + 12) : h12 === 12 ? 0 : h12;
    setSelectedHour24(h24);
    // After picking hour, smoothly transition to picking minutes in MD3 style
    setMode('minutes');
  }

  function selectMinute(m: number) {
    setSelectedMinute(m);
  }

  function togglePeriod(pm: boolean) {
    setIsPM(pm);
    if (pm && selectedHour24 < 12) {
      setSelectedHour24(selectedHour24 + 12);
    } else if (!pm && selectedHour24 >= 12) {
      setSelectedHour24(selectedHour24 - 12);
    }
  }

  function handleConfirm() {
    onChange({
      hours: selectedHour24,
      minutes: selectedMinute,
    });
    if (onClose) onClose();
  }

  function handleClear() {
    onChange(null);
    if (onClose) onClose();
  }

  // Dial angles
  const hourAngle = (hour12 % 12) * 30; // 360 / 12 = 30 deg
  const minuteAngle = selectedMinute * 6; // 360 / 60 = 6 deg
  const activeAngle = mode === 'hours' ? hourAngle : minuteAngle;

  const hoursList = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const minutesList = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  return (
    <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl overflow-hidden shadow-2xl max-w-sm w-full mx-auto space-y-4">
      {/* MD3 Time Picker Header */}
      <div className="bg-[var(--md-sys-color-surface-container)] p-5 border-b border-[var(--app-border)]">
        <p className="text-xs uppercase font-bold tracking-wider text-[var(--app-text-secondary)]">
          {title}
        </p>
        <div className="flex items-center justify-between mt-3">
          {/* Time Display Pills */}
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setMode('hours')}
              className={`px-4 py-2.5 rounded-2xl text-3xl font-black transition-all ${
                mode === 'hours'
                  ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-md'
                  : 'bg-[var(--app-card-bg)] text-[var(--app-text-primary)] border border-[var(--app-border)]'
              }`}
            >
              {String(hour12).padStart(2, '0')}
            </button>
            <span className="text-2xl font-bold text-[var(--app-text-secondary)]">:</span>
            <button
              type="button"
              onClick={() => setMode('minutes')}
              className={`px-4 py-2.5 rounded-2xl text-3xl font-black transition-all ${
                mode === 'minutes'
                  ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-md'
                  : 'bg-[var(--app-card-bg)] text-[var(--app-text-primary)] border border-[var(--app-border)]'
              }`}
            >
              {String(selectedMinute).padStart(2, '0')}
            </button>
          </div>

          {/* AM / PM Segmented Control */}
          <div className="flex flex-col rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] overflow-hidden">
            <button
              type="button"
              onClick={() => togglePeriod(false)}
              className={`px-3 py-1.5 text-xs font-bold transition-colors ${
                !isPM
                  ? 'bg-[var(--app-primary)] text-white dark:text-black'
                  : 'text-[var(--app-text-secondary)] hover:bg-[var(--md-sys-color-surface-container)]'
              }`}
            >
              AM
            </button>
            <button
              type="button"
              onClick={() => togglePeriod(true)}
              className={`px-3 py-1.5 text-xs font-bold transition-colors border-t border-[var(--app-border)] ${
                isPM
                  ? 'bg-[var(--app-primary)] text-white dark:text-black'
                  : 'text-[var(--app-text-secondary)] hover:bg-[var(--md-sys-color-surface-container)]'
              }`}
            >
              PM
            </button>
          </div>
        </div>
      </div>

      {/* Clock Dial View or Keyboard Input View */}
      {isDialMode ? (
        <div className="py-4 flex justify-center">
          <div className="relative w-64 h-64 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] select-none">
            {/* Center Pivot */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[var(--app-primary)] z-20" />

            {/* Rotating Clock Hand */}
            <div
              className="absolute top-1/2 left-1/2 origin-bottom -translate-x-1/2 pointer-events-none transition-transform duration-200"
              style={{
                height: '92px',
                width: '2px',
                backgroundColor: 'var(--app-primary)',
                transform: `translateX(-50%) translateY(-100%) rotate(${activeAngle}deg)`,
                transformOrigin: 'bottom center',
              }}
            >
              {/* Circular selector pin at hand tip */}
              <div
                className="absolute -top-4 -left-4 w-9 h-9 rounded-full bg-[var(--app-primary)] shadow-md flex items-center justify-center text-xs font-black text-white dark:text-black"
                style={{
                  transform: `rotate(-${activeAngle}deg)`,
                }}
              >
                {mode === 'hours' ? hour12 : String(selectedMinute).padStart(2, '0')}
              </div>
            </div>

            {/* Dial Numbers */}
            {mode === 'hours'
              ? hoursList.map((h, i) => {
                  const angle = (i * 30 - 90) * (Math.PI / 180);
                  const radius = 96;
                  const x = 128 + radius * Math.cos(angle);
                  const y = 128 + radius * Math.sin(angle);
                  const isCur = hour12 === h;

                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => selectHour(h)}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-xs font-bold transition-transform ${
                        isCur ? 'text-transparent' : 'text-[var(--app-text-primary)] hover:scale-110'
                      }`}
                      style={{ left: `${x}px`, top: `${y}px` }}
                    >
                      {h}
                    </button>
                  );
                })
              : minutesList.map((m, i) => {
                  const angle = (i * 30 - 90) * (Math.PI / 180);
                  const radius = 96;
                  const x = 128 + radius * Math.cos(angle);
                  const y = 128 + radius * Math.sin(angle);
                  const isCur = selectedMinute === m;

                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => selectMinute(m)}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-xs font-bold transition-transform ${
                        isCur ? 'text-transparent' : 'text-[var(--app-text-primary)] hover:scale-110'
                      }`}
                      style={{ left: `${x}px`, top: `${y}px` }}
                    >
                      {String(m).padStart(2, '0')}
                    </button>
                  );
                })}
          </div>
        </div>
      ) : (
        /* Keyboard Direct Time Input Mode */
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                {lang === 'vi' ? 'Giờ (0 - 23)' : 'Hours (0 - 23)'}
              </label>
              <input
                type="number"
                min={0}
                max={23}
                value={selectedHour24}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(23, Number(e.target.value)));
                  setSelectedHour24(val);
                  setIsPM(val >= 12);
                }}
                className="w-full px-3 py-2 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-center text-xl font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                {lang === 'vi' ? 'Phút (0 - 59)' : 'Minutes (0 - 59)'}
              </label>
              <input
                type="number"
                min={0}
                max={59}
                value={selectedMinute}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(59, Number(e.target.value)));
                  setSelectedMinute(val);
                }}
                className="w-full px-3 py-2 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-center text-xl font-bold"
              />
            </div>
          </div>
        </div>
      )}

      {/* MD3 Action & Mode Toggle Buttons */}
      <div className="p-4 border-t border-[var(--app-border)] flex items-center justify-between">
        <div className="flex items-center space-x-1">
          <MdIconButton
            onClick={() => setIsDialMode(!isDialMode)}
            title={isDialMode ? 'Switch to keyboard input' : 'Switch to dial picker'}
          >
            <span className="material-symbols-outlined text-base">
              {isDialMode ? 'keyboard' : 'schedule'}
            </span>
          </MdIconButton>
          <MdTextButton onClick={handleClear}>
            {lang === 'vi' ? 'Xoá' : 'Clear'}
          </MdTextButton>
        </div>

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
