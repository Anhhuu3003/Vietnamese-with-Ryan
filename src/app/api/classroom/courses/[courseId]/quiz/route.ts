import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, getAuthenticatedClient, getAppUrl } from '@/lib/auth';
import { createCourseWorkItem } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { upsertQuizActivity, QuizPart } from '@/lib/quiz-db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session || !session.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId } = await params;
    const body = await req.json();

    const {
      title = 'Quiz | Bài kiểm tra',
      description = '',
      topicId,
      dueDate,
      dueTime,
      parts = [],
      time_limit_minutes = 0,
      passing_score = 0,
    } = body;

    if (!title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề không được để trống' }, { status: 400 });
    }

    // Determine the base app URL for attachment link
    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    let baseUrl = origin;
    if (!baseUrl && host) {
      const proto =
        req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
      baseUrl = `${proto}://${host}`;
    }
    if (!baseUrl) {
      baseUrl = getAppUrl();
    }

    // First create a temporary or draft activity record to get its ID
    const initialActivity = await upsertQuizActivity({
      class_id: courseId,
      title: title.trim(),
      description: description.trim(),
      parts: parts as QuizPart[],
      time_limit_minutes,
      passing_score,
    });

    if (!initialActivity) {
      throw new Error('Could not create quiz activity in database');
    }

    const attachUrl = `${baseUrl}/quiz?classId=${courseId}&activityId=${initialActivity.id}`;

    // Create Google Classroom CourseWork with native attached link
    const auth = await getAuthenticatedClient(session);
    const coursework = await createCourseWorkItem(auth, courseId, {
      title: title.trim(),
      description: (description !== undefined && description !== null) ? description.trim() : '',
      topicId: topicId || undefined,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      link: attachUrl,
      state: 'PUBLISHED',
      maxPoints: 100,
    });

    const courseWorkId = coursework.id;
    if (!courseWorkId) {
      throw new Error('Google Classroom did not return coursework ID');
    }

    // Update activity record with courseWorkId
    const updatedActivity = await upsertQuizActivity({
      id: initialActivity.id,
      class_id: courseId,
      course_work_id: courseWorkId,
      title: title.trim(),
      description: description.trim(),
      parts: parts as QuizPart[],
      time_limit_minutes,
      passing_score,
      config: {
        attachUrl,
      },
    });

    return NextResponse.json({
      success: true,
      coursework,
      activity: updatedActivity,
    });
  } catch (err: any) {
    console.error('Error creating quiz activity:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to create quiz activity' },
      { status: 500 }
    );
  }
}
