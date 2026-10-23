'use client';

import React, { useEffect } from 'react';
import { MdTextButton, MdIconButton } from '@/components/md3';

export interface SnackbarProps {
  open: boolean;
  message: string;
  type?: 'info' | 'success' | 'error' | 'warning';
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
  duration?: number;
}

export default function MdSnackbar({
  open,
  message,
  type = 'info',
  actionLabel,
  onAction,
  onClose,
  duration = 4500,
}: SnackbarProps) {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  if (!open) return null;

  const iconName = {
    info: 'info',
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
  }[type];

  const iconColor = {
    info: 'text-blue-400',
    success: 'text-emerald-400',
    error: 'text-red-400',
    warning: 'text-amber-400',
  }[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between gap-4 px-4 py-3 min-w-[320px] max-w-md w-auto rounded-2xl shadow-xl transition-all duration-300 md-motion-emphasized bg-[#1f1f23] text-white dark:bg-[#2b2d35] dark:text-[#f3f4f6] border border-white/10"
      style={{
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
      }}
    >
      <div className="flex items-center space-x-3 text-sm font-medium leading-snug">
        <span className={`material-symbols-outlined text-xl flex-shrink-0 ${iconColor}`}>
          {iconName}
        </span>
        <span className="line-clamp-2">{message}</span>
      </div>

      <div className="flex items-center space-x-1 flex-shrink-0">
        {actionLabel && (
          <MdTextButton
            onClick={() => {
              if (onAction) onAction();
              onClose();
            }}
            style={{
              '--md-text-button-label-text-color': '#ffc000',
            } as React.CSSProperties}
          >
            {actionLabel}
          </MdTextButton>
        )}
        <MdIconButton onClick={onClose} title="Dismiss">
          <span className="material-symbols-outlined text-white/70 text-lg">close</span>
        </MdIconButton>
      </div>
    </div>
  );
}
