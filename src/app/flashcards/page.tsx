'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import FullPageLoader from '@/components/FullPageLoader';

function FlashcardsRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const classId = searchParams.get('classId') || searchParams.get('courseId');
    const token = searchParams.get('token');
    const activityId = searchParams.get('activityId') || searchParams.get('activity');

    async function redirect() {
      if (!classId) {
        router.replace('/classes');
        return;
      }

      // If activityId is directly available in URL
      if (activityId) {
        router.replace(`/classes?classId=${encodeURIComponent(classId)}&flashcard=${encodeURIComponent(activityId)}`);
        return;
      }

      // If token is provided, look up the activity by token
      if (token) {
        try {
          const res = await fetch(`/api/classroom/courses/${encodeURIComponent(classId)}/flashcards?token=${encodeURIComponent(token)}`);
          const data = await res.json();
          if (data?.activityId) {
            router.replace(`/classes?classId=${encodeURIComponent(classId)}&flashcard=${encodeURIComponent(data.activityId)}`);
            return;
          }
        } catch (err) {
          console.warn('Failed to resolve flashcard activity by token:', err);
        }
      }

      // Fallback: open flashcards in this class
      router.replace(`/classes?classId=${encodeURIComponent(classId)}&flashcard=true`);
    }

    redirect();
  }, [router, searchParams]);

  return <FullPageLoader label="Đang chuyển hướng đến Sổ tay Flashcards..." />;
}

export default function FlashcardsRedirectPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Đang chuyển hướng đến Sổ tay Flashcards..." />}>
      <FlashcardsRedirectContent />
    </Suspense>
  );
}
