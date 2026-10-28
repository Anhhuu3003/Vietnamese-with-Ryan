import { NextRequest, NextResponse } from 'next/server';
import {
  startPlacementTestSession,
  processPlacementAnswer,
  getQuizQuestionById,
  getPlacementTestAttempts,
} from '@/lib/quiz-db';
import { gradeQuestionAnswer } from '@/lib/quiz-grader';
import { getSupabase } from '@/lib/supabase';
import { verifyRecaptchaToken } from '@/lib/recaptcha';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

    if (sessionId) {
      const supabase = getSupabase();
      if (!supabase) {
        return NextResponse.json({ error: 'Database not available' }, { status: 500 });
      }

      const { data: session, error } = await supabase
        .from('placement_tests')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (error || !session) {
        return NextResponse.json({ error: 'Session not found' }, { status: 404 });
      }

      return NextResponse.json({ session });
    }

    // Return list of attempts
    const level = searchParams.get('level') || undefined;
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;

    const attempts = await getPlacementTestAttempts({ level, status, search });
    return NextResponse.json({ attempts });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'start') {
      const { student_id, student_name, student_email, recaptcha_token } = body;
      const resolvedName = (student_name || '').trim() || 'Học sinh';

      // Verify Google reCAPTCHA v3
      if (recaptcha_token) {
        const verification = await verifyRecaptchaToken(recaptcha_token, 'placement_test_start');
        if (!verification.isValid) {
          return NextResponse.json(
            { error: verification.error || 'Xác thực reCAPTCHA không hợp lệ. Vui lòng thử lại.' },
            { status: 403 }
          );
        }
      }

      const { session, firstQuestion } = await startPlacementTestSession({
        student_id,
        student_name: resolvedName,
        student_email,
      });

      return NextResponse.json({
        success: true,
        session,
        currentQuestion: firstQuestion,
      });
    }

    if (action === 'answer') {
      const { sessionId, questionId, studentAnswer } = body;
      if (!sessionId || !questionId) {
        return NextResponse.json(
          { error: 'Missing sessionId or questionId' },
          { status: 400 }
        );
      }

      const question = await getQuizQuestionById(questionId);
      if (!question) {
        return NextResponse.json({ error: 'Question not found' }, { status: 404 });
      }

      // Grade answer
      const gradeResult = await gradeQuestionAnswer(question, studentAnswer);

      // Process answer in CAT engine
      const result = await processPlacementAnswer(
        sessionId,
        questionId,
        studentAnswer,
        gradeResult.isCorrect,
        gradeResult.score
      );

      return NextResponse.json({
        success: true,
        session: result.session,
        gradeResult,
        nextQuestion: result.nextQuestion,
        isComplete: result.isComplete,
        finalLevel: result.finalLevel,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Placement test API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
