import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string | null;
  descriptionHeading?: string | null;
  description?: string | null;
  room?: string | null;
  enrollmentCode?: string | null;
  alternateLink?: string | null;
  courseState?: string | null;
  calendarId?: string | null;
  teacherFolder?: {
    id?: string | null;
    title?: string | null;
    alternateLink?: string | null;
  } | null;
  gradebookSettings?: {
    calculationType?: string | null;
    displaySetting?: string | null;
    gradeCategories?: Array<{
      id?: string;
      name: string;
      weight?: number;
      defaultGradeDenominator?: number;
    }>;
  } | null;
}

export interface ClassroomTeacher {
  id: string;
  courseId: string;
  fullName: string;
  email?: string | null;
  photoUrl?: string | null;
}

export interface ClassroomStudent {
  id: string;
  courseId: string;
  fullName: string;
  email?: string | null;
  photoUrl?: string | null;
}

export interface ClassroomInvitation {
  id?: string | null;
  userId?: string | null;
  courseId?: string | null;
  role?: string | null;
}

export interface ClassroomTopic {
  id: string;
  courseId: string;
  name: string;
  updateTime?: string | null;
}

export interface ClassroomCourseWork {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  maxPoints?: number | null;
  workType?: string | null; // 'ASSIGNMENT' | 'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION'
  state?: string | null; // 'PUBLISHED' | 'DRAFT' | 'SCHEDULED' | 'DELETED'
  scheduledTime?: string | null;
  topicId?: string | null;
  alternateLink?: string | null;
  creationTime?: string | null;
  updateTime?: string | null;
  multipleChoiceQuestion?: { choices?: string[] } | null;
  materials?: any[];
  dueDate?: {
    year?: number | null;
    month?: number | null;
    day?: number | null;
  } | null;
  dueTime?: {
    hours?: number | null;
    minutes?: number | null;
  } | null;
  gradeCategoryId?: string | null;
  gradeCategory?: {
    id?: string | null;
    name?: string | null;
    weight?: number | null;
    defaultGradeDenominator?: number | null;
  } | null;
}

export interface ClassroomMaterial {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  topicId?: string | null;
  state?: string | null; // 'PUBLISHED' | 'DRAFT' | 'SCHEDULED' | 'DELETED'
  scheduledTime?: string | null;
  alternateLink?: string | null;
  creationTime?: string | null;
  updateTime?: string | null;
  materials?: any[];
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
    calendarId: c.calendarId || null,
    description: c.description || null,
    teacherFolder: c.teacherFolder
      ? {
          id: c.teacherFolder.id || null,
          title: c.teacherFolder.title || null,
          alternateLink: c.teacherFolder.alternateLink || null,
        }
      : null,
    gradebookSettings: c.gradebookSettings
      ? {
          calculationType: (c.gradebookSettings as any).calculationType || null,
          displaySetting: (c.gradebookSettings as any).displaySetting || null,
          gradeCategories: (c.gradebookSettings as any).gradeCategories?.map((g: any) => ({
            id: g.id || '',
            name: g.name || '',
            weight: g.weight !== undefined && g.weight !== null ? Number(g.weight) / 100 : 0,
            defaultGradeDenominator: g.defaultGradeDenominator || 100,
          })) || [],
        }
      : null,
  }));
}

export async function getStudentCourses(auth: OAuth2Client): Promise<ClassroomCourse[]> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.courses.list({
    studentId: 'me',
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
    calendarId: c.calendarId || null,
    description: c.description || null,
    teacherFolder: c.teacherFolder
      ? {
          id: c.teacherFolder.id || null,
          title: c.teacherFolder.title || null,
          alternateLink: c.teacherFolder.alternateLink || null,
        }
      : null,
    gradebookSettings: c.gradebookSettings
      ? {
          calculationType: (c.gradebookSettings as any).calculationType || null,
          displaySetting: (c.gradebookSettings as any).displaySetting || null,
          gradeCategories: (c.gradebookSettings as any).gradeCategories?.map((g: any) => ({
            id: g.id || '',
            name: g.name || '',
            weight: g.weight !== undefined && g.weight !== null ? Number(g.weight) / 100 : 0,
            defaultGradeDenominator: g.defaultGradeDenominator || 100,
          })) || [],
        }
      : null,
  }));
}

