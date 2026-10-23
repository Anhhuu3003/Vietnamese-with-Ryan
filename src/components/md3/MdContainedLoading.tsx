'use client';

import React from 'react';
import { MdCircularProgress } from '@/components/md3';

interface ContainedLoadingProps {
  label?: string;
  sublabel?: string;
  className?: string;
}

export default function MdContainedLoading({
  label = 'Đang tải dữ liệu...',
  sublabel,
  className = '',
}: ContainedLoadingProps) {
  return (
    <div className={`flex items-center justify-center py-12 px-4 ${className}`}>
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl p-6 sm:p-8 shadow-md flex flex-col items-center justify-center text-center space-y-4 max-w-xs w-full transition-all duration-300">
        <div className="w-12 h-12 flex items-center justify-center">
          <MdCircularProgress indeterminate />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-[var(--app-title)]">{label}</p>
          {sublabel && (
            <p className="text-xs text-[var(--app-text-secondary)]">{sublabel}</p>
          )}
        </div>
      </div>
    </div>
  );
}
