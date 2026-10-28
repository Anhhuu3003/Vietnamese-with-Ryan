import { NextRequest, NextResponse } from 'next/server';
import {
  getQuizQuestions,
  upsertQuizQuestion,
  CEFRLevel,
  QuestionType,
} from '@/lib/quiz-db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category_id = searchParams.get('category_id') || undefined;
    const level = (searchParams.get('level') as CEFRLevel) || undefined;
    const qtype = (searchParams.get('qtype') as QuestionType) || undefined;
    const search = searchParams.get('search') || undefined;
    const idsParam = searchParams.get('ids');
    const ids = idsParam ? idsParam.split(',').filter(Boolean) : undefined;

    const questions = await getQuizQuestions({
      category_id,
      level,
      qtype,
      search,
      ids,
    });

    return NextResponse.json({ questions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.title || !body.level || !body.qtype) {
      return NextResponse.json(
        { error: 'Missing required fields: title, level, qtype' },
        { status: 400 }
      );
    }
    const question = await upsertQuizQuestion(body);
    return NextResponse.json({ success: true, question });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
