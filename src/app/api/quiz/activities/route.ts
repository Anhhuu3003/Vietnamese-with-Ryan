import { NextRequest, NextResponse } from 'next/server';
import {
  getQuizActivity,
  getQuizActivityByCourseWork,
  upsertQuizActivity,
  getQuizQuestions,
} from '@/lib/quiz-db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const activityId = searchParams.get('id');
    const classId = searchParams.get('classId');
    const courseWorkId = searchParams.get('courseWorkId');

    let activity = null;
    if (activityId) {
      activity = await getQuizActivity(activityId);
    } else if (classId && courseWorkId) {
      activity = await getQuizActivityByCourseWork(classId, courseWorkId);
    }

    if (!activity) {
      return NextResponse.json({ error: 'Quiz activity not found' }, { status: 404 });
    }

    // Collect all question IDs from all parts
    const questionIds: string[] = [];
    (activity.parts || []).forEach((part) => {
      (part.question_ids || []).forEach((qid) => {
        if (!questionIds.includes(qid)) questionIds.push(qid);
      });
    });

    const questions = questionIds.length > 0 ? await getQuizQuestions({ ids: questionIds }) : [];

    return NextResponse.json({ activity, questions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.class_id || !body.title) {
      return NextResponse.json(
        { error: 'Missing required fields: class_id, title' },
        { status: 400 }
      );
    }
    const saved = await upsertQuizActivity(body);
    return NextResponse.json({ success: true, activity: saved });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
