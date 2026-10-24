'use client';

import React from 'react';
import FullPageLoader from '@/components/FullPageLoader';

interface ContainedLoadingProps {
  label?: string;
  sublabel?: string;
  className?: string;
  fullPage?: boolean;
}

export default function MdContainedLoading({
  label = 'Đang tải dữ liệu...',
  sublabel,
  className = '',
  fullPage = false,
}: ContainedLoadingProps) {
  if (fullPage) {
    return <FullPageLoader label={label} sublabel={sublabel} fullPage={true} />;
  }

  return (
    <div className={`flex items-center justify-center py-12 px-4 ${className}`}>
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl p-6 sm:p-8 shadow-md flex flex-col items-center justify-center text-center max-w-sm w-full transition-all duration-300">
        <FullPageLoader label={label} sublabel={sublabel} fullPage={false} />
      </div>
    </div>
  );
}
