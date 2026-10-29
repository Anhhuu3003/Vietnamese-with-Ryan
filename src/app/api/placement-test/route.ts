import { NextRequest, NextResponse } from 'next/server';
import {
  startPlacementTestSession,
  createPlacementCandidate,
  processPlacementAnswer,
  getQuizQuestionById,
  getPlacementTestAttempts,
  deletePlacementTestAttempt,
} from '@/lib/quiz-db';
import { gradeQuestionAnswer } from '@/lib/quiz-grader';
import { getSupabase } from '@/lib/supabase';
import { verifyRecaptchaToken } from '@/lib/recaptcha';
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter';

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

    const candidateNumber =
      searchParams.get('candidateNumber') ||
      searchParams.get('candidate_number') ||
      searchParams.get('candidate-number');

    if (candidateNumber) {
      const supabase = getSupabase();
      if (!supabase) {
        return NextResponse.json({ error: 'Database not available' }, { status: 500 });
      }

      const cleaned = candidateNumber.replace(/\D/g, '').slice(0, 8);
      if (cleaned.length !== 8) {
        return NextResponse.json(
          { error: 'Số báo danh phải bao gồm đúng 8 chữ số.' },
          { status: 400 }
        );
      }

      const { data: candidate, error } = await supabase
        .from('placement_tests')
        .select('id, candidate_number, student_name, status, estimated_level')
        .eq('candidate_number', cleaned)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !candidate) {
        return NextResponse.json(
          { error: 'Số báo danh không hợp lệ hoặc chưa được giáo viên cấp.' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        candidate: {
          id: candidate.id,
          candidate_number: candidate.candidate_number,
          student_name: candidate.student_name,
          status: candidate.status,
          estimated_level: candidate.estimated_level,
        },
      });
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
    const clientIp = getClientIp(req);
    const body = await req.json();
    const { action } = body;

    if (action === 'create_candidate') {
      const { candidate_number, student_name } = body;
      const cleaned = String(candidate_number || '').trim().replace(/\D/g, '');
      const name = String(student_name || '').trim();

      if (!/^\d{8}$/.test(cleaned)) {
        return NextResponse.json(
          { error: 'Số báo danh phải bao gồm đúng 8 chữ số.' },
          { status: 400 }
        );
      }
      if (!name) {
        return NextResponse.json(
          { error: 'Vui lòng nhập họ và tên thí sinh.' },
          { status: 400 }
        );
      }

      try {
        const session = await createPlacementCandidate({
          candidate_number: cleaned,
          student_name: name,
        });

        return NextResponse.json({ success: true, session });
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || 'Lỗi khi tạo số báo danh cho thí sinh.' },
          { status: 400 }
        );
      }
    }

    if (action === 'start') {
      // 1. IP Rate Limiting: max 8 starts per 10 minutes per IP
      const rateLimit = checkRateLimit(clientIp, 'placement_start', 8, 10 * 60 * 1000);
      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            error: `Bạn đã tạo quá nhiều lượt kiểm tra trong thời gian ngắn. Vui lòng đợi ${rateLimit.retryAfterSeconds} giây và thử lại.`,
          },
          { status: 429 }
        );
      }

      const { candidate_number, recaptcha_token, self_rating } = body;
      const cleanedCandidateNumber = String(candidate_number || '').trim().replace(/\D/g, '');

      if (!/^\d{8}$/.test(cleanedCandidateNumber)) {
        return NextResponse.json(
          { error: 'Số báo danh không hợp lệ. Vui lòng nhập đúng 8 chữ số do giáo viên cấp.' },
          { status: 400 }
        );
      }

      // 2. Mandatory reCAPTCHA v3 Verification (Unless authenticated teacher/admin)
      if (!recaptcha_token) {
        return NextResponse.json(
          { error: 'Bắt buộc xác thực bảo mật reCAPTCHA v3 để bắt đầu bài thi.' },
          { status: 403 }
        );
      }

      const verification = await verifyRecaptchaToken(recaptcha_token, 'placement_test_start');
      if (!verification.isValid) {
        return NextResponse.json(
          { error: verification.error || 'Xác thực reCAPTCHA không hợp lệ hoặc phát hiện bot.' },
          { status: 403 }
        );
      }

      try {
        const { session, firstQuestion } = await startPlacementTestSession({
          candidate_number: cleanedCandidateNumber,
          self_rating: typeof self_rating === 'number' ? self_rating : 1,
        });

        return NextResponse.json({
          success: true,
          session,
          currentQuestion: firstQuestion,
        });
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || 'Số báo danh không hợp lệ hoặc chưa được giáo viên cấp.' },
          { status: 400 }
        );
      }
    }

    if (action === 'answer') {
      // 1. IP Rate Limiting: max 80 answers per minute per IP
      const rateLimit = checkRateLimit(clientIp, 'placement_answer', 80, 60 * 1000);
      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            error: `Tần suất gửi câu trả lời quá nhanh. Vui lòng đợi ${rateLimit.retryAfterSeconds} giây.`,
          },
          { status: 429 }
        );
      }

      const { sessionId, questionId, studentAnswer } = body;
      if (!sessionId || !questionId) {
        return NextResponse.json(
          { error: 'Missing sessionId or questionId' },
          { status: 400 }
        );
      }

      // 2. Validate session status from database to prevent replay or post-completion tampering
      const supabase = getSupabase();
      if (supabase) {
        const { data: currentSession, error: sErr } = await supabase
          .from('placement_tests')
          .select('status, questions_administered')
          .eq('id', sessionId)
          .single();

        if (sErr || !currentSession) {
          return NextResponse.json({ error: 'Phiên kiểm tra không tồn tại hoặc đã bị hủy.' }, { status: 404 });
        }

        if (currentSession.status === 'completed') {
          return NextResponse.json({ error: 'Bài kiểm tra này đã kết thúc.' }, { status: 400 });
        }

        if (Array.isArray(currentSession.questions_administered) && currentSession.questions_administered.includes(questionId)) {
          return NextResponse.json({ error: 'Câu hỏi này đã được ghi nhận câu trả lời.' }, { status: 400 });
        }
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

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id') || searchParams.get('sessionId');

    if (!id) {
      try {
        const body = await req.json();
        id = body?.id || body?.sessionId;
      } catch {
        // no body provided
      }
    }

    if (!id) {
      return NextResponse.json({ error: 'Thiếu mã lượt làm bài (id)' }, { status: 400 });
    }

    await deletePlacementTestAttempt(id);
    return NextResponse.json({ success: true, message: 'Đã xóa lượt làm bài' });
  } catch (err: any) {
    console.error('Error deleting placement test attempt:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
