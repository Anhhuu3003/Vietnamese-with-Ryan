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
}: ContainedLoadingProps) {
  return <FullPageLoader label={label} sublabel={sublabel} fullPage={true} />;
}
