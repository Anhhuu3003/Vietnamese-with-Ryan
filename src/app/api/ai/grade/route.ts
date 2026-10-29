import { NextRequest, NextResponse } from 'next/server';
import {
  gradeOpenEndedAnswer,
  gradeAssignmentSubmission,
} from '@/lib/gemini-grader';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type = 'question' } = body;

    if (type === 'assignment') {
      const {
        assignmentTitle,
        assignmentDescription,
        maxPoints,
        studentName,
        submissionContent,
        rubric,
      } = body;

      if (!assignmentTitle || !submissionContent) {
        return NextResponse.json(
          { error: 'Thiếu thông tin tiêu đề bài tập hoặc nội dung bài làm của học sinh' },
          { status: 400 }
        );
      }

      const result = await gradeAssignmentSubmission({
        assignmentTitle,
        assignmentDescription,
        maxPoints,
        studentName,
        submissionContent,
        rubric,
      });

      return NextResponse.json({
        success: true,
        result,
      });
    }

    // Default: Open-ended question grading
    const {
      questionTitle,
      questionPrompt,
      studentAnswer,
      sampleAnswer,
      rubric,
      minWords,
      maxWords,
    } = body;

    if (!questionTitle || studentAnswer === undefined || studentAnswer === null) {
      return NextResponse.json(
        { error: 'Thiếu thông tin câu hỏi hoặc câu trả lời của học sinh' },
        { status: 400 }
      );
    }

    const result = await gradeOpenEndedAnswer({
      questionTitle,
      questionPrompt,
      studentAnswer: String(studentAnswer),
      sampleAnswer,
      rubric,
      minWords,
      maxWords,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (err: any) {
    console.error('API /api/ai/grade error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi xử lý chấm điểm bằng Gemini AI' },
      { status: 500 }
    );
  }
}