export async function getCourseDetails(
  auth: OAuth2Client,
  courseId: string
): Promise<ClassroomCourse> {
  const classroom = getClassroomClient(auth);
  const res = await classroom.courses.get({ id: courseId });
  const c = res.data;
  return {
    id: c.id || courseId,
    name: c.name || '',
    section: c.section || null,
    descriptionHeading: c.descriptionHeading || null,
    description: c.description || null,
    room: c.room || null,
    enrollmentCode: c.enrollmentCode || null,
    alternateLink: c.alternateLink || null,
    courseState: c.courseState || 'ACTIVE',
    calendarId: c.calendarId || null,
    teacherFolder: c.teacherFolder
      ? {
          id: c.teacherFolder.id || null,
          title: c.teacherFolder.title || null,
          alternateLink: c.teacherFolder.alternateLink || null,
        }
      : null,
    gradebookSettings: c.gradebookSettings
      ? {
          calculationType: (c.gradebookSettings as any).calculationType || null,
          displaySetting: (c.gradebookSettings as any).displaySetting || null,
          gradeCategories: (c.gradebookSettings as any).gradeCategories?.map((g: any) => ({
            id: g.id || '',
            name: g.name || '',
            weight: g.weight !== undefined && g.weight !== null ? Number(g.weight) / 100 : 0,
            defaultGradeDenominator: g.defaultGradeDenominator || 100,
          })) || [],
        }
      : null,
  };
}

export async function createNewCourse(
  auth: OAuth2Client,
  courseData: {
    name: string;
    section?: string;
    descriptionHeading?: string;
    description?: string;
    room?: string;
  }
): Promise<ClassroomCourse> {
  const classroom = getClassroomClient(auth);
  let res;
  try {
    res = await classroom.courses.create({
      requestBody: {
        name: courseData.name,
        section: courseData.section,
        descriptionHeading: courseData.descriptionHeading,
        description: courseData.description,
        room: courseData.room,
        ownerId: 'me',
        courseState: 'ACTIVE',
      },
    });
  } catch (err: any) {
    // If courseState: 'ACTIVE' is rejected for consumer personal Google accounts, retry without courseState (defaults to PROVISIONED)
    if (
      err?.message?.includes('courseState') ||
      err?.message?.includes('PROVISIONED') ||
      err?.status === 400 ||
      err?.code === 400
    ) {
      res = await classroom.courses.create({
        requestBody: {
          name: courseData.name,
          section: courseData.section,
          descriptionHeading: courseData.descriptionHeading,
          description: courseData.description,
          room: courseData.room,
          ownerId: 'me',
        },
      });
    } else {
      throw err;
    }
  }

  const c = res.data;
  return {
    id: c.id || '',
    name: c.name || '',
    section: c.section || null,
    descriptionHeading: c.descriptionHeading || null,
    room: c.room || null,
    enrollmentCode: c.enrollmentCode || null,
    alternateLink: c.alternateLink || null,
    courseState: c.courseState || 'ACTIVE',
    calendarId: c.calendarId || null,
    description: c.description || null,
    teacherFolder: c.teacherFolder
      ? {
          id: c.teacherFolder.id || null,
          title: c.teacherFolder.title || null,
          alternateLink: c.teacherFolder.alternateLink || null,
        }
      : null,
  };
}

export async function updateCourseDetails(
  auth: OAuth2Client,
  courseId: string,
  updates: {
    name?: string;
    section?: string;
    descriptionHeading?: string;
    description?: string;
    room?: string;
  }
): Promise<ClassroomCourse> {
  const classroom = getClassroomClient(auth);
  const updateMask: string[] = [];
  const requestBody: any = {};

  if (updates.name !== undefined) {
    updateMask.push('name');
    requestBody.name = updates.name;
  }
  if (updates.section !== undefined) {
    updateMask.push('section');
    requestBody.section = updates.section;
  }
  if (updates.descriptionHeading !== undefined) {
    updateMask.push('descriptionHeading');
    requestBody.descriptionHeading = updates.descriptionHeading;
  }
  if (updates.description !== undefined) {
    updateMask.push('description');
    requestBody.description = updates.description;
  }
  if (updates.room !== undefined) {
    updateMask.push('room');
    requestBody.room = updates.room;
  }

  const res = await classroom.courses.patch({
    id: courseId,
    updateMask: updateMask.join(','),
    requestBody,
  });

  const c = res.data;
  return {
    id: c.id || courseId,
    name: c.name || '',
    section: c.section || null,
    descriptionHeading: c.descriptionHeading || null,
    description: c.description || null,
    room: c.room || null,
    enrollmentCode: c.enrollmentCode || null,
    alternateLink: c.alternateLink || null,
    courseState: c.courseState || 'ACTIVE',
    calendarId: c.calendarId || null,
    teacherFolder: c.teacherFolder
      ? {
          id: c.teacherFolder.id || null,
          title: c.teacherFolder.title || null,
          alternateLink: c.teacherFolder.alternateLink || null,
        }
      : null,
  };
}

export function formatPhotoUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  return trimmed;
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
    photoUrl: formatPhotoUrl(s.profile?.photoUrl),
  }));
}

