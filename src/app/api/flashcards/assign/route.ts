import { NextRequest, NextResponse } from 'next/server';
import { assignWordsToStudents } from '@/lib/flashcards-db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { wordIds, topicId, classId, activityId, students } = body;

    if (!students || !Array.isArray(students) || students.length === 0) {
      return NextResponse.json({ error: 'Danh sách học sinh không được để trống' }, { status: 400 });
    }

    if (!topicId && (!wordIds || wordIds.length === 0)) {
      return NextResponse.json({ error: 'Vui lòng chọn từ vựng hoặc chủ đề để giao' }, { status: 400 });
    }

    const result = await assignWordsToStudents({
      wordIds,
      topicId,
      classId,
      activityId,
      students,
    });

    return NextResponse.json({
      success: true,
      assignedCount: result.assignedCount,
      studentsCount: result.studentsCount,
      message: `Đã giao thành công ${result.assignedCount} thẻ từ vựng cho ${result.studentsCount} học sinh.`,
    });
  } catch (error: any) {
    console.error('Error assigning flashcards:', error);
    return NextResponse.json({ error: error.message || 'Lỗi khi giao từ vựng' }, { status: 500 });
  }
}
