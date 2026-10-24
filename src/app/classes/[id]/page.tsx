'use client';

import React, { Suspense } from 'react';
import ClassesPage from '../page';
import MdContainedLoading from '@/components/md3/MdContainedLoading';

export default function ClassWorkspaceDynamicPage() {
  return (
    <Suspense fallback={<MdContainedLoading label="Đang tải lớp học..." fullPage />}>
      <ClassesPage />
    </Suspense>
  );
}