export async function getCourseTeachers(
  auth: OAuth2Client,
  courseId: string
): Promise<ClassroomTeacher[]> {
  try {
    const classroom = getClassroomClient(auth);
    const response = await classroom.courses.teachers.list({
      courseId,
      pageSize: 50,
    });

    const teachers = response.data.teachers || [];
    return teachers.map((t) => ({
      id: t.userId || '',
      courseId,
      fullName: t.profile?.name?.fullName || 'Giáo viên',
      email: t.profile?.emailAddress || null,
      photoUrl: formatPhotoUrl(t.profile?.photoUrl),
    }));
  } catch (err) {
    console.warn('Failed to fetch teachers:', err);
    return [];
  }
}

export async function createCourseInvitation(
  auth: OAuth2Client,
  courseId: string,
  role: 'TEACHER' | 'STUDENT',
  email: string
): Promise<ClassroomInvitation> {
  const classroom = getClassroomClient(auth);
  const response = await classroom.invitations.create({
    requestBody: {
      courseId,
      role,
      userId: email.trim(),
    },
  });

  return {
    id: response.data.id,
    userId: response.data.userId,
    courseId: response.data.courseId,
    role: response.data.role,
  };
}

export async function listCourseInvitations(
  auth: OAuth2Client,
  courseId: string
): Promise<ClassroomInvitation[]> {
  try {
    const classroom = getClassroomClient(auth);
    const response = await classroom.invitations.list({
      courseId,
    });
    const items = response.data.invitations || [];
    return items.map((inv) => ({
      id: inv.id,
      userId: inv.userId,
      courseId: inv.courseId,
      role: inv.role,
    }));
  } catch (err) {
    console.warn('Failed to list invitations:', err);
    return [];
  }
}

// ==========================================
// TOPICS (CHỦ ĐỀ)
// ==========================================
export async function getCourseTopics(
  auth: OAuth2Client,
  courseId: string
): Promise<{ topics: ClassroomTopic[]; needReauth?: boolean }> {
  const classroom = getClassroomClient(auth);
  try {
    const res = await classroom.courses.topics.list({ courseId, pageSize: 100 });
    const rawTopics = (res.data as any).topic || (res.data as any).topics || [];
    return {
      topics: rawTopics.map((t: any) => ({
        id: t.topicId || '',
        courseId,
        name: t.name || 'Chủ đề không tên',
        updateTime: t.updateTime || null,
      })),
      needReauth: false,
    };
  } catch (err: any) {
    console.warn('Get topics error:', err?.message);
    const msg = err?.response?.data?.error?.message || err?.message || '';
    const isScope = msg.includes('insufficient') || msg.includes('403') || msg.includes('scope');
    return {
      topics: [],
      needReauth: isScope,
    };
  }
}

export async function createTopic(
  auth: OAuth2Client,
  courseId: string,
  name: string
): Promise<ClassroomTopic> {
  const classroom = getClassroomClient(auth);
  const res = await classroom.courses.topics.create({
    courseId,
    requestBody: { name: name.trim() },
  });
  return {
    id: res.data.topicId || '',
    courseId,
    name: res.data.name || name,
    updateTime: res.data.updateTime || null,
  };
}

export async function updateTopic(
  auth: OAuth2Client,
  courseId: string,
  topicId: string,
  name: string
): Promise<ClassroomTopic> {
  const classroom = getClassroomClient(auth);
  const res = await classroom.courses.topics.patch({
    courseId,
    id: topicId,
    updateMask: 'name',
    requestBody: { name: name.trim() },
  });
  return {
    id: res.data.topicId || topicId,
    courseId,
    name: res.data.name || name,
    updateTime: res.data.updateTime || null,
  };
}

export async function deleteTopic(
  auth: OAuth2Client,
  courseId: string,
  topicId: string
) {
  const classroom = getClassroomClient(auth);
  return await classroom.courses.topics.delete({ courseId, id: topicId });
}

// ==========================================
// COURSEWORK (BÀI TẬP, TRẮC NGHIỆM, CÂU HỎI)
// ==========================================
export async function getCourseWorkList(
  auth: OAuth2Client,
  courseId: string
): Promise<ClassroomCourseWork[]> {
  const classroom = getClassroomClient(auth);
  let response;
  try {
    response = await classroom.courses.courseWork.list({
      courseId,
      courseWorkStates: ['PUBLISHED', 'DRAFT'],
      pageSize: 100,
    });
  } catch (err: any) {
    console.warn('Fallback courseWork list with PUBLISHED filter (e.g. for student):', err?.message);
    response = await classroom.courses.courseWork.list({
      courseId,
      courseWorkStates: ['PUBLISHED'],
      pageSize: 100,
    });
  }

  const works = (response.data as any).courseWork || (response.data as any).courseWorks || [];
  return works.map((w: any) => {
    const isScheduled = Boolean(w.scheduledTime) && (w.state === 'DRAFT' || w.state === 'SCHEDULED');
    const resolvedState = isScheduled ? 'SCHEDULED' : (w.state || 'PUBLISHED');

    return {
      id: w.id || '',
      courseId,
      title: w.title || 'Bài tập không tên',
      description: w.description || null,
      maxPoints: (w.maxPoints !== undefined && w.maxPoints !== null && Number(w.maxPoints) > 0) ? Number(w.maxPoints) : 0,
      workType: w.workType || 'ASSIGNMENT',
      state: resolvedState,
      scheduledTime: w.scheduledTime || null,
      topicId: w.topicId || null,
      alternateLink: w.alternateLink || null,
      creationTime: w.creationTime || null,
      updateTime: w.updateTime || null,
      multipleChoiceQuestion: (w.multipleChoiceQuestion as any) || null,
      materials: w.materials || [],
      dueDate: w.dueDate || null,
      dueTime: w.dueTime || null,
      gradeCategoryId: (w as any).gradeCategoryId || w.gradeCategory?.id || null,
      gradeCategory: w.gradeCategory
        ? {
            id: w.gradeCategory.id || null,
            name: w.gradeCategory.name || null,
            weight: w.gradeCategory.weight || null,
            defaultGradeDenominator: w.gradeCategory.defaultGradeDenominator || null,
          }
        : null,
    };
  });
}

