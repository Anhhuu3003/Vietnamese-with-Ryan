import { NextRequest, NextResponse } from 'next/server';
import {
  getStudentNotebook,
  getStudentNotebookStats,
  recordStudentReview,
} from '@/lib/flashcards-db';
import { FlashcardReviewAction } from '@/types/flashcards';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');
    const filter = (searchParams.get('filter') as 'all' | 'due') || 'all';
    const activityId = searchParams.get('activity_id') || searchParams.get('activityId');
    const includeStats = searchParams.get('stats') === 'true';

    if (!email) {
      return NextResponse.json({ error: 'Email học sinh không được để trống' }, { status: 400 });
    }

    const items = await getStudentNotebook(email, filter, activityId);

    let stats = null;
    if (includeStats) {
      stats = await getStudentNotebookStats(email, activityId);
    }

    return NextResponse.json({ items, stats });
  } catch (error: any) {
    console.error('Error fetching notebook:', error);
    return NextResponse.json({ error: error.message || 'Lỗi khi tải sổ tay' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, wordId, action, activity_id, activityId, isPreview } = body;
    const resolvedActivityId = activity_id || activityId || null;

    if (!email || !wordId || !action) {
      return NextResponse.json({ error: 'Thiếu thông tin email, wordId hoặc action' }, { status: 400 });
    }

    // Teacher Preview Mode: do not persist review actions to database
    if (isPreview) {
      return NextResponse.json({ success: true, preview: true });
    }

    const validActions: FlashcardReviewAction[] = ['swipe_right', 'swipe_left', 'swipe_up', 'swipe_down'];
    if (!validActions.includes(action)) {
      return NextResponse.json({ error: 'Thao tác review không hợp lệ' }, { status: 400 });
    }

    const result = await recordStudentReview(email, wordId, action, resolvedActivityId);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error recording review:', error);
    return NextResponse.json({ error: error.message || 'Lỗi khi ghi nhận ôn tập' }, { status: 500 });
  }
}
