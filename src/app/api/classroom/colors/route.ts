import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { PRESET_COURSE_COLORS } from '@/lib/i18n';
import { getCurrentSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({
        colors: PRESET_COURSE_COLORS.map((c, i) => ({
          id: `preset-${i}`,
          name: c.name,
          hex: c.hex,
          order_index: i + 1,
          is_active: true,
        })),
        source: 'default',
      });
    }

    const { searchParams } = new URL(req.url);
    const onlyActive = searchParams.get('onlyActive') === 'true';

    let query = supabase.from('course_colors').select('*').order('order_index', { ascending: true });
    if (onlyActive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return NextResponse.json({
        colors: PRESET_COURSE_COLORS.map((c, i) => ({
          id: `preset-${i}`,
          name: c.name,
          hex: c.hex,
          order_index: i + 1,
          is_active: true,
        })),
        source: 'fallback',
      });
    }

    return NextResponse.json({
      colors: data,
      source: 'database',
    });
  } catch (err: any) {
    return NextResponse.json({
      colors: PRESET_COURSE_COLORS.map((c, i) => ({
        id: `preset-${i}`,
        name: c.name,
        hex: c.hex,
        order_index: i + 1,
        is_active: true,
      })),
      source: 'fallback',
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Supabase chưa được cấu hình' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const { name, hex, order_index, is_active } = body;

    if (!name?.trim() || !hex?.trim()) {
      return NextResponse.json(
        { error: 'Tên màu và mã HEX không được để trống' },
        { status: 400 }
      );
    }

    let cleanHex = hex.trim().toLowerCase();
    if (!cleanHex.startsWith('#')) {
      cleanHex = `#${cleanHex}`;
    }

    if (!/^#[0-9a-f]{3,8}$/i.test(cleanHex)) {
      return NextResponse.json(
        { error: 'Mã màu HEX không hợp lệ (ví dụ: #1967d2)' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('course_colors')
      .insert({
        name: name.trim(),
        hex: cleanHex,
        order_index: typeof order_index === 'number' ? order_index : 99,
        is_active: is_active !== false,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: 'Không thể lưu màu sắc', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      color: data,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Lỗi xử lý yêu cầu thêm màu', details: err.message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 503 });
    }

    const body = await req.json();
    const { id, name, hex, order_index, is_active } = body;

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID màu cần cập nhật' }, { status: 400 });
    }

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) updatePayload.name = name.trim();
    if (hex !== undefined) {
      let cleanHex = hex.trim().toLowerCase();
      if (!cleanHex.startsWith('#')) cleanHex = `#${cleanHex}`;
      if (!/^#[0-9a-f]{3,8}$/i.test(cleanHex)) {
        return NextResponse.json({ error: 'Mã màu HEX không hợp lệ' }, { status: 400 });
      }
      updatePayload.hex = cleanHex;
    }
    if (order_index !== undefined) updatePayload.order_index = Number(order_index);
    if (is_active !== undefined) updatePayload.is_active = Boolean(is_active);

    const { data, error } = await supabase
      .from('course_colors')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Không thể cập nhật màu', details: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      color: data,
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Lỗi cập nhật màu', details: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 503 });
    }

    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');

    if (!id) {
      try {
        const body = await req.json();
        id = body.id;
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID màu cần xoá' }, { status: 400 });
    }

    const { error } = await supabase.from('course_colors').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: 'Không thể xoá màu', details: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Đã xoá màu thành công',
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Lỗi xoá màu', details: err.message }, { status: 500 });
  }
}