export async function createCourseWorkItem(
  auth: OAuth2Client,
  courseId: string,
  params: {
    title: string;
    description?: string;
    maxPoints?: number;
    workType?: 'ASSIGNMENT' | 'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION';
    topicId?: string;
    choices?: string[];
    link?: string;
    dueDate?: { year: number; month: number; day: number };
    dueTime?: { hours?: number; minutes?: number };
    state?: 'PUBLISHED' | 'DRAFT' | 'SCHEDULED';
    scheduledTime?: string;
  }
): Promise<ClassroomCourseWork> {
  const classroom = getClassroomClient(auth);
  const workType = params.workType || 'ASSIGNMENT';

  const materials: any[] = [];
  if (params.link?.trim()) {
    materials.push({ link: { url: params.link.trim() } });
  }

  const isScheduled = params.state === 'SCHEDULED' || Boolean(params.scheduledTime);
  const requestBody: any = {
    title: params.title.trim(),
    description: params.description || '',
    maxPoints: params.maxPoints ?? 100,
    workType,
    state: isScheduled ? 'DRAFT' : (params.state || 'PUBLISHED'),
    topicId: params.topicId || undefined,
    materials: materials.length > 0 ? materials : undefined,
  };

  if (params.scheduledTime) {
    requestBody.scheduledTime = params.scheduledTime;
  }

  if (workType === 'MULTIPLE_CHOICE_QUESTION' && params.choices && params.choices.length > 0) {
    requestBody.multipleChoiceQuestion = {
      choices: params.choices.filter((c) => c.trim().length > 0),
    };
  }

  if (params.dueDate) {
    requestBody.dueDate = {
      year: params.dueDate.year,
      month: params.dueDate.month,
      day: params.dueDate.day,
    };
    if (params.dueTime) {
      requestBody.dueTime = {
        hours: params.dueTime.hours,
        minutes: params.dueTime.minutes,
      };
    } else {
      // Google Classroom API requires dueTime when dueDate is provided.
      // Default to 23:59 (whole day deadline) matching Google Classroom web UI behavior.
      requestBody.dueTime = {
        hours: 23,
        minutes: 59,
      };
    }
  }

  const response = await classroom.courses.courseWork.create({
    courseId,
    requestBody,
  });

  const w = response.data;
  const isCreatedScheduled = Boolean(w.scheduledTime) || isScheduled;
  return {
    id: w.id || '',
    courseId,
    title: w.title || params.title,
    description: w.description || null,
    maxPoints: (w.maxPoints !== undefined && w.maxPoints !== null && Number(w.maxPoints) > 0) ? Number(w.maxPoints) : 0,
    workType: w.workType || workType,
    state: isCreatedScheduled ? 'SCHEDULED' : (w.state || params.state || 'PUBLISHED'),
    scheduledTime: w.scheduledTime || params.scheduledTime || null,
    topicId: w.topicId || null,
    alternateLink: w.alternateLink || null,
    creationTime: w.creationTime || null,
    updateTime: w.updateTime || null,
    dueDate: (w.dueDate as any) || (params.dueDate as any) || null,
    dueTime: (w.dueTime as any) || (params.dueTime as any) || null,
    multipleChoiceQuestion: (w.multipleChoiceQuestion as any) || null,
  };
}

