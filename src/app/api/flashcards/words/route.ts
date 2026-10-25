import { NextRequest, NextResponse } from 'next/server';
import {
  getWords,
  getWordById,
  createWord,
  updateWord,
  deleteWord,
} from '@/lib/flashcards-db';
import { FlashcardLevel } from '@/types/flashcards';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (id) {
      const word = await getWordById(id);
      if (!word) {
        return NextResponse.json({ error: 'Không tìm thấy từ vựng' }, { status: 404 });
      }
      return NextResponse.json({ word });
    }

    const topicId = searchParams.get('topicId') || undefined;
    const level = searchParams.get('level') || undefined;
    const search = searchParams.get('search') || undefined;

    const words = await getWords({ topicId, level, search });

    return NextResponse.json({ words });
  } catch (error: any) {
    console.error('Error fetching words:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch words' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      term,
      topic_id,
      level,
      meaning,
      example,
      image_url,
      audio_north_url,
      audio_central_url,
      audio_south_url,
    } = body;

    if (!term || !term.trim()) {
      return NextResponse.json({ error: 'Từ vựng không được để trống' }, { status: 400 });
    }
    if (!topic_id) {
      return NextResponse.json({ error: 'Vui lòng chọn chủ đề' }, { status: 400 });
    }
    if (!meaning || !meaning.trim()) {
      return NextResponse.json({ error: 'Ý nghĩa / dịch nghĩa không được để trống' }, { status: 400 });
    }

    const word = await createWord({
      term: term.trim(),
      topic_id,
      level: (level as FlashcardLevel) || 'A1',
      meaning: meaning.trim(),
      example: example?.trim() || null,
      image_url: image_url || null,
      audio_north_url: audio_north_url || null,
      audio_central_url: audio_central_url || null,
      audio_south_url: audio_south_url || null,
    });

    return NextResponse.json({ success: true, word });
  } catch (error: any) {
    console.error('Error creating word:', error);
    return NextResponse.json({ error: error.message || 'Failed to create word' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      term,
      topic_id,
      level,
      meaning,
      example,
      image_url,
      audio_north_url,
      audio_central_url,
      audio_south_url,
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID từ vựng' }, { status: 400 });
    }

    await updateWord(id, {
      term,
      topic_id,
      level,
      meaning,
      example,
      image_url,
      audio_north_url,
      audio_central_url,
      audio_south_url,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating word:', error);
    return NextResponse.json({ error: error.message || 'Failed to update word' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID từ vựng' }, { status: 400 });
    }

    await deleteWord(id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting word:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete word' }, { status: 500 });
  }
}
