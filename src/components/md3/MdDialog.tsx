'use client';

import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface MdDialogProps {
  open?: boolean;
  onClose?: () => void;
  children?: React.ReactNode;
  className?: string;
  maxWidth?: string;
  zIndex?: number;
}

export default function MdDialog({
  open = false,
  onClose,
  children,
  className = '',
  maxWidth = 'max-w-lg',
  zIndex = 100,
}: MdDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      document.body.style.overflow = '';
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (open) {
      setVisible(true);
      document.body.style.overflow = 'hidden';

      const frame1 = requestAnimationFrame(() => {
        const frame2 = requestAnimationFrame(() => {
          setIsActive(true);
        });
        return () => cancelAnimationFrame(frame2);
      });

      return () => {
        cancelAnimationFrame(frame1);
      };
    } else {
      setIsActive(false);
      closeTimerRef.current = setTimeout(() => {
        setVisible(false);
        document.body.style.overflow = '';
      }, 180);
    }
  }, [open, mounted]);

  // Handle ESC key press
  useEffect(() => {
    if (!open || !visible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, visible, onClose]);

  if (!mounted || (!open && !visible)) return null;

  // Extract slotted children (headline, content, actions) or regular children
  let headlineSlot: React.ReactNode = null;
  let contentSlot: React.ReactNode = null;
  let actionsSlot: React.ReactNode = null;
  const regularChildren: React.ReactNode[] = [];

  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child)) {
      const slot = (child.props as any)?.slot;
      if (slot === 'headline') {
        headlineSlot = child;
      } else if (slot === 'content') {
        contentSlot = child;
      } else if (slot === 'actions') {
        actionsSlot = child;
      } else {
        regularChildren.push(child);
      }
    } else if (child) {
      regularChildren.push(child);
    }
  });

  const dialogElement = (
    <div
      className={`fixed inset-0 flex items-center justify-center p-4 select-none transition-opacity duration-200 ${
        isActive
          ? 'bg-black/60 backdrop-blur-xs opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      style={{ zIndex }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl w-full ${maxWidth} overflow-hidden flex flex-col md-elevation-5 select-text transition-all duration-250 transform will-change-transform ${
          isActive
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 -translate-y-2'
        } ${className}`}
        style={{
          transitionTimingFunction: isActive
            ? 'cubic-bezier(0.05, 0.7, 0.1, 1.0)' // MD3 Emphasized Decelerate
            : 'cubic-bezier(0.3, 0, 0.8, 0.15)', // MD3 Emphasized Accelerate
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {headlineSlot && (
          <div className="px-6 pt-6 pb-2 font-bold text-lg text-[var(--app-title)]">
            {headlineSlot}
          </div>
        )}

        {(contentSlot || regularChildren.length > 0) && (
          <div className="px-6 py-2 flex-1 overflow-y-auto max-h-[calc(85vh-140px)]">
            {contentSlot}
            {regularChildren}
          </div>
        )}

        {actionsSlot && (
          <div className="px-6 pt-3 pb-6 flex items-center justify-end space-x-2">
            {actionsSlot}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(dialogElement, document.body);
}