export async function updateCourseWorkItem(
  auth: OAuth2Client,
  courseId: string,
  courseWorkId: string,
  params: {
    title: string;
    description?: string;
    maxPoints?: number;
    topicId?: string | null;
    dueDate?: { year: number; month: number; day: number } | null;
    dueTime?: { hours?: number; minutes?: number } | null;
    state?: 'PUBLISHED' | 'DRAFT' | 'SCHEDULED';
    scheduledTime?: string | null;
  }
): Promise<ClassroomCourseWork> {
  const classroom = getClassroomClient(auth);
  const updateMaskParts = ['title', 'description', 'maxPoints'];
  if (params.topicId !== undefined) {
    updateMaskParts.push('topicId');
  }

  const requestBody: any = {
    title: params.title.trim(),
    description: params.description || '',
    maxPoints: params.maxPoints ?? 100,
    topicId: params.topicId || '',
  };

  if (params.dueDate !== undefined) {
    updateMaskParts.push('dueDate');
    updateMaskParts.push('dueTime');
    if (params.dueDate) {
      requestBody.dueDate = params.dueDate;
      requestBody.dueTime = params.dueTime || { hours: 23, minutes: 59 };
    } else {
      // Clear both date and time in Google Classroom
      requestBody.dueDate = null;
      requestBody.dueTime = null;
    }
  } else if (params.dueTime !== undefined) {
    updateMaskParts.push('dueTime');
    requestBody.dueTime = params.dueTime || { hours: 23, minutes: 59 };
  }
  if (params.state) {
    updateMaskParts.push('state');
    requestBody.state = params.state === 'SCHEDULED' ? 'DRAFT' : params.state;
  }
  if (params.scheduledTime !== undefined) {
    updateMaskParts.push('scheduledTime');
    requestBody.scheduledTime = params.scheduledTime;
  }

  const response = await classroom.courses.courseWork.patch({
    courseId,
    id: courseWorkId,
    updateMask: updateMaskParts.join(','),
    requestBody,
  });

  const w = response.data;
  const isCreatedScheduled = Boolean(w.scheduledTime) || Boolean(params.scheduledTime);
  return {
    id: w.id || courseWorkId,
    courseId,
    title: w.title || params.title,
    description: w.description || null,
    maxPoints: (w.maxPoints !== undefined && w.maxPoints !== null && Number(w.maxPoints) > 0) ? Number(w.maxPoints) : 0,
    workType: w.workType || 'ASSIGNMENT',
    state: isCreatedScheduled ? 'SCHEDULED' : (w.state || params.state || 'PUBLISHED'),
    scheduledTime: w.scheduledTime || params.scheduledTime || null,
    topicId: w.topicId || null,
    alternateLink: w.alternateLink || null,
    creationTime: w.creationTime || null,
    updateTime: w.updateTime || null,
    dueDate: (w.dueDate as any) || (params.dueDate as any) || null,
    dueTime: (w.dueTime as any) || (params.dueTime as any) || null,
    gradeCategoryId: (w as any).gradeCategoryId || w.gradeCategory?.id || null,
    gradeCategory: w.gradeCategory || null,
  };
}

export async function deleteCourseWorkItem(
  auth: OAuth2Client,
  courseId: string,
  courseWorkId: string
) {
  const classroom = getClassroomClient(auth);
  return await classroom.courses.courseWork.delete({
    courseId,
    id: courseWorkId,
  });
}

// ==========================================
// COURSEWORK MATERIALS (TÀI LIỆU)
// ==========================================
export async function getCourseMaterials(
  auth: OAuth2Client,
  courseId: string
): Promise<{ materials: ClassroomMaterial[]; needReauth?: boolean }> {
  const classroom = getClassroomClient(auth);
  try {
    let response;
    try {
      response = await classroom.courses.courseWorkMaterials.list({
        courseId,
        courseWorkMaterialStates: ['PUBLISHED', 'DRAFT'],
        pageSize: 100,
      });
    } catch (errState: any) {
      console.warn('Fallback courseWorkMaterials with PUBLISHED filter (e.g. for student):', errState?.message);
      response = await classroom.courses.courseWorkMaterials.list({
        courseId,
        courseWorkMaterialStates: ['PUBLISHED'],
        pageSize: 100,
      });
    }

    const materials = (response.data as any).courseWorkMaterial || (response.data as any).courseWorkMaterials || [];
    return {
      materials: materials.map((m: any) => {
        const isScheduled = Boolean(m.scheduledTime) && (m.state === 'DRAFT' || m.state === 'SCHEDULED');
        const resolvedState = isScheduled ? 'SCHEDULED' : (m.state || 'PUBLISHED');

        return {
          id: m.id || '',
          courseId,
          title: m.title || 'Tài liệu không tên',
          description: m.description || null,
          topicId: m.topicId || null,
          state: resolvedState,
          scheduledTime: m.scheduledTime || null,
          alternateLink: m.alternateLink || null,
          creationTime: m.creationTime || null,
          updateTime: m.updateTime || null,
          materials: m.materials || [],
        };
      }),
      needReauth: false,
    };
  } catch (err: any) {
    console.warn('Get course materials error:', err?.message);
    const msg = err?.response?.data?.error?.message || err?.message || '';
    const isScope = msg.includes('insufficient') || msg.includes('403') || msg.includes('scope');
    return {
      materials: [],
      needReauth: isScope,
    };
  }
}

