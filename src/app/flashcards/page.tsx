'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import FullPageLoader from '@/components/FullPageLoader';

export default function FlashcardsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/classes');
  }, [router]);

  return <FullPageLoader label="Đang chuyển hướng đến Lớp học..." />;
}
