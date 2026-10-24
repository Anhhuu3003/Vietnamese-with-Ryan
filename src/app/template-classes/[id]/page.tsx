'use client';

import React, { Suspense } from 'react';
import TemplateClassesPage from '../page';
import MdContainedLoading from '@/components/md3/MdContainedLoading';

export default function TemplateClassWorkspaceDynamicPage() {
  return (
    <Suspense fallback={<MdContainedLoading label="Đang tải lớp học mẫu..." fullPage />}>
      <TemplateClassesPage />
    </Suspense>
  );
}