export async function createMaterialItem(
  auth: OAuth2Client,
  courseId: string,
  params: {
    title: string;
    description?: string;
    topicId?: string;
    link?: string;
    state?: 'PUBLISHED' | 'DRAFT' | 'SCHEDULED';
    scheduledTime?: string;
  }
): Promise<ClassroomMaterial> {
  const classroom = getClassroomClient(auth);
  const materials: any[] = [];
  if (params.link?.trim()) {
    materials.push({ link: { url: params.link.trim() } });
  }

  const isScheduled = params.state === 'SCHEDULED' || Boolean(params.scheduledTime);
  const requestBody: any = {
    title: params.title.trim(),
    description: params.description || '',
    topicId: params.topicId || undefined,
    materials: materials.length > 0 ? materials : undefined,
    state: isScheduled ? 'DRAFT' : (params.state || 'PUBLISHED'),
  };

  if (params.scheduledTime) {
    requestBody.scheduledTime = params.scheduledTime;
  }

  const response = await classroom.courses.courseWorkMaterials.create({
    courseId,
    requestBody,
  });

  const m = response.data;
  const isCreatedScheduled = Boolean(m.scheduledTime) || isScheduled;
  return {
    id: m.id || '',
    courseId,
    title: m.title || params.title,
    description: m.description || null,
    topicId: m.topicId || null,
    state: isCreatedScheduled ? 'SCHEDULED' : (m.state || params.state || 'PUBLISHED'),
    scheduledTime: m.scheduledTime || params.scheduledTime || null,
    alternateLink: m.alternateLink || null,
    creationTime: m.creationTime || null,
    updateTime: m.updateTime || null,
    materials: m.materials || [],
  };
}

export async function updateMaterialItem(
  auth: OAuth2Client,
  courseId: string,
  materialId: string,
  params: {
    title: string;
    description?: string;
    topicId?: string | null;
    state?: 'PUBLISHED' | 'DRAFT' | 'SCHEDULED';
    scheduledTime?: string | null;
  }
): Promise<ClassroomMaterial> {
  const classroom = getClassroomClient(auth);
  const updateMaskParts = ['title', 'description'];
  if (params.topicId !== undefined) {
    updateMaskParts.push('topicId');
  }

  const requestBody: any = {
    title: params.title.trim(),
    description: params.description || '',
    topicId: params.topicId || '',
  };

  if (params.state) {
    updateMaskParts.push('state');
    requestBody.state = params.state === 'SCHEDULED' ? 'DRAFT' : params.state;
  }
  if (params.scheduledTime !== undefined) {
    updateMaskParts.push('scheduledTime');
    requestBody.scheduledTime = params.scheduledTime;
  }

  const response = await classroom.courses.courseWorkMaterials.patch({
    courseId,
    id: materialId,
    updateMask: updateMaskParts.join(','),
    requestBody,
  });

  const m = response.data;
  const isCreatedScheduled = Boolean(m.scheduledTime) || Boolean(params.scheduledTime);
  return {
    id: m.id || materialId,
    courseId,
    title: m.title || params.title,
    description: m.description || null,
    topicId: m.topicId || null,
    state: isCreatedScheduled ? 'SCHEDULED' : (m.state || params.state || 'PUBLISHED'),
    scheduledTime: m.scheduledTime || params.scheduledTime || null,
    alternateLink: m.alternateLink || null,
    creationTime: m.creationTime || null,
    updateTime: m.updateTime || null,
    materials: m.materials || [],
  };
}

export async function deleteMaterialItem(
  auth: OAuth2Client,
  courseId: string,
  materialId: string
) {
  const classroom = getClassroomClient(auth);
  return await classroom.courses.courseWorkMaterials.delete({
    courseId,
    id: materialId,
  });
}

