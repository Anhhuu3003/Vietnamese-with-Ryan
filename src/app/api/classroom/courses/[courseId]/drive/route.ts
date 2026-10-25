import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getFolderFiles, shareFolderWithEmail, renameDriveFile } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập bằng Google trước.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const folderId = searchParams.get('folderId');

    if (!folderId) {
      return NextResponse.json(
        { error: 'Thiếu folderId của lớp học' },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedClient(session);
    const result = await getFolderFiles(auth, folderId);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Fetch drive files error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải tệp tin từ Google Drive', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập bằng Google trước.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { folderId, email, role } = body;

    if (!folderId || !email) {
      return NextResponse.json(
        { error: 'Thiếu folderId hoặc email giáo viên cần chia sẻ' },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedClient(session);
    const permission = await shareFolderWithEmail(
      auth,
      folderId,
      email.trim(),
      role || 'writer'
    );

    return NextResponse.json({
      success: true,
      message: `Đã chia sẻ quyền truy cập thư mục Google Drive cho giáo viên ${email}!`,
      permission,
    });
  } catch (error: any) {
    console.error('Share drive folder error:', error);
    return NextResponse.json(
      { error: 'Không thể phân quyền thư mục Google Drive', details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập bằng Google trước.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { fileId, newName } = body;

    if (!fileId || !newName?.trim()) {
      return NextResponse.json(
        { error: 'Thiếu fileId hoặc tên mới' },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedClient(session);
    const updated = await renameDriveFile(auth, fileId, newName.trim());

    return NextResponse.json({
      success: true,
      file: updated,
    });
  } catch (error: any) {
    console.error('Rename drive file error:', error);
    return NextResponse.json(
      { error: error.message || 'Không thể đổi tên tệp/thư mục Google Drive' },
      { status: 500 }
    );
  }
}
