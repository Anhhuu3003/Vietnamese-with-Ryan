import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string | null;
  descriptionHeading?: string | null;
  room?: string | null;
  enrollmentCode?: string | null;
  alternateLink?: string | null;
  courseState?: string | null;
}

export interface ClassroomStudent {
  id: string;
  courseId: string;
  fullName: string;
  email?: string | null;
  photoUrl?: string | null;
}

export interface ClassroomCourseWork {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  maxPoints?: number | null;
  workType?: string | null;
  state?: string | null;
  alternateLink?: string | null;
  creationTime?: string | null;
}

export interface ClassroomSubmission {
  id: string;
  courseId: string;
  courseWorkId: string;
  userId: string;
  state?: string | null;
  draftGrade?: number | null;
  assignedGrade?: number | null;
  alternateLink?: string | null;
  studentName?: string;
  studentEmail?: string;
  studentPhoto?: string;
}

export function getClassroomClient(auth: OAuth2Client) {
  return google.classroom({ version: 'v1', auth });
}

export async function getTeacherCourses(auth: OAuth2Client): Promise<ClassroomCourse[]> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.courses.list({
    teacherId: 'me',
    courseStates: ['ACTIVE'],
  });

  const courses = response.data.courses || [];
  return courses.map((c) => ({
    id: c.id || '',
    name: c.name || 'Chưa đặt tên',
    section: c.section || null,
    descriptionHeading: c.descriptionHeading || null,
    room: c.room || null,
    enrollmentCode: c.enrollmentCode || null,
    alternateLink: c.alternateLink || null,
    courseState: c.courseState || 'ACTIVE',
  }));
}

export async function getCourseStudents(
  auth: OAuth2Client,
  courseId: string
): Promise<ClassroomStudent[]> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.courses.students.list({
    courseId,
    pageSize: 100,
  });

  const students = response.data.students || [];
  return students.map((s) => ({
    id: s.userId || '',
    courseId,
    fullName: s.profile?.name?.fullName || 'Học sinh',
    email: s.profile?.emailAddress || null,
    photoUrl: s.profile?.photoUrl || null,
  }));
}

export async function getCourseWorkList(
  auth: OAuth2Client,
  courseId: string
): Promise<ClassroomCourseWork[]> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.courses.courseWork.list({
    courseId,
    courseWorkStates: ['PUBLISHED'],
    pageSize: 100,
  });

  const works = response.data.courseWork || [];
  return works.map((w) => ({
    id: w.id || '',
    courseId,
    title: w.title || 'Bài tập không tên',
    description: w.description || null,
    maxPoints: w.maxPoints || 100,
    workType: w.workType || 'ASSIGNMENT',
    state: w.state || 'PUBLISHED',
    alternateLink: w.alternateLink || null,
    creationTime: w.creationTime || null,
  }));
}

export async function createCourseWorkItem(
  auth: OAuth2Client,
  courseId: string,
  params: {
    title: string;
    description?: string;
    maxPoints?: number;
  }
): Promise<ClassroomCourseWork> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.courses.courseWork.create({
    courseId,
    requestBody: {
      title: params.title,
      description: params.description || '',
      maxPoints: params.maxPoints ?? 100,
      workType: 'ASSIGNMENT',
      state: 'PUBLISHED',
    },
  });

  const w = response.data;
  return {
    id: w.id || '',
    courseId,
    title: w.title || params.title,
    description: w.description || null,
    maxPoints: w.maxPoints || 100,
    workType: w.workType || 'ASSIGNMENT',
    state: w.state || 'PUBLISHED',
    alternateLink: w.alternateLink || null,
    creationTime: w.creationTime || null,
  };
}

export async function getCourseWorkSubmissions(
  auth: OAuth2Client,
  courseId: string,
  courseWorkId: string
): Promise<ClassroomSubmission[]> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.courses.courseWork.studentSubmissions.list({
    courseId,
    courseWorkId,
  });

  const subs = response.data.studentSubmissions || [];
  return subs.map((sub) => ({
    id: sub.id || '',
    courseId,
    courseWorkId,
    userId: sub.userId || '',
    state: sub.state || null,
    draftGrade: sub.draftGrade ?? null,
    assignedGrade: sub.assignedGrade ?? null,
    alternateLink: sub.alternateLink || null,
  }));
}

export async function syncGradeToGoogleClassroom(
  auth: OAuth2Client,
  params: {
    courseId: string;
    courseWorkId: string;
    submissionId?: string;
    userId?: string;
    assignedGrade: number;
    draftGrade?: number;
    returnSubmission?: boolean;
  }
) {
  const classroom = getClassroomClient(auth);
  const { courseId, courseWorkId, assignedGrade, returnSubmission } = params;
  let submissionId = params.submissionId;

  // If submissionId is not provided, locate it by userId
  if (!submissionId && params.userId) {
    const listRes = await classroom.courses.courseWork.studentSubmissions.list({
      courseId,
      courseWorkId,
      userId: params.userId,
    });
    const found = listRes.data.studentSubmissions?.[0];
    if (!found?.id) {
      throw new Error(`Không tìm thấy bài nộp của học sinh (userId: ${params.userId})`);
    }
    submissionId = found.id;
  }

  if (!submissionId) {
    throw new Error('Thiếu submissionId hoặc userId để đồng bộ điểm');
  }

  const draftGrade = params.draftGrade ?? assignedGrade;

  let patchRes;
  try {
    // 1. First attempt: patch both draftGrade and assignedGrade
    patchRes = await classroom.courses.courseWork.studentSubmissions.patch({
      courseId,
      courseWorkId,
      id: submissionId,
      updateMask: 'draftGrade,assignedGrade',
      requestBody: {
        draftGrade,
        assignedGrade,
      },
    });
  } catch (err: any) {
    const errorMsg = err.response?.data?.error?.message || err.message || '';
    
    // If it's a project permission denied error, throw with clear explanation
    if (
      errorMsg.includes('@ProjectPermissionDenied') ||
      errorMsg.includes('Developer Console project is not permitted')
    ) {
      throw new Error(
        'Google Classroom chặn quyền: Bài tập này được tạo trước đó trên web Google Classroom. Theo quy định của Google, chỉ những bài tập được TẠO TỪ CHÍNH ỨNG DỤNG NÀY (bằng nút "+ Tạo hoạt động mới" ở tab Hoạt động) mới được phép cập nhật điểm qua API.'
      );
    }

    // If it's not a permission issue, try updating draftGrade only
    console.warn('Retrying patch with draftGrade only because:', errorMsg);
    patchRes = await classroom.courses.courseWork.studentSubmissions.patch({
      courseId,
      courseWorkId,
      id: submissionId,
      updateMask: 'draftGrade',
      requestBody: {
        draftGrade,
      },
    });
  }

  let returnRes = null;
  // 2. If returnSubmission is requested, return the graded assignment to student
  if (returnSubmission) {
    try {
      returnRes = await classroom.courses.courseWork.studentSubmissions.return({
        courseId,
        courseWorkId,
        id: submissionId,
        requestBody: {},
      });
    } catch (retErr: any) {
      console.warn('Google Classroom return submission notice:', retErr?.message || retErr);
    }
  }

  return {
    submissionId,
    updated: patchRes.data,
    returned: returnRes ? true : false,
    assignedGrade,
    draftGrade,
  };
}
