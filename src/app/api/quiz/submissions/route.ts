import { NextRequest, NextResponse } from 'next/server';
import {
  getQuizActivity,
  getQuizQuestions,
  recordQuizSubmission,
} from '@/lib/quiz-db';
import { gradeQuestionAnswer, QuestionGradeResult } from '@/lib/quiz-grader';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      activity_id,
      class_id,
      student_email,
      student_name,
      student_id,
      answers, // Record<string, any> -> questionId: studentAnswer
    } = body;

    if (!activity_id || !student_email || !answers) {
      return NextResponse.json(
        { error: 'Missing required fields: activity_id, student_email, answers' },
        { status: 400 }
      );
    }

    const activity = await getQuizActivity(activity_id);
    if (!activity) {
      return NextResponse.json({ error: 'Quiz activity not found' }, { status: 404 });
    }

    // Collect all questions for this quiz
    const questionIds: string[] = [];
    (activity.parts || []).forEach((part) => {
      (part.question_ids || []).forEach((qid) => {
        if (!questionIds.includes(qid)) questionIds.push(qid);
      });
    });

    const questions = await getQuizQuestions({ ids: questionIds });
    const questionMap = new Map<string, any>();
    questions.forEach((q) => questionMap.set(q.id, q));

    const results: Record<string, QuestionGradeResult> = {};
    let earnedPoints = 0;
    const totalPoints = questions.length;

    // Grade each question
    for (const q of questions) {
      const studentAns = answers[q.id];
      const gradeResult = await gradeQuestionAnswer(q, studentAns);
      results[q.id] = gradeResult;
      earnedPoints += gradeResult.score;
    }

    // Record submission and perform online CAT calibration in Supabase
    const submission = await recordQuizSubmission({
      class_id: class_id || activity.class_id,
      activity_id,
      student_id,
      student_name,
      student_email,
      answers,
      results,
      score: Math.round(earnedPoints * 10) / 10,
      total_points: totalPoints,
    });

    return NextResponse.json({
      success: true,
      submission,
      score: Math.round(earnedPoints * 10) / 10,
      total_points: totalPoints,
      percentage: totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0,
      results,
    });
  } catch (err: any) {
    console.error('Quiz submission error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