// ==========================================
// SUBMISSIONS & GRADES
// ==========================================
export async function getCourseWorkSubmissions(
  auth: OAuth2Client,
  courseId: string,
  courseWorkId: string,
  userId?: string
): Promise<ClassroomSubmission[]> {
  const classroom = getClassroomClient(auth);
  const params: any = {
    courseId,
    courseWorkId,
  };
  if (userId) {
    params.userId = userId;
  }
  const response = await classroom.courses.courseWork.studentSubmissions.list(params);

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

// ==========================================
// STREAM / ANNOUNCEMENTS (BẢNG TIN)
// ==========================================
export interface ClassroomAnnouncement {
  id: string;
  courseId: string;
  text: string;
  state?: string | null;
  scheduledTime?: string | null;
  alternateLink?: string | null;
  creationTime?: string | null;
  updateTime?: string | null;
  creatorUserId?: string | null;
  materials?: any[];
}

export async function getCourseAnnouncements(
  auth: OAuth2Client,
  courseId: string
): Promise<{ announcements: ClassroomAnnouncement[]; needReauth?: boolean }> {
  try {
    const classroom = getClassroomClient(auth);
    let response;
    try {
      response = await classroom.courses.announcements.list({
        courseId,
        announcementStates: ['PUBLISHED', 'DRAFT'],
        pageSize: 30,
      });
    } catch (errState: any) {
      response = await classroom.courses.announcements.list({
        courseId,
        announcementStates: ['PUBLISHED'],
        pageSize: 30,
      });
    }
    const items = response.data.announcements || [];
    return {
      announcements: items.map((a: any) => {
        const isScheduled = Boolean(a.scheduledTime) && (a.state === 'DRAFT' || a.state === 'SCHEDULED');
        const resolvedState = isScheduled ? 'SCHEDULED' : (a.state || 'PUBLISHED');

        return {
          id: a.id || '',
          courseId,
          text: a.text || '',
          state: resolvedState,
          scheduledTime: a.scheduledTime || null,
          alternateLink: a.alternateLink || null,
          creationTime: a.creationTime || null,
          updateTime: a.updateTime || null,
          creatorUserId: a.creatorUserId || null,
          materials: a.materials || [],
        };
      }),
    };
  } catch (err: any) {
    const msg = err.message || '';
    if (
      msg.includes('insufficient authentication scopes') ||
      msg.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')
    ) {
      return { announcements: [], needReauth: true };
    }
    console.warn('Announcements fetch notice:', err.message);
    return { announcements: [] };
  }
}

export async function createCourseAnnouncement(
  auth: OAuth2Client,
  courseId: string,
  text: string
): Promise<ClassroomAnnouncement> {
  const classroom = getClassroomClient(auth);
  const res = await classroom.courses.announcements.create({
    courseId,
    requestBody: { text: text.trim(), state: 'PUBLISHED' },
  });
  return {
    id: res.data.id || '',
    courseId,
    text: res.data.text || text,
    alternateLink: res.data.alternateLink || null,
    creationTime: res.data.creationTime || null,
    updateTime: res.data.updateTime || null,
    creatorUserId: res.data.creatorUserId || null,
    materials: res.data.materials || [],
  };
}

// ==========================================
// GOOGLE DRIVE INTEGRATION (DRIVE LỚP HỌC)
// ==========================================
export function getDriveClient(auth: OAuth2Client) {
  return google.drive({ version: 'v3', auth });
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string | null;
  iconLink?: string | null;
  thumbnailLink?: string | null;
  size?: string | null;
  modifiedTime?: string | null;
}

export async function getFolderFiles(
  auth: OAuth2Client,
  folderId: string
): Promise<{ files: DriveFileItem[]; needReauth?: boolean }> {
  try {
    const drive = getDriveClient(auth);
    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType, webViewLink, iconLink, thumbnailLink, size, modifiedTime)',
      pageSize: 50,
      orderBy: 'modifiedTime desc',
    });
    const items = response.data.files || [];
    return {
      files: items.map((f) => ({
        id: f.id || '',
        name: f.name || 'Tài liệu',
        mimeType: f.mimeType || '',
        webViewLink: f.webViewLink || null,
        iconLink: f.iconLink || null,
        thumbnailLink: f.thumbnailLink || null,
        size: f.size || null,
        modifiedTime: f.modifiedTime || null,
      })),
    };
  } catch (err: any) {
    const msg = err.message || '';
    if (
      msg.includes('insufficient authentication scopes') ||
      msg.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')
    ) {
      return { files: [], needReauth: true };
    }
    console.warn('Drive files list notice:', err.message);
    return { files: [] };
  }
}

export async function shareFolderWithEmail(
  auth: OAuth2Client,
  folderId: string,
  emailAddress: string,
  role: 'reader' | 'commenter' | 'writer' = 'writer'
) {
  const drive = getDriveClient(auth);
  const res = await drive.permissions.create({
    fileId: folderId,
    sendNotificationEmail: true,
    requestBody: {
      role,
      type: 'user',
      emailAddress,
    },
  });
  return res.data;
}

export async function renameDriveFile(
  auth: OAuth2Client,
  fileId: string,
  newName: string
) {
  const drive = getDriveClient(auth);
  const res = await drive.files.update({
    fileId,
    requestBody: {
      name: newName,
    },
    fields: 'id, name, mimeType, webViewLink, iconLink, thumbnailLink, size, modifiedTime',
  });
  return res.data;
}

// ==============================================================
// GOOGLE CALENDAR CLIENT & HELPERS
// ==============================================================

export function getCalendarClient(auth: OAuth2Client) {
  return google.calendar({ version: 'v3', auth });
}

