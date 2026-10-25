import { NextRequest, NextResponse } from 'next/server';
import {
  getAllTopics,
  buildTopicTree,
  createTopic,
  updateTopic,
  deleteTopic,
} from '@/lib/flashcards-db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const asTree = searchParams.get('tree') === 'true';

    const topics = await getAllTopics();

    if (asTree) {
      const tree = buildTopicTree(topics);
      return NextResponse.json({ topics: tree });
    }

    return NextResponse.json({ topics });
  } catch (error: any) {
    console.error('Error fetching topics:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch topics' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, parent_id, description, icon, sort_order } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Tên chủ đề không được để trống' }, { status: 400 });
    }

    const topic = await createTopic({
      name: name.trim(),
      parent_id: parent_id || null,
      description: description?.trim() || null,
      icon: icon || null,
      sort_order: typeof sort_order === 'number' ? sort_order : 0,
    });

    return NextResponse.json({ success: true, topic });
  } catch (error: any) {
    console.error('Error creating topic:', error);
    return NextResponse.json({ error: error.message || 'Failed to create topic' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, parent_id, description, icon, sort_order } = body;

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID chủ đề' }, { status: 400 });
    }

    await updateTopic(id, {
      name,
      parent_id,
      description,
      icon,
      sort_order,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating topic:', error);
    return NextResponse.json({ error: error.message || 'Failed to update topic' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID chủ đề' }, { status: 400 });
    }

    await deleteTopic(id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting topic:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete topic' }, { status: 500 });
  }
}
