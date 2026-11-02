import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, getAuthenticatedClient } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { getCourseWorkList, getCourseMaterials } from '@/lib/google-classroom';
import { deleteFlashcardsByActivityId } from '@/lib/flashcards-db';

export const dynamic = 'force-dynamic';

/**
 * Clean up extension activities whose corresponding Google Classroom coursework or material
 * has been deleted on Google Classroom. Also cleans up cascaded records (D1 student notebooks & logs for flashcards, quiz activities, etc.)
 */
async function cleanupOrphanedActivities(courseId: string, activeGoogleIds: Set<string>, supabase: any) {
  const { data: activities, error } = await supabase
    .from('class_extension_activities')
    .select('*')
    .eq('class_id', courseId);

  if (error || !activities || activities.length === 0) {
    return { cleanedCount: 0, activities: activities || [] };
  }

  // An activity is orphaned if it has a course_work_id that no longer exists in Google Classroom
  const orphaned = activities.filter(
    (act: any) => act.course_work_id && !activeGoogleIds.has(act.course_work_id)
  );

  if (orphaned.length > 0) {
    console.log(
      `[Extension Activities Sync] Detected ${orphaned.length} deleted Google Classroom activities for course ${courseId}. Cleaning up...`
    );

    for (const act of orphaned) {
      try {
        // 1. Delete from class_extension_activities central registry
        await supabase
          .from('class_extension_activities')
          .delete()
          .eq('id', act.id);

        // 2. Cascade cleanup for Flashcards (Cloudflare D1 student notebooks & review logs)
        if (act.module_type === 'FLASHCARD') {
          if (act.course_work_id) {
            await deleteFlashcardsByActivityId(act.course_work_id);
          }
          if (act.config?.activity_id) {
            await deleteFlashcardsByActivityId(act.config.activity_id);
          }
          if (act.config?.token) {
            await deleteFlashcardsByActivityId(act.config.token);
          }
        } else if (act.module_type === 'QUIZ') {
          // Cascade cleanup for Quiz
          if (act.course_work_id) {
            await supabase.from('class_quiz_activities').delete().eq('course_work_id', act.course_work_id);
          }
        }
      } catch (err: any) {
        console.warn(`Error cleaning up orphaned activity ${act.id}:`, err.message);
      }
    }

    const remaining = activities.filter((act: any) => !orphaned.some((o: any) => o.id === act.id));
    return { cleanedCount: orphaned.length, activities: remaining };
  }

  return { cleanedCount: 0, activities };
}

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // Attempt live synchronization with Google Classroom to purge any activities deleted on Google Classroom
    try {
      const auth = await getAuthenticatedClient(session);
      const [coursework, materialsResult] = await Promise.all([
        getCourseWorkList(auth, courseId).catch(() => null),
        getCourseMaterials(auth, courseId).catch(() => null),
      ]);

      if (coursework !== null && materialsResult !== null) {
        const activeGoogleIds = new Set<string>([
          ...coursework.map((cw: any) => cw.id),
          ...materialsResult.materials.map((m: any) => m.id),
        ]);

        const result = await cleanupOrphanedActivities(courseId, activeGoogleIds, supabase);
        return NextResponse.json({
          success: true,
          activities: result.activities,
          cleanedCount: result.cleanedCount,
        });
      }
    } catch (syncErr: any) {
      console.warn('Live Google Classroom check skipped during extension activities fetch:', syncErr.message);
    }

    // Fallback: standard fetch if Google live check could not run
    const { data: activities, error } = await supabase
      .from('class_extension_activities')
      .select('*')
      .eq('class_id', courseId);

    if (error) {
      console.error('Error fetching class_extension_activities:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      activities: activities || [],
    });
  } catch (err: any) {
    console.error('Extension activities GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải hoạt động mở rộng' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const body = await req.json();
    if (body.action === 'sync_cleanup' && Array.isArray(body.activeGoogleIds)) {
      const activeGoogleIds = new Set<string>(body.activeGoogleIds);
      const result = await cleanupOrphanedActivities(courseId, activeGoogleIds, supabase);
      return NextResponse.json({
        success: true,
        activities: result.activities,
        cleanedCount: result.cleanedCount,
      });
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 });
  } catch (err: any) {
    console.error('Extension activities POST error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi đồng bộ hoạt động mở rộng' }, { status: 500 });
  }
}