export async function createCalendarSessionEvent(
  auth: OAuth2Client,
  calendarId: string,
  params: {
    summary: string; // e.g. "[Course Name] - [Section]"
    description?: string;
    sessionDate: string; // YYYY-MM-DD
    startTime: string; // HH:mm
    endTime: string; // HH:mm
  }
) {
  const calendar = getCalendarClient(auth);
  const cleanStartTime = params.startTime.length === 5 ? `${params.startTime}:00` : params.startTime;
  const cleanEndTime = params.endTime.length === 5 ? `${params.endTime}:00` : params.endTime;
  const startDateTime = `${params.sessionDate}T${cleanStartTime}+07:00`;
  const endDateTime = `${params.sessionDate}T${cleanEndTime}+07:00`;

  const requestBody = {
    summary: params.summary,
    description: params.description || undefined,
    start: { dateTime: startDateTime, timeZone: 'Asia/Ho_Chi_Minh' },
    end: { dateTime: endDateTime, timeZone: 'Asia/Ho_Chi_Minh' },
    reminders: {
      useDefault: true,
    },
  };

  try {
    const res = await calendar.events.insert({
      calendarId,
      requestBody,
    });
    return res.data;
  } catch (err: any) {
    // If course calendar is not found or not writable by this ID, try primary calendar
    if (calendarId !== 'primary' && (err.code === 404 || err.status === 404 || err.code === 403 || err.status === 403)) {
      try {
        console.warn(`Classroom calendar ${calendarId} insert warning (${err.message}), trying primary calendar...`);
        const fallbackRes = await calendar.events.insert({
          calendarId: 'primary',
          requestBody,
        });
        return fallbackRes.data;
      } catch (fallbackErr: any) {
        console.warn('Fallback to primary calendar also failed:', fallbackErr.message);
        throw fallbackErr;
      }
    }
    throw err;
  }
}

export async function updateCalendarSessionEvent(
  auth: OAuth2Client,
  calendarId: string,
  eventId: string,
  params: {
    summary: string;
    description?: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
    isCancelled?: boolean;
  }
) {
  const calendar = getCalendarClient(auth);
  if (params.isCancelled) {
    const cancelBody = {
      summary: `[ĐÃ HUỶ] ${params.summary}`,
      description: `Buổi học này đã bị huỷ.\n${params.description || ''}`,
      status: 'cancelled',
    };
    try {
      const res = await calendar.events.patch({
        calendarId,
        eventId,
        requestBody: cancelBody,
      });
      return res.data;
    } catch (err: any) {
      if (calendarId !== 'primary') {
        try {
          const res = await calendar.events.patch({
            calendarId: 'primary',
            eventId,
            requestBody: cancelBody,
          });
          return res.data;
        } catch (_) {}
      }
      throw err;
    }
  }

  const cleanStartTime = params.startTime.length === 5 ? `${params.startTime}:00` : params.startTime;
  const cleanEndTime = params.endTime.length === 5 ? `${params.endTime}:00` : params.endTime;
  const startDateTime = `${params.sessionDate}T${cleanStartTime}+07:00`;
  const endDateTime = `${params.sessionDate}T${cleanEndTime}+07:00`;

  const requestBody = {
    summary: params.summary,
    description: params.description || undefined,
    start: { dateTime: startDateTime, timeZone: 'Asia/Ho_Chi_Minh' },
    end: { dateTime: endDateTime, timeZone: 'Asia/Ho_Chi_Minh' },
    status: 'confirmed',
  };

  try {
    const res = await calendar.events.update({
      calendarId,
      eventId,
      requestBody,
    });
    return res.data;
  } catch (err: any) {
    if (calendarId !== 'primary') {
      try {
        const res = await calendar.events.update({
          calendarId: 'primary',
          eventId,
          requestBody,
        });
        return res.data;
      } catch (_) {}
    }
    throw err;
  }
}

export async function deleteCalendarSessionEvent(
  auth: OAuth2Client,
  calendarId: string,
  eventId: string
) {
  const calendar = getCalendarClient(auth);
  try {
    await calendar.events.delete({
      calendarId,
      eventId,
    });
    return true;
  } catch (err: any) {
    if (calendarId !== 'primary') {
      try {
        await calendar.events.delete({
          calendarId: 'primary',
          eventId,
        });
        return true;
      } catch (_) {}
    }
    console.warn('Google Calendar delete event notice:', err.message);
    return false;
  }
}

// ==============================================================
// GOOGLE SHEETS CLIENT & HELPERS
// ==============================================================

export function getSheetsClient(auth: OAuth2Client) {
  return google.sheets({ version: 'v4', auth });
}

export async function createAttendanceSpreadsheet(
  auth: OAuth2Client,
  params: {
    title: string;
    rows: (string | number)[][];
  }
) {
  const sheets = getSheetsClient(auth);

  // 1. Create a blank spreadsheet with the requested title
  const createRes = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: params.title,
      },
    },
  });

  const spreadsheetId = createRes.data.spreadsheetId;
  const spreadsheetUrl = createRes.data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  if (!spreadsheetId) {
    throw new Error('Không thể tạo Google Sheet');
  }

  // 2. Insert data rows
  if (params.rows && params.rows.length > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: 'Sheet1!A1',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: params.rows,
      },
    });
  }

  return {
    spreadsheetId,
    spreadsheetUrl,
  };
}
