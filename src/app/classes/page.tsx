'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback, Suspense } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  ClassroomCourse,
  ClassroomStudent,
  ClassroomCourseWork,
  ClassroomSubmission,
  ClassroomTopic,
  ClassroomMaterial,
  ClassroomTeacher,
  ClassroomAnnouncement,
  DriveFileItem,
} from '@/lib/google-classroom';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdFilledTextField,
  MdSwitch,
  MdCheckbox,
  MdRadio,
  MdCircularProgress,
  MdDivider,
  MdList,
  MdListItem,
  MdDialog,
  MdMenuItem,
  MdFilledSelect,
  MdOutlinedSelect,
  MdSelectOption,
  MdTabs,
  MdPrimaryTab,
} from '@/components/md3';
import { isLightColor } from '@/lib/color';
import FullPageLoader from '@/components/FullPageLoader';
import MdContainedLoading from '@/components/md3/MdContainedLoading';
import MdDatePicker, { DatePickerValue } from '@/components/md3/MdDatePicker';
import MdTimePicker, { TimePickerValue } from '@/components/md3/MdTimePicker';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';
import GoogleMeetIcon from '@/components/GoogleMeetIcon';
import AttendanceWorkspaceModal from '@/components/attendance/AttendanceWorkspaceModal';
import CreateAttendanceActivityModal from '@/components/attendance/CreateAttendanceActivityModal';
import FlashcardWorkspaceModal from '@/components/flashcards/FlashcardWorkspaceModal';
import CreateFlashcardMaterialModal from '@/components/flashcards/CreateFlashcardMaterialModal';
import CreateQuizActivityModal from '@/components/quiz/CreateQuizActivityModal';
import AiGradingModal from '@/components/classes/AiGradingModal';
import { formatDate, formatTime, formatDateTime } from '@/lib/date-format';

const LEVEL_OPTIONS = [
  'Tiền Bậc 1 | Pre A1',
  'Bậc 1 | A1',
  'Bậc 2 | A2',
  'Bậc 3 | B1',
  'Bậc 4 | B2',
] as const;

function getDriveFileMeta(mimeType: string = '', name: string = '') {
  const ext = name.split('.').pop()?.toLowerCase();
  if (mimeType === 'application/vnd.google-apps.folder') {
    return { icon: 'folder', label: 'Thư mục', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
  }
  if (mimeType.includes('google-apps.document') || ext === 'doc' || ext === 'docx') {
    return { icon: 'article', label: 'Google Docs', color: '#1a73e8', bg: 'rgba(26, 115, 232, 0.12)' };
  }
  if (mimeType.includes('google-apps.spreadsheet') || ext === 'xls' || ext === 'xlsx' || ext === 'csv') {
    return { icon: 'table_chart', label: 'Google Sheets', color: '#1e8e3e', bg: 'rgba(30, 142, 62, 0.12)' };
  }
  if (mimeType.includes('google-apps.presentation') || ext === 'ppt' || ext === 'pptx') {
    return { icon: 'slideshow', label: 'Google Slides', color: '#f29900', bg: 'rgba(242, 153, 0, 0.12)' };
  }
  if (mimeType.includes('google-apps.form')) {
    return { icon: 'assignment', label: 'Google Forms', color: '#7248b9', bg: 'rgba(114, 72, 185, 0.12)' };
  }
  if (mimeType.includes('pdf') || ext === 'pdf') {
    return { icon: 'picture_as_pdf', label: 'PDF Document', color: '#ea4335', bg: 'rgba(234, 67, 53, 0.12)' };
  }
  if (mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')) {
    return { icon: 'image', label: 'Hình ảnh', color: '#d93025', bg: 'rgba(217, 48, 37, 0.12)' };
  }
  if (mimeType.startsWith('video/') || ['mp4', 'mov', 'webm', 'mkv'].includes(ext || '')) {
    return { icon: 'movie', label: 'Video', color: '#e53935', bg: 'rgba(229, 57, 53, 0.12)' };
  }
  if (mimeType.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext || '')) {
    return { icon: 'audio_file', label: 'Audio', color: '#8e24aa', bg: 'rgba(142, 36, 170, 0.12)' };
  }
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('tar') || ['zip', 'rar', '7z'].includes(ext || '')) {
    return { icon: 'folder_zip', label: 'Tệp nén', color: '#546e7a', bg: 'rgba(84, 110, 122, 0.12)' };
  }
  return { icon: 'description', label: 'Tệp tin', color: '#5f6368', bg: 'rgba(95, 99, 104, 0.12)' };
}

function formatFileSize(bytes?: string | number | null) {
  if (!bytes) return '';
  const num = Number(bytes);
  if (isNaN(num) || num <= 0) return '';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function extractCurriculumRank(title: string, isMaterial: boolean, creationTime?: string | null): [number, number] {
  const t = (title || '').toLowerCase().trim();

  // 1. Overview / Slides / Intro / Syllabus (rank 0)
  if (
    t.includes('slide') ||
    t.includes('giới thiệu') ||
    t.includes('tổng quan') ||
    t.includes('overview') ||
    t.includes('intro') ||
    t.includes('syllabus') ||
    t.includes('đề cương')
  ) {
    return [0, 0];
  }

  // 2. Final Test / Exam / Tổng kết / Cuối chương / Cuối khóa (rank 9999)
  if (
    t.includes('bài kiểm tra') ||
    t.includes('test') ||
    t.includes('exam') ||
    t.includes('tổng kết') ||
    t.includes('cuối khóa') ||
    t.includes('cuối chương') ||
    t.includes('final')
  ) {
    return [9999, 0];
  }

  // 3. Explicit numbered lessons / units: "Tiết 1", "Bài 1", "Lesson 1", "Unit 1", "Tuần 1", "Session 1"
  const lessonMatch = title.match(/(?:tiết|bài|lesson|unit|tuần|session|buổi|chương|part)\s*(\d+)/i);
  if (lessonMatch) {
    const num = parseInt(lessonMatch[1], 10);
    // Material is lesson content (subRank 0), CourseWork/Question is practice/homework (subRank 1)
    return [num, isMaterial ? 0 : 1];
  }

  // 4. Topic specific keywords pairing with lessons:
  if (t.includes('phương ngữ')) return [1, 1];
  if (t.includes('bảng chữ cái')) return [2, 1];
  if (t.includes('đó là a, ă, hay a') || t.includes('âm')) return [3, 1];
  if (t.includes('vần') || t.includes('141 vần')) return [4, 1];
  if (t.includes('thanh điệu') || t.includes('ma - mà - má')) return [5, 1];
  if (t.includes('phát âm') || t.includes('từ nào tôi cũng đọc')) return [6, 1];
  if (t.includes('telex') || t.includes('10 ngón')) return [7, 1];

  // 5. Fallback by creationTime ascending (earlier created first)
  const cTime = creationTime ? new Date(creationTime).getTime() : 0;
  return [500, cTime];
}

type ActivityType = 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL' | 'TOPIC' | 'REUSE';

interface UnifiedActivity {
  id: string;
  type: 'coursework' | 'material';
  item: ClassroomCourseWork | ClassroomMaterial;
  topicId: string | null;
  creationTime: string | null;
  updateTime: string | null;
  title: string;
}

const TAB_INDEX_TO_NAME: Record<number, string> = {
  0: 'stream',
  1: 'classwork',
  2: 'people',
  3: 'grades',
  4: 'calendar',
  5: 'drive',
  6: 'settings',
};

const TAB_NAME_TO_INDEX: Record<string, number> = {
  stream: 0,
  classwork: 1,
  people: 2,
  grades: 3,
  calendar: 4,
  drive: 5,
  settings: 6,
};

function ClassesContent() {
  const {
    authStatus,
    lang,
    t,
    courses,
    setCourses,
    loadingCourses,
    loadCourses,
    selectedCourse,
    setSelectedCourse,
    activeCourseColor,
    courseLevels,
    setCourseLevel,
    isDark,
    setErrorMessage,
    showSnackbar,
    signOut,
  } = useApp();

  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const routeCourseId = (params?.id as string) || searchParams.get('id') || searchParams.get('classId') || null;

  const updateUrl = useCallback((updates: Record<string, string | null>) => {
    if (typeof window === 'undefined') return;
    const currentParams = new URLSearchParams(window.location.search);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === undefined) {
        currentParams.delete(key);
      } else {
        currentParams.set(key, val);
      }
    });
    const basePath = routeCourseId ? `/classes/${routeCourseId}` : window.location.pathname;
    const queryString = currentParams.toString();
    const nextUrl = queryString ? `${basePath}?${queryString}` : basePath;
    window.history.replaceState(null, '', nextUrl);
  }, [routeCourseId]);

  const isStudent = authStatus.user?.role === 'student';

  // Active Tab Index: 0 Stream, 1 Classwork, 2 People, 3 Grades, 4 Calendar, 5 Drive, 6 Settings
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [loadingCourseData, setLoadingCourseData] = useState(false);

  // Classroom Data States
  const [topics, setTopics] = useState<ClassroomTopic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);

  const [coursework, setCoursework] = useState<ClassroomCourseWork[]>([]);
  const [loadingCoursework, setLoadingCoursework] = useState(false);
  const [extensionActivities, setExtensionActivities] = useState<{
    [courseWorkId: string]: {
      id: string;
      class_id: string;
      course_work_id: string;
      module_type: string;
      title: string;
      description?: string;
      config?: any;
    };
  }>({});
  const [courseworkSettings, setCourseworkSettings] = useState<{
    [courseWorkId: string]: {
      gradeCategoryId?: string | null;
      gradeCategoryName?: string | null;
      isDueTimeCleared?: boolean;
    };
  }>({});

  const [materials, setMaterials] = useState<ClassroomMaterial[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const [teachers, setTeachers] = useState<ClassroomTeacher[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);

  // Invitations (Teachers & Students)
  const [inviteModalRole, setInviteModalRole] = useState<'TEACHER' | 'STUDENT' | null>(null);
  const [lastInviteRole, setLastInviteRole] = useState<'TEACHER' | 'STUDENT'>('TEACHER');
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);

  useEffect(() => {
    if (inviteModalRole) setLastInviteRole(inviteModalRole);
  }, [inviteModalRole]);

  const activeInviteRole = inviteModalRole || lastInviteRole;

  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);
  const [announcementText, setAnnouncementText] = useState('');
  const [isPostingAnnouncement, setIsPostingAnnouncement] = useState(false);
  const [streamPostError, setStreamPostError] = useState<string | null>(null);
  const announcementRef = useRef<any>(null);

  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [loadingDriveFiles, setLoadingDriveFiles] = useState(false);

  // Submissions & Grading
  const [selectedWorkForGrading, setSelectedWorkForGrading] = useState<ClassroomCourseWork | null>(null);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [submissions, setSubmissions] = useState<ClassroomSubmission[]>([]);
  const [gradeInputs, setGradeInputs] = useState<{ [id: string]: string }>({});
  const [returnToStudent, setReturnToStudent] = useState<{ [id: string]: boolean }>({});
  const [syncingMap, setSyncingMap] = useState<{ [id: string]: boolean }>({});
  const [lastSyncResult, setLastSyncResult] = useState<{
    submissionId: string;
    success: boolean;
    message: string;
    timestamp: string;
  } | null>(null);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);
  const [aiGradingSub, setAiGradingSub] = useState<ClassroomSubmission | null>(null);

  // Sync course from URL route or query param
  useEffect(() => {
    if (routeCourseId) {
      if (selectedCourse?.id !== routeCourseId) {
        const found = courses.find((c) => c.id === routeCourseId);
        if (found) {
          setLoadingCourseData(true);
          setSelectedCourse(found);
        } else if (!loadingCourses) {
          setLoadingCourseData(true);
          fetch(`/api/classroom/courses/${routeCourseId}`)
            .then((res) => res.json())
            .then((data) => {
              if (data.course) setSelectedCourse(data.course);
              else setLoadingCourseData(false);
            })
            .catch((err) => {
              console.warn('Failed to load course from route:', err);
              setLoadingCourseData(false);
            });
        }
      }
    } else if (!params?.id && selectedCourse) {
      setSelectedCourse(null);
      setLoadingCourseData(false);
    }
  }, [routeCourseId, courses, loadingCourses, selectedCourse?.id, params?.id, setSelectedCourse]);

  // Sync tab & Attendance modal from URL search params
  useEffect(() => {
    if (!selectedCourse) return;

    // Tab
    const tabName = searchParams.get('tab');
    if (tabName && TAB_NAME_TO_INDEX[tabName] !== undefined) {
      const idx = TAB_NAME_TO_INDEX[tabName];
      if (activeTabIndex !== idx) {
        setActiveTabIndex(idx);
      }
    }

    // Attendance Workspace Modal
    const attendanceParam = searchParams.get('attendance');
    const modalParam = searchParams.get('modal');
    if (attendanceParam === 'true' || modalParam === 'attendance') {
      setShowAttendanceWorkspace(true);
    }

    // Flashcard Workspace Modal
    const flashcardParam = searchParams.get('flashcard') || searchParams.get('flashcards');
    if (flashcardParam || modalParam === 'flashcard') {
      const actId = (flashcardParam && flashcardParam !== 'true') ? flashcardParam : (searchParams.get('activity') || '');
      setActiveFlashcardActivity({ id: actId, title: 'Flashcards' });
      setShowFlashcardWorkspace(true);
    }
  }, [searchParams, selectedCourse, activeTabIndex]);

  // When coursework finishes loading, auto-select activity from URL in Grades tab
  useEffect(() => {
    if (!selectedCourse || activeTabIndex !== 3 || coursework.length === 0) return;
    const actId = searchParams.get('activity');
    if (actId) {
      const found = coursework.find((w) => w.id === actId);
      if (found && selectedWorkForGrading?.id !== found.id) {
        selectWorkForGrading(selectedCourse.id, found);
      }
    }
  }, [searchParams, selectedCourse, activeTabIndex, coursework, selectedWorkForGrading]);

  // Calendar Interactive State
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [selectedCalDay, setSelectedCalDay] = useState<{ year: number; month: number; day: number } | null>(null);

  // Settings State: Class Details, General, Grading
  const [settingsName, setSettingsName] = useState('');
  const [settingsSection, setSettingsSection] = useState('');
  const [settingsSubject, setSettingsSubject] = useState('');
  const [settingsRoom, setSettingsRoom] = useState('');
  const [settingsDescription, setSettingsDescription] = useState('');
  const [selectedLevelOption, setSelectedLevelOption] = useState<string>(LEVEL_OPTIONS[0]);
  const [customLevelText, setCustomLevelText] = useState<string>('');
  const [streamPermissions, setStreamPermissions] = useState<'POST_AND_COMMENT' | 'COMMENT_ONLY' | 'TEACHER_ONLY'>('POST_AND_COMMENT');
  const [classworkOnStream, setClassworkOnStream] = useState<'CONDENSED' | 'DETAILED' | 'HIDE'>('CONDENSED');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccessMessage, setSettingsSuccessMessage] = useState<string | null>(null);

  // Classwork View Filters & Expand States
  const [selectedTopicFilter, setSelectedTopicFilter] = useState('ALL');
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showCreateActivityDialog, setShowCreateActivityDialog] = useState(false);
  const [showCreateAttendanceModal, setShowCreateAttendanceModal] = useState(false);
  const [showAttendanceWorkspace, setShowAttendanceWorkspace] = useState(false);
  const [showCreateFlashcardMaterialModal, setShowCreateFlashcardMaterialModal] = useState(false);
  const [showCreateQuizModal, setShowCreateQuizModal] = useState(false);
  const [showFlashcardWorkspace, setShowFlashcardWorkspace] = useState(false);
  const [activeFlashcardActivity, setActiveFlashcardActivity] = useState<{ id: string; title: string } | null>(null);
  const [showTopicFilterMenu, setShowTopicFilterMenu] = useState(false);
  const [collapsedTopics, setCollapsedTopics] = useState<{ [topicId: string]: boolean }>({});
  const [expandedActivityIds, setExpandedActivityIds] = useState<{ [id: string]: boolean }>({});
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [customActivityOrders, setCustomActivityOrders] = useState<{ [groupKey: string]: string[] }>({});

  useEffect(() => {
    function handleDocClick() {
      setOpenMenuKey(null);
      setShowTopicFilterMenu(false);
      setShowCreateMenu(false);
    }
    if (openMenuKey || showTopicFilterMenu || showCreateMenu) {
      document.addEventListener('click', handleDocClick);
      return () => document.removeEventListener('click', handleDocClick);
    }
  }, [openMenuKey, showTopicFilterMenu, showCreateMenu]);

  // Confirmation Dialog State (MD3)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [lastConfirmDialog, setLastConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    if (confirmDialog) setLastConfirmDialog(confirmDialog);
  }, [confirmDialog]);

  const activeConfirm = confirmDialog || lastConfirmDialog;

  // Modals State
  const [createModalType, setCreateModalType] = useState<ActivityType | null>(null);
  const [editingItem, setEditingItem] = useState<{
    type: 'coursework' | 'material' | 'topic';
    id: string;
    item: any;
  } | null>(null);

  // Modal Form Inputs
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formMaxPoints, setFormMaxPoints] = useState<number>(100);
  const [formTopicId, setFormTopicId] = useState('');
  const [formQuestionType, setFormQuestionType] = useState<'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION'>('SHORT_ANSWER_QUESTION');
  const [formChoices, setFormChoices] = useState<string[]>(['Option 1', 'Option 2']);
  const [formLink, setFormLink] = useState('');
  const [formDueDate, setFormDueDate] = useState<DatePickerValue | null>(null);
  const [formDueTime, setFormDueTime] = useState<TimePickerValue | null>(null);
  const [formState, setFormState] = useState<'PUBLISHED' | 'DRAFT' | 'SCHEDULED'>('PUBLISHED');
  const [formScheduledDate, setFormScheduledDate] = useState<DatePickerValue | null>(null);
  const [formScheduledTime, setFormScheduledTime] = useState<TimePickerValue | null>(null);
  const [datePickerTarget, setDatePickerTarget] = useState<'due' | 'schedule'>('due');
  const [timePickerTarget, setTimePickerTarget] = useState<'due' | 'schedule'>('due');
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [showTimePickerModal, setShowTimePickerModal] = useState(false);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT' | 'SCHEDULED'>('ALL');
  const [showStatusFilterMenu, setShowStatusFilterMenu] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Other State
  const [needReauth, setNeedReauth] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Class Code Display Modal
  const [showDisplayCodeModal, setShowDisplayCodeModal] = useState(false);

  // Calendar tab events (sessions & Google Calendar events)
  const [calendarSessions, setCalendarSessions] = useState<any[]>([]);
  const [googleCalendarEvents, setGoogleCalendarEvents] = useState<any[]>([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);

  // Drive rename state
  const [renameTargetFile, setRenameTargetFile] = useState<{ id: string; name: string; isFolder: boolean } | null>(null);
  const [newFileName, setNewFileName] = useState('');
  const [isRenamingFile, setIsRenamingFile] = useState(false);

  async function loadCalendar(courseId: string) {
    setLoadingCalendar(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/calendar`);
      if (res.ok) {
        const data = await res.json();
        setCalendarSessions(data.sessions || []);
        setGoogleCalendarEvents(data.calendarEvents || []);
      }
    } catch (err: any) {
      console.warn('Load calendar error:', err.message);
    } finally {
      setLoadingCalendar(false);
    }
  }

  async function handleRenameDriveFile() {
    if (!selectedCourse || !renameTargetFile || !newFileName.trim()) return;
    setIsRenamingFile(true);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/drive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileId: renameTargetFile.id,
          newName: newFileName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi đổi tên tệp');
      setDriveFiles((prev) =>
        prev.map((f) => (f.id === renameTargetFile.id ? { ...f, name: newFileName.trim() } : f))
      );
      showSnackbar(lang === 'vi' ? 'Đổi tên thành công!' : 'Renamed successfully!', 'success');
      setRenameTargetFile(null);
    } catch (err: any) {
      console.error('Rename error:', err);
      showSnackbar(err.message || 'Lỗi đổi tên tệp', 'error');
    } finally {
      setIsRenamingFile(false);
    }
  }

  async function reloadCourseDetails(courseId: string) {
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}`);
      const data = await res.json();
      if (data?.course) {
        setSelectedCourse(data.course);
        setCourses((prev) => prev.map((c) => (c.id === courseId ? data.course : c)));
      }
    } catch (_) {}
  }

  // Google Meet URL derived strictly from room field if it contains a meet link
  const meetUrl = useMemo(() => {
    if (!selectedCourse?.room) return null;
    const roomText = selectedCourse.room.trim();
    if (roomText.toLowerCase().includes('meet.google.com')) {
      return roomText.startsWith('http') ? roomText : `https://${roomText}`;
    }
    return null;
  }, [selectedCourse]);

  // Combined Stream Feed: Announcements + CourseWork (including Attendance module)
  const streamFeedItems = useMemo(() => {
    const list: Array<{
      type: 'announcement' | 'coursework';
      id: string;
      createdAt: string;
      data: any;
    }> = [];

    // 1. Add announcements
    announcements.forEach((ann) => {
      list.push({
        type: 'announcement',
        id: ann.id,
        createdAt: ann.creationTime || ann.updateTime || '',
        data: ann,
      });
    });

    // 2. Add coursework if not hidden
    if (classworkOnStream !== 'HIDE') {
      coursework.forEach((cw) => {
        list.push({
          type: 'coursework',
          id: cw.id,
          createdAt: cw.creationTime || cw.updateTime || '',
          data: cw,
        });
      });
    }

    // 3. Resilient guarantee: ensure any Attendance extension activity is always present on Stream
    Object.values(extensionActivities).forEach((ext: any) => {
      if (ext.module_type === 'ATTENDANCE') {
        const alreadyInList = list.some((it) => it.type === 'coursework' && it.id === ext.course_work_id);
        if (!alreadyInList) {
          list.push({
            type: 'coursework',
            id: ext.course_work_id,
            createdAt: ext.updated_at || ext.created_at || new Date().toISOString(),
            data: {
              id: ext.course_work_id,
              title: ext.title || (lang === 'vi' ? 'Điểm danh' : 'Attendance'),
              description: ext.description || (lang === 'vi' ? 'Theo dõi chuyên cần theo % số buổi học (thang 100), lịch học Google Calendar và quản lý học phí.' : 'Track % attendance on 100-pt scale, sync Google Calendar and manage tuition.'),
              workType: 'ASSIGNMENT',
              creationTime: ext.created_at || new Date().toISOString(),
            },
          });
        }
      }
    });

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [announcements, coursework, extensionActivities, classworkOnStream, lang]);

  // When selected course changes, reload its data
  useEffect(() => {
    if (selectedCourse) {
      const topicFromUrl = searchParams.get('topic');
      setSelectedTopicFilter(topicFromUrl || 'ALL');
      const statusFromUrl = searchParams.get('status');
      if (statusFromUrl && (statusFromUrl === 'ALL' || statusFromUrl === 'PUBLISHED' || statusFromUrl === 'DRAFT' || statusFromUrl === 'SCHEDULED')) {
        setSelectedStatusFilter(statusFromUrl as any);
      }
      setSettingsName(selectedCourse.name || '');
      setSettingsSection(selectedCourse.section || '');
      setSettingsSubject(selectedCourse.descriptionHeading || '');
      setSettingsRoom(selectedCourse.room || '');
      setSettingsDescription(selectedCourse.description || '');

      const currentLvl = courseLevels[selectedCourse.id] || selectedCourse.descriptionHeading || '';
      setSelectedLevelOption(currentLvl);
      setCustomLevelText(currentLvl);

      loadCourseAllData(selectedCourse.id, selectedCourse.teacherFolder?.id);

      setSelectedWorkForGrading(null);
      setSubmissions([]);
      setLastSyncResult(null);
    }
  }, [selectedCourse?.id]);

  // Unified loader for all course data
  async function loadCourseAllData(courseId: string, folderId?: string | null) {
    setLoadingCourseData(true);
    try {
      const promises: Promise<any>[] = [
        loadTopics(courseId),
        loadCoursework(courseId),
        loadCourseworkSettings(courseId),
        loadActivityOrders(courseId),
        loadExtensionActivities(courseId),
        loadMaterials(courseId),
        loadStudents(courseId),
        loadTeachers(courseId),
        loadAnnouncements(courseId),
        loadCalendar(courseId),
      ];
      if (folderId) {
        promises.push(loadDriveFiles(courseId, folderId));
      } else {
        setDriveFiles([]);
      }
      await Promise.allSettled(promises);
    } finally {
      setLoadingCourseData(false);
    }
  }

  // 1. Select a Course & Load Live Details
  async function selectCourse(course: ClassroomCourse) {
    setLoadingCourseData(true);
    setSelectedCourse(course);
    setActiveTabIndex(0);
    router.push(`/classes/${course.id}?tab=stream`);
    try {
      const res = await fetch(`/api/classroom/courses/${course.id}`);
      const data = await res.json();
      if (data?.course) {
        setSelectedCourse(data.course);
      }
    } catch (_) {}
  }

  function handleBackToClasses() {
    setSelectedCourse(null);
    router.push('/classes');
  }

  function handleTabChange(tabIdx: number) {
    setActiveTabIndex(tabIdx);
    const tabName = TAB_INDEX_TO_NAME[tabIdx] || 'stream';
    updateUrl({ tab: tabName, activity: null });
  }

  function handleGradeWork(work: ClassroomCourseWork) {
    if (!selectedCourse) return;
    setActiveTabIndex(3);
    selectWorkForGrading(selectedCourse.id, work);
    updateUrl({ tab: 'grades', activity: work.id });
  }

  function handleSelectWorkForGrading(work: ClassroomCourseWork) {
    if (!selectedCourse) return;
    selectWorkForGrading(selectedCourse.id, work);
    updateUrl({ tab: 'grades', activity: work.id });
  }

  function handleOpenAttendanceWorkspace() {
    setShowAttendanceWorkspace(true);
    updateUrl({ attendance: 'true' });
  }

  function handleCloseAttendanceWorkspace() {
    setShowAttendanceWorkspace(false);
    updateUrl({ attendance: null, attendanceTab: null, session: null });
    if (selectedCourse?.id) {
      loadCoursework(selectedCourse.id);
      loadExtensionActivities(selectedCourse.id);
      loadCalendar(selectedCourse.id);
    }
  }

  function handleOpenFlashcardWorkspace(activityId: string, title?: string) {
    setActiveFlashcardActivity({ id: activityId, title: title || 'Flashcards' });
    setShowFlashcardWorkspace(true);
    updateUrl({ flashcard: activityId });
  }

  function handleCloseFlashcardWorkspace() {
    setShowFlashcardWorkspace(false);
    setActiveFlashcardActivity(null);
    updateUrl({ flashcard: null });
    if (selectedCourse?.id) {
      loadMaterials(selectedCourse.id);
      loadCoursework(selectedCourse.id);
      loadExtensionActivities(selectedCourse.id);
    }
  }

  // 2. Load Topics
  async function loadTopics(courseId: string) {
    setLoadingTopics(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/topics`);
      const data = await res.json();
      if (data.needReauth) setNeedReauth(true);
      if (res.ok && data.topics) {
        setTopics(data.topics || []);
      }
    } catch (err) {
      console.warn('Failed to load topics:', err);
    } finally {
      setLoadingTopics(false);
    }
  }

  // 3. Load Coursework (Fixed: uses data.coursework with curriculum sorting)
  async function loadCoursework(courseId: string) {
    setLoadingCoursework(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Failed to load coursework');
      const loadedCoursework: ClassroomCourseWork[] = data.coursework || [];
      loadedCoursework.sort((a, b) => {
        const rankA = extractCurriculumRank(a.title, false, a.creationTime);
        const rankB = extractCurriculumRank(b.title, false, b.creationTime);
        if (rankA[0] !== rankB[0]) return rankA[0] - rankB[0];
        if (rankA[1] !== rankB[1]) return rankA[1] - rankB[1];
        return (a.title || '').localeCompare(b.title || '', undefined, { numeric: true });
      });
      setCoursework(loadedCoursework);
      if (loadedCoursework.length > 0) {
        const gradableWork = loadedCoursework.find((w) => w.state === 'PUBLISHED') || loadedCoursework[0];
        selectWorkForGrading(courseId, gradableWork);
      }
      loadCourseworkSettings(courseId);
      loadExtensionActivities(courseId);
    } catch (err: any) {
      console.warn('Failed to load coursework:', err);
    } finally {
      setLoadingCoursework(false);
    }
  }

  // 3.1 Load Extension Activities (Self-developed modules registry)
  async function loadExtensionActivities(courseId: string) {
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/extension-activities`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.activities)) {
        const map: { [courseWorkId: string]: any } = {};
        for (const act of data.activities) {
          if (act.course_work_id) {
            map[act.course_work_id] = act;
          }
        }
        setExtensionActivities(map);
      }
    } catch (err: any) {
      console.warn('Failed to load extension activities:', err);
    }
  }

  // 3.2 Load Custom Activity Orders (Supabase & localStorage)
  async function loadActivityOrders(courseId: string) {
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/activity-orders`);
      const data = await res.json();
      if (res.ok && data.orders) {
        setCustomActivityOrders(data.orders);
        try {
          localStorage.setItem(`vwr_activity_orders_${courseId}`, JSON.stringify(data.orders));
        } catch (_) {}
        return;
      }
    } catch (err) {
      console.warn('Failed to load activity orders from API:', err);
    }
    try {
      const saved = localStorage.getItem(`vwr_activity_orders_${courseId}`);
      if (saved) setCustomActivityOrders(JSON.parse(saved));
    } catch (_) {}
  }

  // 3.3 Reorder Activity (Move Up / Down)
  async function moveActivity(groupKey: string, currentList: UnifiedActivity[], fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= currentList.length) return;
    const newItems = [...currentList];
    const [moved] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, moved);
    const newOrder = newItems.map((item) => item.id);
    const updatedOrders = { ...customActivityOrders, [groupKey]: newOrder };
    setCustomActivityOrders(updatedOrders);
    if (selectedCourse?.id) {
      try {
        localStorage.setItem(`vwr_activity_orders_${selectedCourse.id}`, JSON.stringify(updatedOrders));
      } catch (_) {}
      try {
        await fetch(`/api/classroom/courses/${selectedCourse.id}/activity-orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ groupKey, activityIds: newOrder }),
        });
      } catch (err) {
        console.warn('Failed to sync activity order:', err);
      }
    }
  }

  // 3.4 Load Coursework Settings (Grade categories & cleared due time)
  async function loadCourseworkSettings(courseId: string) {
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework-settings`);
      const data = await res.json();
      if (res.ok && data.settings) {
        setCourseworkSettings(data.settings);
      }
    } catch (err: any) {
      console.warn('Failed to load coursework settings:', err);
    }
  }

  // 4. Load Materials (Fixed: uses data.materials with curriculum sorting)
  async function loadMaterials(courseId: string) {
    setLoadingMaterials(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/materials`);
      const data = await res.json();
      if (data.needReauth) setNeedReauth(true);
      if (res.ok && data.materials) {
        const loadedMaterials: ClassroomMaterial[] = data.materials || [];
        loadedMaterials.sort((a, b) => {
          const rankA = extractCurriculumRank(a.title, true, a.creationTime);
          const rankB = extractCurriculumRank(b.title, true, b.creationTime);
          if (rankA[0] !== rankB[0]) return rankA[0] - rankB[0];
          if (rankA[1] !== rankB[1]) return rankA[1] - rankB[1];
          return (a.title || '').localeCompare(b.title || '', undefined, { numeric: true });
        });
        setMaterials(loadedMaterials);
      }
    } catch (err) {
      console.warn('Failed to load materials:', err);
    } finally {
      setLoadingMaterials(false);
    }
  }

  // 5. Load Students
  async function loadStudents(courseId: string) {
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/students`);
      const data = await res.json();
      if (res.ok && data.students) {
        setStudents(data.students || []);
      }
    } catch (err) {
      console.warn('Failed to load students:', err);
    } finally {
      setLoadingStudents(false);
    }
  }

  // 6. Load Teachers
  async function loadTeachers(courseId: string) {
    setLoadingTeachers(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/teachers`);
      const data = await res.json();
      if (res.ok && data.teachers) {
        setTeachers(data.teachers || []);
      }
    } catch (err) {
      console.warn('Failed to load teachers:', err);
    } finally {
      setLoadingTeachers(false);
    }
  }

  // 7. Load Announcements
  async function loadAnnouncements(courseId: string) {
    setLoadingAnnouncements(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/announcements`);
      const data = await res.json();
      if (res.ok && data.announcements) {
        setAnnouncements(data.announcements || []);
      }
      if (data.needReauth) setNeedReauth(true);
    } catch (err) {
      console.warn('Failed to load announcements:', err);
    } finally {
      setLoadingAnnouncements(false);
    }
  }

  // 8. Post Announcement (Stream) - Optimistic UI
  async function handlePostAnnouncement(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const textToPost = (announcementText || announcementRef.current?.value || '').trim();
    if (!textToPost) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập nội dung thông báo' : 'Please enter announcement content', 'error');
      return;
    }
    if (!selectedCourse) return;

    const prevAnnouncements = [...announcements];
    const tempId = `temp-ann-${Date.now()}`;
    const optimisticAnnouncement: ClassroomAnnouncement = {
      id: tempId,
      text: textToPost,
      courseId: selectedCourse.id,
      creationTime: new Date().toISOString(),
      updateTime: new Date().toISOString(),
      state: 'PUBLISHED',
      alternateLink: '#',
    };

    // 1. OPTIMISTIC UPDATE: post to stream immediately and clear inputs
    setAnnouncements((prev) => [optimisticAnnouncement, ...prev]);
    const savedText = textToPost;
    setAnnouncementText('');
    if (announcementRef.current) announcementRef.current.value = '';

    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: savedText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Failed to post announcement');

      showSnackbar(lang === 'vi' ? 'Đã đăng thông báo thành công!' : 'Announcement posted successfully!', 'success');
      loadAnnouncements(selectedCourse.id);
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setAnnouncements(prevAnnouncements);
      setAnnouncementText(savedText);
      if (announcementRef.current) announcementRef.current.value = savedText;
      setStreamPostError(err.message);
      showSnackbar(err.message, 'error');
    }
  }

  // 9. Load Drive Files
  async function loadDriveFiles(courseId: string, folderId: string) {
    setLoadingDriveFiles(true);
    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/drive?folderId=${encodeURIComponent(folderId)}`
      );
      const data = await res.json();
      setDriveFiles(data.files || []);
      if (data.needReauth) setNeedReauth(true);
    } catch (err) {
      console.warn('Failed to load drive files:', err);
    } finally {
      setLoadingDriveFiles(false);
    }
  }

  // Auto-select coursework if entering Grades tab and none selected
  useEffect(() => {
    if (activeTabIndex === 3 && selectedCourse && !selectedWorkForGrading && coursework.length > 0) {
      const gradableWork = coursework.find((w) => w.state === 'PUBLISHED') || coursework[0];
      selectWorkForGrading(selectedCourse.id, gradableWork);
    }
  }, [activeTabIndex, selectedCourse, selectedWorkForGrading, coursework]);

  // 10. Select Coursework for Grading
  async function selectWorkForGrading(courseId: string, work: ClassroomCourseWork) {
    setSelectedWorkForGrading(work);
    setLoadingSubmissions(true);
    setSubmissionsError(null);
    setLastSyncResult(null);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework/${work.id}/submissions`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || (lang === 'vi' ? 'Không thể tải danh sách bài nộp' : 'Failed to load submissions'));
      setSubmissions(data.submissions || []);

      const initialGrades: { [id: string]: string } = {};
      data.submissions?.forEach((sub: ClassroomSubmission) => {
        if (sub.assignedGrade !== null && sub.assignedGrade !== undefined) {
          initialGrades[sub.id] = String(sub.assignedGrade);
        } else if (sub.draftGrade !== null && sub.draftGrade !== undefined) {
          initialGrades[sub.id] = String(sub.draftGrade);
        }
      });
      setGradeInputs(initialGrades);
    } catch (err: any) {
      console.warn('Failed to load submissions:', err);
      setSubmissions([]);
      setSubmissionsError(err.message || (lang === 'vi' ? 'Không thể tải danh sách bài nộp và điểm' : 'Failed to load submissions'));
    } finally {
      setLoadingSubmissions(false);
    }
  }

  // 11. Sync Grade Runner - Optimistic UI
  async function handleSyncGrade(submission: ClassroomSubmission) {
    if (!selectedCourse || !selectedWorkForGrading) return;
    const rawGrade = gradeInputs[submission.id];
    if (rawGrade === undefined || rawGrade.trim() === '') {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập điểm để đồng bộ' : 'Please enter a grade to sync', 'error');
      return;
    }
    const gradeNumber = Number(rawGrade);
    if (isNaN(gradeNumber) || gradeNumber < 0) {
      showSnackbar(lang === 'vi' ? 'Điểm phải là số hợp lệ >= 0' : 'Grade must be a valid number >= 0', 'error');
      return;
    }

    const isReturn = returnToStudent[submission.id] || false;
    const prevSubmissions = [...submissions];

    // 1. OPTIMISTIC UPDATE: update submissions state immediately
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === submission.id
          ? {
              ...s,
              assignedGrade: isReturn ? gradeNumber : s.assignedGrade,
              draftGrade: gradeNumber,
              state: isReturn ? 'RETURNED' : s.state,
            }
          : s
      )
    );

    setSyncingMap((prev) => ({ ...prev, [submission.id]: true }));
    setLastSyncResult(null);

    try {
      const res = await fetch(
        `/api/classroom/courses/${selectedCourse.id}/coursework/${selectedWorkForGrading.id}/sync-grade`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submissionId: submission.id,
            userId: submission.userId,
            assignedGrade: gradeNumber,
            draftGrade: gradeNumber,
            returnSubmission: isReturn,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || t.syncFailed);

      setLastSyncResult({
        submissionId: submission.id,
        success: true,
        message: `${t.syncSuccess} (${gradeNumber}/${selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0 ? selectedWorkForGrading.maxPoints : t.ungraded})`,
        timestamp: formatTime(new Date()),
      });
      showSnackbar(
        lang === 'vi' ? 'Đã đồng bộ điểm thành công!' : 'Grade synced successfully!',
        'success'
      );
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setSubmissions(prevSubmissions);
      setLastSyncResult({
        submissionId: submission.id,
        success: false,
        message: err.message || t.syncFailed,
        timestamp: formatTime(new Date()),
      });
      showSnackbar(err.message || t.syncFailed, 'error');
    } finally {
      setSyncingMap((prev) => ({ ...prev, [submission.id]: false }));
    }
  }

  // 12. Calendar Helpers
  function prevCalMonth() {
    if (calMonth === 0) {
      setCalYear((prev) => prev - 1);
      setCalMonth(11);
    } else {
      setCalMonth((prev) => prev - 1);
    }
    setSelectedCalDay(null);
  }

  function nextCalMonth() {
    if (calMonth === 11) {
      setCalYear((prev) => prev + 1);
      setCalMonth(0);
    } else {
      setCalMonth((prev) => prev + 1);
    }
    setSelectedCalDay(null);
  }

  function goToCalToday() {
    const now = new Date();
    setCalYear(now.getFullYear());
    setCalMonth(now.getMonth());
    setSelectedCalDay({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  }

  const assignmentsByDate = useMemo(() => {
    const map: { [key: string]: any[] } = {};

    // 1. Coursework Deadlines
    coursework.forEach((w) => {
      if (w.dueDate?.year && w.dueDate?.month && w.dueDate?.day) {
        const key = `${w.dueDate.year}-${w.dueDate.month}-${w.dueDate.day}`;
        if (!map[key]) map[key] = [];
        const timeStr = w.dueTime?.hours !== undefined
          ? `${String(w.dueTime.hours).padStart(2, '0')}:${String(w.dueTime.minutes || 0).padStart(2, '0')}`
          : undefined;
        map[key].push({
          id: `cw-${w.id}`,
          type: 'coursework',
          title: w.title,
          time: timeStr,
          work: w,
        });
      }
    });

    // 2. Class Sessions from Supabase / Google Calendar
    calendarSessions.forEach((s) => {
      if (s.session_date) {
        const parts = s.session_date.split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          const d = parseInt(parts[2], 10);
          const key = `${y}-${m}-${d}`;
          if (!map[key]) map[key] = [];
          const sessionTitle = s.status === 'CANCELLED'
            ? `[${lang === 'vi' ? 'ĐÃ HUỶ' : 'CANCELLED'}] ${s.title}`
            : (lang === 'vi' ? `Buổi #${s.session_number}: ${s.title}` : `Session #${s.session_number}: ${s.title}`);
          const timeStr = s.start_time && s.end_time ? `${s.start_time} - ${s.end_time}` : undefined;
          map[key].push({
            id: `sess-${s.id}`,
            type: 'session',
            title: sessionTitle,
            time: timeStr,
            session: s,
            status: s.status,
          });
        }
      }
    });

    // 3. Google Calendar Events
    const sessionGCalIds = new Set(calendarSessions.map((s) => s.google_calendar_event_id).filter(Boolean));
    googleCalendarEvents.forEach((ev) => {
      if (ev.id && sessionGCalIds.has(ev.id)) return;
      const dateStr = ev.start?.dateTime ? ev.start.dateTime.split('T')[0] : ev.start?.date;
      if (dateStr) {
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          const d = parseInt(parts[2], 10);
          const key = `${y}-${m}-${d}`;
          if (!map[key]) map[key] = [];
          let timeStr: string | undefined;
          if (ev.start?.dateTime) {
            try {
              timeStr = new Date(ev.start.dateTime).toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
              });
            } catch (_) {}
          }
          map[key].push({
            id: `gcal-${ev.id}`,
            type: 'calendar',
            title: ev.summary || 'Sự kiện Google Calendar',
            time: timeStr,
            calendarEvent: ev,
          });
        }
      }
    });

    return map;
  }, [coursework, calendarSessions, googleCalendarEvents, lang]);

  const calendarDays = useMemo(() => {
    const totalDays = new Date(calYear, calMonth + 1, 0).getDate();
    const startDayOfWeek = new Date(calYear, calMonth, 1).getDay();
    const startOffset = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
    const prevMonthTotalDays = new Date(calYear, calMonth, 0).getDate();
    const days: Array<{
      day: number;
      month: number;
      year: number;
      isCurrentMonth: boolean;
      isToday: boolean;
    }> = [];

    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth() + 1;
    const todayDate = now.getDate();

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthTotalDays - i;
      const m = calMonth === 0 ? 12 : calMonth;
      const y = calMonth === 0 ? calYear - 1 : calYear;
      days.push({
        day: d,
        month: m,
        year: y,
        isCurrentMonth: false,
        isToday: y === todayYear && m === todayMonth && d === todayDate,
      });
    }

    for (let d = 1; d <= totalDays; d++) {
      const m = calMonth + 1;
      days.push({
        day: d,
        month: m,
        year: calYear,
        isCurrentMonth: true,
        isToday: calYear === todayYear && m === todayMonth && d === todayDate,
      });
    }

    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const m = calMonth === 11 ? 1 : calMonth + 2;
      const y = calMonth === 11 ? calYear + 1 : calYear;
      days.push({
        day: d,
        month: m,
        year: y,
        isCurrentMonth: false,
        isToday: y === todayYear && m === todayMonth && d === todayDate,
      });
    }

    return days;
  }, [calYear, calMonth]);

  // 13. Settings Save Handlers
  async function handleSaveClassDetails(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse) return;
    setIsSavingSettings(true);
    setSettingsSuccessMessage(null);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: settingsName.trim(),
          section: settingsSection.trim() || undefined,
          descriptionHeading: settingsSubject.trim() || undefined,
          description: settingsDescription.trim() || undefined,
          room: settingsRoom.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needReauth) {
          showSnackbar(
            data.error,
            'warning',
            lang === 'vi' ? 'Đăng nhập lại' : 'Sign in again',
            () => {
              window.location.href = '/api/auth/google?role=teacher';
            }
          );
          return;
        }
        throw new Error(data.error || 'Failed to update course details');
      }

      const finalLevel = (customLevelText || selectedLevelOption || '').trim();
      setCourseLevel(selectedCourse.id, finalLevel);

      setSettingsSuccessMessage(t.classDetailsSaved);
      setSelectedCourse(data.course);
      setCourses((prev) => prev.map((c) => (c.id === data.course.id ? data.course : c)));
      setTimeout(() => setSettingsSuccessMessage(null), 3500);
    } catch (err: any) {
      showSnackbar(err.message || 'Error', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  }

  function handleSaveGradingSettings() {
    setSettingsSuccessMessage(t.settingsSaved);
    setTimeout(() => setSettingsSuccessMessage(null), 3500);
  }

  function handleCopyInviteLink(link: string) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    }
  }

  function handleCopyCode(code: string) {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2500);
  }

  async function handleSendInvitation(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse?.id || !inviteModalRole) return;

    const emailTrimmed = inviteEmail.trim();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      showSnackbar(t.inviteEmailRequired, 'error');
      return;
    }

    setIsInviting(true);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailTrimmed,
          role: inviteModalRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send invitation');
      }

      showSnackbar(
        inviteModalRole === 'TEACHER' ? t.inviteTeacherSuccess : t.inviteStudentSuccess,
        'success'
      );
      setInviteEmail('');
      setInviteModalRole(null);

      if (inviteModalRole === 'TEACHER') {
        loadTeachers(selectedCourse.id);
      } else {
        loadStudents(selectedCourse.id);
      }
    } catch (err: any) {
      showSnackbar(err.message || 'Error sending invitation', 'error');
    } finally {
      setIsInviting(false);
    }
  }

  // Helper to convert date and time to ISO string for Google Classroom scheduledTime
  function getScheduledTimeISO(
    dateObj: DatePickerValue | null,
    timeObj: TimePickerValue | null
  ): string | undefined {
    if (!dateObj) return undefined;
    const d = new Date(
      dateObj.year,
      dateObj.month - 1,
      dateObj.day,
      timeObj?.hours ?? 8,
      timeObj?.minutes ?? 0,
      0
    );
    return d.toISOString();
  }

  // 14. Modals and CRUD - Optimistic UI
  function openCreateModal(type: ActivityType) {
    setShowCreateMenu(false);
    setShowCreateActivityDialog(false);
    setCreateModalType(type);
    setFormTitle('');
    setFormDescription('');
    setFormMaxPoints(100);
    setFormTopicId(topics.length > 0 ? topics[0].id : '');
    setFormQuestionType('SHORT_ANSWER_QUESTION');
    setFormChoices(['Option 1', 'Option 2']);
    setFormLink('');
    setFormDueDate(null);
    setFormDueTime(null);
    setFormState('PUBLISHED');
    setFormScheduledDate(null);
    setFormScheduledTime(null);
  }

  async function handleCreateSubmit(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse) return;

    if (formState === 'SCHEDULED' && createModalType !== 'TOPIC') {
      if (!formScheduledDate) {
        showSnackbar(t.scheduledTimeRequired || (lang === 'vi' ? 'Vui lòng chọn ngày lên lịch đăng' : 'Please select a scheduled date'), 'warning');
        return;
      }
      const iso = getScheduledTimeISO(formScheduledDate, formScheduledTime);
      if (!iso || new Date(iso).getTime() <= Date.now()) {
        showSnackbar(t.scheduledTimeRequired || (lang === 'vi' ? 'Thời gian lên lịch phải ở tương lai' : 'Scheduled time must be in the future'), 'warning');
        return;
      }
    }

    const prevTopics = [...topics];
    const prevMaterials = [...materials];
    const prevCoursework = [...coursework];
    const tempId = `temp-${Date.now()}`;
    const scheduledTime = formState === 'SCHEDULED' ? getScheduledTimeISO(formScheduledDate, formScheduledTime) : undefined;
    const currentModalType = createModalType;
    const currentTitle = formTitle.trim();
    const currentDescription = formDescription;
    const currentMaxPoints = formMaxPoints;
    const currentTopicId = formTopicId;
    const currentLink = formLink;
    const currentDueDate = formDueDate;
    const currentDueTime = formDueTime;
    const currentState = formState;
    const currentQuestionType = formQuestionType;
    const currentChoices = formChoices;

    // 1. OPTIMISTIC UPDATE: add item immediately and close modal
    if (currentModalType === 'TOPIC') {
      const optimisticTopic: ClassroomTopic = {
        id: tempId,
        courseId: selectedCourse.id,
        name: currentTitle,
        updateTime: new Date().toISOString(),
      };
      setTopics((prev) => [...prev, optimisticTopic]);
    } else if (currentModalType === 'MATERIAL') {
      const optimisticMaterial: ClassroomMaterial = {
        id: tempId,
        courseId: selectedCourse.id,
        title: currentTitle,
        description: currentDescription,
        topicId: currentTopicId || undefined,
        state: currentState,
        scheduledTime,
        alternateLink: '#',
        creationTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
      };
      setMaterials((prev) => [optimisticMaterial, ...prev]);
    } else {
      const workType = currentModalType === 'QUESTION' ? currentQuestionType : 'ASSIGNMENT';
      const optimisticCw: ClassroomCourseWork = {
        id: tempId,
        courseId: selectedCourse.id,
        title: currentTitle,
        description: currentDescription,
        maxPoints: currentMaxPoints,
        workType,
        topicId: currentTopicId || undefined,
        state: currentState,
        scheduledTime,
        dueDate: currentDueDate ? { year: currentDueDate.year, month: currentDueDate.month, day: currentDueDate.day } : undefined,
        dueTime: currentDueDate ? (currentDueTime ? { hours: currentDueTime.hours, minutes: currentDueTime.minutes } : { hours: 23, minutes: 59 }) : undefined,
        alternateLink: '#',
        creationTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
      };
      setCoursework((prev) => [optimisticCw, ...prev]);
    }

    setCreateModalType(null);

    try {
      if (currentModalType === 'TOPIC') {
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/topics`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: currentTitle }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create topic');
        if (data.topic?.id) {
          setTopics((prev) => prev.map((t) => (t.id === tempId ? { ...t, id: data.topic.id } : t)));
        }
        showSnackbar(lang === 'vi' ? 'Đã tạo chủ đề thành công' : 'Topic created successfully', 'success');
      } else if (currentModalType === 'MATERIAL') {
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/materials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: currentTitle,
            description: currentDescription,
            topicId: currentTopicId || undefined,
            link: currentLink || undefined,
            state: currentState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create material');
        if (data.material?.id) {
          setMaterials((prev) => prev.map((m) => (m.id === tempId ? { ...m, id: data.material.id } : m)));
        }
        showSnackbar(lang === 'vi' ? 'Đã lưu tài liệu thành công' : 'Material saved successfully', 'success');
      } else {
        const workType = currentModalType === 'QUESTION' ? currentQuestionType : 'ASSIGNMENT';
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: currentTitle,
            description: currentDescription,
            maxPoints: currentMaxPoints,
            workType,
            topicId: currentTopicId || undefined,
            choices: currentQuestionType === 'MULTIPLE_CHOICE_QUESTION' ? currentChoices : undefined,
            link: currentLink || undefined,
            dueDate: currentDueDate ? { year: currentDueDate.year, month: currentDueDate.month, day: currentDueDate.day } : undefined,
            dueTime: currentDueDate ? (currentDueTime ? { hours: currentDueTime.hours, minutes: currentDueTime.minutes } : { hours: 23, minutes: 59 }) : undefined,
            state: currentState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create activity');

        // Update coursework id and handle cleared due time if any
        const createdCw = data.coursework;
        if (createdCw?.id) {
          setCoursework((prev) =>
            prev.map((c) =>
              c.id === tempId
                ? {
                    ...c,
                    id: createdCw.id,
                  }
                : c
            )
          );

          if (!currentDueTime) {
            setCourseworkSettings((prev) => ({
              ...prev,
              [createdCw.id]: {
                isDueTimeCleared: true,
              },
            }));

            try {
              await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework-settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  courseWorkId: createdCw.id,
                  isDueTimeCleared: true,
                }),
              });
            } catch (e) {
              console.warn('Failed to save coursework settings:', e);
            }
          }
        }

        showSnackbar(lang === 'vi' ? 'Đã lưu hoạt động thành công' : 'Activity saved successfully', 'success');
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      if (currentModalType === 'TOPIC') setTopics(prevTopics);
      else if (currentModalType === 'MATERIAL') setMaterials(prevMaterials);
      else setCoursework(prevCoursework);
      showSnackbar(err.message, 'error');
    }
  }

  function handleCreateAttendanceActivity() {
    setShowCreateMenu(false);
    setShowCreateActivityDialog(false);
    if (!selectedCourse) return;

    // Check if an attendance module activity is already registered
    const existingExt = Object.values(extensionActivities).find(
      (ext: any) => ext.module_type === 'ATTENDANCE'
    );

    if (existingExt) {
      handleOpenAttendanceWorkspace();
      return;
    }

    // Open modal to allow editing Title & Instructions before creation
    setShowCreateAttendanceModal(true);
  }

  function openEditModal(type: 'coursework' | 'material' | 'topic', item: any) {
    // Intercept extension modules (e.g. Attendance & Flashcards)
    if (item?.id && extensionActivities[item.id]) {
      const ext = extensionActivities[item.id];
      if (ext.module_type === 'ATTENDANCE') {
        handleOpenAttendanceWorkspace();
        return;
      }
      if (ext.module_type === 'FLASHCARD') {
        handleOpenFlashcardWorkspace(item.id, item.title || ext.title || 'Flashcards');
        return;
      }
      if (ext.module_type === 'QUIZ') {
        window.open(`/quiz?classId=${selectedCourse?.id}&activityId=${ext.config?.activity_id || ext.id}&courseWorkId=${item.id}`, '_blank');
        return;
      }
    }

    setEditingItem({ type, id: item.id, item });
    if (type === 'topic') {
      setFormTitle(item.name);
      setFormDueDate(null);
      setFormDueTime(null);
      setFormState('PUBLISHED');
      setFormScheduledDate(null);
      setFormScheduledTime(null);
    } else {
      setFormTitle(item.title);
      setFormDescription(item.description || '');
      setFormMaxPoints(item.maxPoints && item.maxPoints > 0 ? item.maxPoints : 0);
      setFormTopicId(item.topicId || '');
      setFormState(item.state === 'SCHEDULED' ? 'SCHEDULED' : item.state === 'DRAFT' ? 'DRAFT' : 'PUBLISHED');
      if (item.scheduledTime) {
        const d = new Date(item.scheduledTime);
        setFormScheduledDate({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });
        setFormScheduledTime({ hours: d.getHours(), minutes: d.getMinutes() });
      } else {
        setFormScheduledDate(null);
        setFormScheduledTime(null);
      }
      if (type === 'coursework') {
        setFormDueDate(item.dueDate ? { year: item.dueDate.year, month: item.dueDate.month, day: item.dueDate.day } : null);
        const cwSetting = courseworkSettings[item.id];
        const isDefaultEOD = item.dueTime?.hours === 23 && (item.dueTime?.minutes === 59 || item.dueTime?.minutes === undefined);
        const isTimeCleared = cwSetting?.isDueTimeCleared || (!item.dueTime) || isDefaultEOD;
        setFormDueTime(isTimeCleared ? null : { hours: item.dueTime.hours ?? 23, minutes: item.dueTime.minutes ?? 59 });
      } else {
        setFormDueDate(null);
        setFormDueTime(null);
      }
    }
  }

  async function handleEditSubmit(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse || !editingItem) return;

    if (formState === 'SCHEDULED' && editingItem.type !== 'topic') {
      if (!formScheduledDate) {
        showSnackbar(t.scheduledTimeRequired || (lang === 'vi' ? 'Vui lòng chọn ngày lên lịch đăng' : 'Please select a scheduled date'), 'warning');
        return;
      }
      const iso = getScheduledTimeISO(formScheduledDate, formScheduledTime);
      if (!iso || new Date(iso).getTime() <= Date.now()) {
        showSnackbar(t.scheduledTimeRequired || (lang === 'vi' ? 'Thời gian lên lịch phải ở tương lai' : 'Scheduled time must be in the future'), 'warning');
        return;
      }
    }

    const prevTopics = [...topics];
    const prevMaterials = [...materials];
    const prevCoursework = [...coursework];
    const prevCourseworkSettings = { ...courseworkSettings };
    const targetId = editingItem.id;
    const currentItem = editingItem;
    const scheduledTime = formState === 'SCHEDULED' ? getScheduledTimeISO(formScheduledDate, formScheduledTime) : null;
    const currentTitle = formTitle.trim();
    const currentDescription = formDescription;
    const currentMaxPoints = formMaxPoints;
    const currentTopicId = formTopicId;
    const currentState = formState;
    const currentDueDate = formDueDate;
    const currentDueTime = formDueTime;

    // 1. OPTIMISTIC UPDATE: update local state immediately and close modal
    if (currentItem.type === 'topic') {
      setTopics((prev) =>
        prev.map((t) => (t.id === targetId ? { ...t, name: currentTitle } : t))
      );
    } else if (currentItem.type === 'material') {
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === targetId
            ? {
                ...m,
                title: currentTitle,
                description: currentDescription,
                topicId: currentTopicId || undefined,
                state: currentState,
                scheduledTime: scheduledTime || undefined,
              }
            : m
        )
      );
    } else {
      setCoursework((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                title: currentTitle,
                description: currentDescription,
                maxPoints: currentMaxPoints,
                topicId: currentTopicId || undefined,
                state: currentState,
                scheduledTime: scheduledTime || undefined,
                dueDate: currentDueDate ? { year: currentDueDate.year, month: currentDueDate.month, day: currentDueDate.day } : undefined,
                dueTime: currentDueDate ? (currentDueTime ? { hours: currentDueTime.hours, minutes: currentDueTime.minutes } : { hours: 23, minutes: 59 }) : undefined,
              }
            : c
        )
      );
      setCourseworkSettings((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          isDueTimeCleared: !currentDueTime,
        },
      }));
    }
    setEditingItem(null);

    try {
      if (currentItem.type === 'topic') {
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/topics/${targetId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: currentTitle }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update topic');
        showSnackbar(lang === 'vi' ? 'Đã cập nhật chủ đề thành công' : 'Topic updated successfully', 'success');
      } else if (currentItem.type === 'material') {
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/materials/${targetId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: currentTitle,
            description: currentDescription,
            topicId: currentTopicId || null,
            state: currentState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update material');
        showSnackbar(lang === 'vi' ? 'Đã cập nhật tài liệu thành công' : 'Material updated successfully', 'success');
      } else {
        // Coursework
        const origItem = currentItem.item;
        const origTitle = (origItem?.title || '').trim();
        const origDesc = (origItem?.description || '').trim();
        const origPoints = origItem?.maxPoints !== undefined && origItem?.maxPoints !== null ? Number(origItem.maxPoints) : 100;
        const origTopic = origItem?.topicId || '';
        const origState = origItem?.state || 'PUBLISHED';
        const origSched = origItem?.scheduledTime || null;
        const origDue = origItem?.dueDate ? { year: origItem.dueDate.year, month: origItem.dueDate.month, day: origItem.dueDate.day } : null;
        const origTime = origItem?.dueTime ? { hours: origItem.dueTime.hours ?? 23, minutes: origItem.dueTime.minutes ?? 59 } : null;

        const titleChanged = currentTitle !== origTitle;
        const descChanged = currentDescription.trim() !== origDesc;
        const pointsChanged = Number(currentMaxPoints) !== Number(origPoints);
        const topicChanged = (currentTopicId || '') !== (origTopic || '');
        const stateChanged = currentState !== origState;
        const schedChanged = scheduledTime !== origSched;
        const dueChanged = JSON.stringify(currentDueDate || null) !== JSON.stringify(origDue || null);
        const timeChanged = currentDueDate
          ? (currentDueTime?.hours ?? 23) !== (origTime?.hours ?? 23) || (currentDueTime?.minutes ?? 59) !== (origTime?.minutes ?? 59)
          : Boolean(origDue);

        const googleClassroomFieldsChanged =
          titleChanged ||
          descChanged ||
          pointsChanged ||
          topicChanged ||
          stateChanged ||
          schedChanged ||
          dueChanged ||
          timeChanged;

        if (googleClassroomFieldsChanged) {
          const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework/${targetId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: currentTitle,
              description: currentDescription,
              maxPoints: currentMaxPoints,
              topicId: currentTopicId || null,
              dueDate: currentDueDate ? { year: currentDueDate.year, month: currentDueDate.month, day: currentDueDate.day } : null,
              dueTime: currentDueDate ? (currentDueTime ? { hours: currentDueTime.hours, minutes: currentDueTime.minutes } : { hours: 23, minutes: 59 }) : null,
              state: currentState,
              scheduledTime,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.details || data.error || 'Failed to update coursework');
          }
        }

        // Save due time cleared state in Supabase
        try {
          await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework-settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              courseWorkId: targetId,
              isDueTimeCleared: !currentDueTime,
            }),
          });
        } catch (e) {
          console.warn('Failed to save coursework settings:', e);
        }

        showSnackbar(lang === 'vi' ? 'Đã cập nhật thay đổi thành công' : 'Updated successfully', 'success');
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      if (currentItem.type === 'topic') setTopics(prevTopics);
      else if (currentItem.type === 'material') setMaterials(prevMaterials);
      else {
        setCoursework(prevCoursework);
        setCourseworkSettings(prevCourseworkSettings);
      }
      showSnackbar(err.message, 'error');
    }
  }

  async function handlePublishNow(type: 'coursework' | 'material', item: any) {
    if (!selectedCourse) return;
    const prevCoursework = [...coursework];
    const prevMaterials = [...materials];

    // 1. OPTIMISTIC UPDATE: Set status to PUBLISHED immediately
    if (type === 'material') {
      setMaterials((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, state: 'PUBLISHED' } : m))
      );
    } else {
      setCoursework((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, state: 'PUBLISHED' } : c))
      );
    }

    try {
      const endpoint = type === 'material'
        ? `/api/classroom/courses/${selectedCourse.id}/materials/${item.id}`
        : `/api/classroom/courses/${selectedCourse.id}/coursework/${item.id}`;
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          state: 'PUBLISHED',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Failed to publish');

      showSnackbar(lang === 'vi' ? 'Đã giao bài thành công' : 'Published successfully', 'success');
      if (type === 'material') {
        loadMaterials(selectedCourse.id);
      } else {
        loadCoursework(selectedCourse.id);
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      if (type === 'material') {
        setMaterials(prevMaterials);
      } else {
        setCoursework(prevCoursework);
      }
      showSnackbar(err.message, 'error');
    }
  }

  function handleDelete(type: 'coursework' | 'material' | 'topic', id: string, name: string) {
    if (!selectedCourse) return;
    setConfirmDialog({
      open: true,
      title: t.confirmDelete,
      message: `"${name}"`,
      onConfirm: async () => {
        const prevTopics = [...topics];
        const prevCoursework = [...coursework];
        const prevMaterials = [...materials];

        // 1. OPTIMISTIC UPDATE: remove from lists immediately and close confirmation
        setConfirmDialog({ open: false, title: '', message: '', onConfirm: () => {} });
        if (type === 'topic') {
          setTopics((prev) => prev.filter((t) => t.id !== id));
        } else if (type === 'material') {
          setMaterials((prev) => prev.filter((m) => m.id !== id));
        } else {
          setCoursework((prev) => prev.filter((c) => c.id !== id));
        }

        try {
          let endpoint = '';
          if (type === 'topic') endpoint = `/api/classroom/courses/${selectedCourse.id}/topics/${id}`;
          else if (type === 'material') endpoint = `/api/classroom/courses/${selectedCourse.id}/materials/${id}`;
          else endpoint = `/api/classroom/courses/${selectedCourse.id}/coursework/${id}`;

          const res = await fetch(endpoint, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.details || data.error || 'Failed to delete');

          showSnackbar(lang === 'vi' ? 'Đã xoá thành công' : 'Deleted successfully', 'success');
        } catch (err: any) {
          // 2. ROLLBACK ON ERROR
          if (type === 'topic') setTopics(prevTopics);
          else if (type === 'material') setMaterials(prevMaterials);
          else setCoursework(prevCoursework);
          showSnackbar(err.message, 'error');
        }
      },
    });
  }

    // 15. Topic Filter & Unified Activities Logic
  const topicMap = useMemo(() => new Map(topics.map((tp) => [tp.id, tp])), [topics]);
  const knownTopicIds = useMemo(() => new Set(topics.map((tp) => tp.id)), [topics]);

  const allActivities = useMemo<UnifiedActivity[]>(() => {
    const works: UnifiedActivity[] = coursework.map((w) => ({
      id: w.id,
      type: 'coursework',
      item: w,
      topicId: w.topicId || null,
      creationTime: w.creationTime || null,
      updateTime: w.updateTime || null,
      title: w.title || '',
    }));
    const mats: UnifiedActivity[] = materials.map((m) => ({
      id: m.id,
      type: 'material',
      item: m,
      topicId: m.topicId || null,
      creationTime: m.creationTime || null,
      updateTime: m.updateTime || null,
      title: m.title || '',
    }));
    return [...works, ...mats];
  }, [coursework, materials]);

  const filteredActivities = useMemo(() => {
    if (selectedStatusFilter === 'ALL') return allActivities;
    return allActivities.filter((act) => (act.item as any).state === selectedStatusFilter);
  }, [allActivities, selectedStatusFilter]);

  const publishedCount = useMemo(() => allActivities.filter((a) => (a.item as any).state === 'PUBLISHED').length, [allActivities]);
  const draftCount = useMemo(() => allActivities.filter((a) => (a.item as any).state === 'DRAFT').length, [allActivities]);
  const scheduledCount = useMemo(() => allActivities.filter((a) => (a.item as any).state === 'SCHEDULED').length, [allActivities]);

  // Curriculum & chronological ordering matching Google Classroom UI
  function getOrderedActivities(acts: UnifiedActivity[], groupKey?: string): UnifiedActivity[] {
    const customOrder = groupKey ? customActivityOrders[groupKey] : undefined;
    if (customOrder && customOrder.length > 0) {
      const list = [...acts];
      return list.sort((a, b) => {
        const idxA = customOrder.indexOf(a.id);
        const idxB = customOrder.indexOf(b.id);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        const rankA = extractCurriculumRank(a.title, a.type === 'material', a.creationTime);
        const rankB = extractCurriculumRank(b.title, b.type === 'material', b.creationTime);
        if (rankA[0] !== rankB[0]) return rankA[0] - rankB[0];
        if (rankA[1] !== rankB[1]) return rankA[1] - rankB[1];
        return (a.title || '').localeCompare(b.title || '', undefined, { numeric: true });
      });
    }

    return [...acts].sort((a, b) => {
      const rankA = extractCurriculumRank(a.title, a.type === 'material', a.creationTime);
      const rankB = extractCurriculumRank(b.title, b.type === 'material', b.creationTime);
      if (rankA[0] !== rankB[0]) return rankA[0] - rankB[0];
      if (rankA[1] !== rankB[1]) return rankA[1] - rankB[1];
      return (a.title || '').localeCompare(b.title || '', undefined, { numeric: true });
    });
  }

  const displayedTopics = useMemo(() => {
    if (selectedTopicFilter === 'ALL') {
      return topics;
    }
    return topics.filter((tp) => tp.id === selectedTopicFilter);
  }, [topics, selectedTopicFilter]);

  const unassignedActivities = useMemo(() => {
    const unassigned = filteredActivities.filter((act) => !act.topicId || !knownTopicIds.has(act.topicId));
    return getOrderedActivities(unassigned, 'UNASSIGNED');
  }, [filteredActivities, knownTopicIds, customActivityOrders]);

  const hasUnassignedItems = (selectedTopicFilter === 'ALL' || selectedTopicFilter === 'NO_TOPIC') &&
    unassignedActivities.length > 0;

  const totalActivitiesCount = allActivities.length;

  function toggleTopicCollapse(topicId: string) {
    setCollapsedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  }

  function toggleActivityExpand(id: string) {
    setExpandedActivityIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const isAllTopicsCollapsed = topics.length > 0 && topics.every((tp) => Boolean(collapsedTopics[tp.id]));

  function toggleCollapseAll() {
    if (isAllTopicsCollapsed) {
      setCollapsedTopics({});
    } else {
      const allCol: { [topicId: string]: boolean } = {};
      topics.forEach((tp) => {
        allCol[tp.id] = true;
      });
      setCollapsedTopics(allCol);
      setExpandedActivityIds({});
    }
  }

  function copyLinkToClipboard(url: string) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      showSnackbar(
        lang === 'vi' ? 'Đã sao chép đường liên kết vào khay nhớ tạm' : 'Link copied to clipboard',
        'success'
      );
    }
  }

  function formatClassroomDate(item: any): string {
    // 1. Scheduled activity
    if (item.state === 'SCHEDULED') {
      if (item.scheduledTime) {
        const dateStr = formatDate(item.scheduledTime);
        const timeStr = formatTime(item.scheduledTime);
        return lang === 'vi' ? `Đã lên lịch: ${dateStr} • ${timeStr}` : `Scheduled: ${dateStr} • ${timeStr}`;
      }
      return lang === 'vi' ? 'Đã lên lịch' : 'Scheduled';
    }

    // 2. Draft activity
    if (item.state === 'DRAFT') {
      if (item.updateTime) {
        const dateStr = formatDate(item.updateTime);
        return lang === 'vi' ? `Bản nháp (lưu ${dateStr})` : `Draft (saved ${dateStr})`;
      }
      return lang === 'vi' ? 'Bản nháp' : 'Draft';
    }

    // 3. Due date (coursework)
    if (item.dueDate) {
      const dateStr = formatDate(item.dueDate);
      const cwSetting = courseworkSettings[item.id];
      const isDefaultEOD = item.dueTime?.hours === 23 && (item.dueTime?.minutes === 59 || item.dueTime?.minutes === undefined);
      const isTimeCleared = cwSetting?.isDueTimeCleared || (!item.dueTime) || isDefaultEOD;

      const timeStr = (!isTimeCleared && item.dueTime?.hours !== undefined)
        ? ` • ${formatTime(item.dueTime)}`
        : '';
      return lang === 'vi' ? `Hạn nộp: ${dateStr}${timeStr}` : `Due: ${dateStr}${timeStr}`;
    }

    // 4. Posted or edited date
    const dateToFormat = item.updateTime || item.creationTime;
    if (!dateToFormat) return '';

    const d = new Date(dateToFormat);
    const now = new Date();

    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    const isEdited = Boolean(
      item.updateTime &&
      item.creationTime &&
      new Date(item.updateTime).getTime() - new Date(item.creationTime).getTime() > 120000
    );
    const prefix = isEdited
      ? (lang === 'vi' ? 'Đã sửa' : 'Edited')
      : (lang === 'vi' ? 'Đã đăng' : 'Posted');

    if (isToday) {
      return `${prefix} ${lang === 'vi' ? 'hôm nay' : 'Today'} • ${formatTime(d)}`;
    }
    if (isYesterday) {
      return `${prefix} ${lang === 'vi' ? 'hôm qua' : 'Yesterday'} • ${formatTime(d)}`;
    }

    return `${prefix} ${formatDate(d)}`;
  }

  interface AttachmentItem {
    id: string;
    title: string;
    type: string;
    url: string;
    thumbnailUrl: string | null;
    icon: string;
  }

  function getAttachmentList(item: any): AttachmentItem[] {
    const list: AttachmentItem[] = [];
    if (!item.materials || !Array.isArray(item.materials)) return list;

    item.materials.forEach((m: any, index: number) => {
      if (m.driveFile) {
        const df = m.driveFile.driveFile || m.driveFile;
        const title = df.title || 'Drive File';
        const url = df.alternateLink || '';
        const thumbnailUrl = df.thumbnailUrl || null;

        let typeLabel = lang === 'vi' ? 'Tệp Google Drive' : 'Google Drive File';
        let icon = 'description';
        const lower = title.toLowerCase();
        if (lower.match(/\.(jpg|jpeg|png|webp|gif|svg)$/)) {
          typeLabel = lang === 'vi' ? 'Hình ảnh' : 'Image';
          icon = 'image';
        } else if (lower.match(/\.(pdf)$/)) {
          typeLabel = 'PDF';
          icon = 'picture_as_pdf';
        } else if (lower.match(/\.(mp4|mov|avi|mkv)$/)) {
          typeLabel = 'Video';
          icon = 'movie';
        } else if (lower.includes('slides') || lower.match(/\.(ppt|pptx)$/)) {
          typeLabel = 'Google Slides';
          icon = 'slideshow';
        } else if (lower.includes('sheets') || lower.match(/\.(xls|xlsx|csv)$/)) {
          typeLabel = 'Google Sheets';
          icon = 'table_chart';
        } else if (lower.includes('docs') || lower.match(/\.(doc|docx)$/)) {
          typeLabel = 'Google Docs';
          icon = 'article';
        }

        list.push({
          id: df.id || `drive_${index}`,
          title,
          type: typeLabel,
          url,
          thumbnailUrl,
          icon,
        });
      } else if (m.youtubeVideo) {
        const yv = m.youtubeVideo;
        const title = yv.title || 'YouTube video';
        const url = yv.alternateLink || (yv.id ? `https://www.youtube.com/watch?v=${yv.id}` : '');
        const thumbnailUrl = yv.thumbnailUrl || (yv.id ? `https://img.youtube.com/vi/${yv.id}/hqdefault.jpg` : null);

        list.push({
          id: yv.id || `yt_${index}`,
          title,
          type: 'YouTube video',
          url,
          thumbnailUrl,
          icon: 'smart_display',
        });
      } else if (m.link) {
        const lk = m.link;
        const url = lk.url || '';
        const thumbnailUrl = lk.thumbnailUrl || null;
        const isFlashcardLink = url.includes('/flashcards') || url.includes('flashcard');
        const isAttendanceLink = url.includes('/attendance');
        let defaultTitle = lk.url || 'Web link';
        let typeLabel = lang === 'vi' ? 'Liên kết' : 'Link';
        let icon = 'link';

        if (isFlashcardLink) {
          defaultTitle = lang === 'vi' ? 'Sổ tay Flashcards' : 'Flashcards Deck';
          typeLabel = defaultTitle;
          icon = 'style';
        } else if (isAttendanceLink) {
          defaultTitle = lang === 'vi' ? 'Điểm danh & Chuyên cần' : 'Attendance & Participation';
          typeLabel = defaultTitle;
          icon = 'fact_check';
        }
        const title = lk.title && lk.title !== 'Web link' ? lk.title : defaultTitle;

        list.push({
          id: `link_${index}`,
          title,
          type: typeLabel,
          url,
          thumbnailUrl,
          icon,
        });
      } else if (m.form) {
        const fm = m.form;
        const title = fm.title || 'Google Forms';
        const url = fm.formUrl || fm.responseUrl || '';
        const thumbnailUrl = fm.thumbnailUrl || null;

        list.push({
          id: `form_${index}`,
          title,
          type: 'Google Forms',
          url,
          thumbnailUrl,
          icon: 'quiz',
        });
      }
    });

    return list;
  }

  function renderActivityCard(
    item: any,
    type: 'coursework' | 'material',
    index?: number,
    totalCount?: number,
    onMoveUp?: () => void,
    onMoveDown?: () => void
  ) {
    const isMaterial = type === 'material';
    const extActivity = extensionActivities[item.id];
    const isAttendance = extActivity?.module_type === 'ATTENDANCE';
    const isFlashcard = extActivity?.module_type === 'FLASHCARD';
    const isQuestion = item.workType === 'SHORT_ANSWER_QUESTION' || item.workType === 'MULTIPLE_CHOICE_QUESTION';
    const isQuiz = item.workType === 'ASSIGNMENT' && item.materials?.some((m: any) => m.form || m.link?.url?.includes('forms'));
    const isExpanded = Boolean(expandedActivityIds[item.id]);
    const isDraft = item.state === 'DRAFT';
    const isScheduled = item.state === 'SCHEDULED';
    const dateLabel = formatClassroomDate(item);
    const attachments = getAttachmentList(item);
    const isMenuOpen = openMenuKey === `act_${item.id}`;

    const iconType = isAttendance
      ? 'fact_check'
      : isFlashcard
      ? 'style'
      : isMaterial
      ? 'bookmark'
      : isQuestion
      ? 'help'
      : isQuiz
      ? 'quiz'
      : 'assignment';
    const typeLabel = isAttendance
      ? (lang === 'vi' ? 'Điểm danh / Chuyên cần' : 'Attendance & Participation')
      : isFlashcard
      ? (lang === 'vi' ? 'Sổ tay Flashcards' : 'Flashcards Material')
      : isMaterial
      ? t.material
      : isQuestion
      ? t.question
      : isQuiz
      ? t.quizAssignment
      : t.assignment;
    const pointsLabel = !isMaterial
      ? (item.maxPoints && item.maxPoints > 0 ? `${item.maxPoints} pts` : t.ungraded)
      : null;
    const gradeCategoryName = item.gradeCategory?.name || (item.gradeCategoryId && selectedCourse?.gradebookSettings?.gradeCategories?.find((c: any) => c.id === item.gradeCategoryId)?.name) || null;

    if (isExpanded) {
      return (
        <div
          key={item.id}
          className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] md-elevation-1 p-5 my-3 transition-all space-y-4"
        >
          {/* Header of Expanded Card */}
          <div
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => toggleActivityExpand(item.id)}
          >
            <div className="flex items-center space-x-3.5 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-full bg-[var(--app-primary)]/10 text-[var(--app-primary)] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">{iconType}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="md-typescale-title-medium font-bold text-[var(--app-text-primary)] hover:text-[var(--app-primary)] transition-colors flex items-center flex-wrap gap-2 truncate">
                  <span className="truncate">{item.title}</span>
                  {isAttendance && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 dark:bg-red-950/60 text-[var(--app-primary)] border border-red-200 dark:border-red-900/40 shrink-0">
                      <span className="material-symbols-outlined text-[13px] mr-1">fact_check</span>
                      {lang === 'vi' ? 'Điểm danh' : 'Attendance'}
                    </span>
                  )}
                  {isDraft && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)] border border-[var(--app-border)] shrink-0">
                      {lang === 'vi' ? 'Bản nháp' : 'Draft'}
                    </span>
                  )}
                  {isScheduled && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--app-primary)]/10 text-[var(--app-primary)] border border-[var(--app-primary)]/20 shrink-0">
                      <span className="material-symbols-outlined text-[13px] mr-1">schedule</span>
                      {lang === 'vi' ? 'Đã lên lịch' : 'Scheduled'}
                    </span>
                  )}
                </h4>
                <div className="flex items-center space-x-2 md-typescale-body-small text-[var(--app-text-secondary)] mt-0.5">
                  <span>{typeLabel}</span>
                  {pointsLabel && (
                    <>
                      <span>•</span>
                      <span className="font-semibold">{pointsLabel}</span>
                    </>
                  )}
                  {gradeCategoryName && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] border border-[var(--app-border)]">
                        {gradeCategoryName}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-1 shrink-0 ml-3">
              {dateLabel && (
                <span className="md-typescale-label-small text-[var(--app-text-secondary)] mr-2 hidden sm:inline-block">
                  {dateLabel}
                </span>
              )}
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <MdIconButton
                  onClick={(e: any) => {
                    e.stopPropagation();
                    setOpenMenuKey(isMenuOpen ? null : `act_${item.id}`);
                  }}
                  title={lang === 'vi' ? 'Tuỳ chọn' : 'Options'}
                >
                  <span className="material-symbols-outlined text-[var(--app-icon)]">more_vert</span>
                </MdIconButton>

                {/* 3-dots Menu */}
                {isMenuOpen && (
                  <div
                    className="absolute right-0 top-full mt-1 w-60 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] md-elevation-3 py-1.5 z-50 overflow-hidden shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!isStudent && (
                      <MdMenuItem
                        onClick={() => {
                          setOpenMenuKey(null);
                          openEditModal(type, item);
                        }}
                      >
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                          {isAttendance ? 'fact_check' : isFlashcard ? 'style' : 'edit'}
                        </span>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                          {isAttendance
                            ? (lang === 'vi' ? 'Cấu hình điểm danh' : 'Configure attendance')
                            : isFlashcard
                            ? (lang === 'vi' ? 'Mở Sổ tay Flashcards' : 'Open Flashcards')
                            : t.edit}
                        </div>
                      </MdMenuItem>
                    )}
                    {!isStudent && (item.state === 'DRAFT' || item.state === 'SCHEDULED') && (
                      <MdMenuItem
                        onClick={() => {
                          setOpenMenuKey(null);
                          handlePublishNow(type, item);
                        }}
                      >
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">send</span>
                        <div slot="headline" className="md-typescale-label-large font-bold text-[var(--app-primary)]">{t.publishNowAction}</div>
                      </MdMenuItem>
                    )}
                    {!isStudent && onMoveUp && index !== undefined && index > 0 && (
                      <MdMenuItem
                        onClick={() => {
                          setOpenMenuKey(null);
                          onMoveUp();
                        }}
                      >
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">arrow_upward</span>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                          {lang === 'vi' ? 'Di chuyển lên' : 'Move up'}
                        </div>
                      </MdMenuItem>
                    )}
                    {!isStudent && onMoveDown && index !== undefined && totalCount !== undefined && index < totalCount - 1 && (
                      <MdMenuItem
                        onClick={() => {
                          setOpenMenuKey(null);
                          onMoveDown();
                        }}
                      >
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">arrow_downward</span>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                          {lang === 'vi' ? 'Di chuyển xuống' : 'Move down'}
                        </div>
                      </MdMenuItem>
                    )}
                    {!isStudent && (
                      <MdMenuItem
                        onClick={() => {
                          setOpenMenuKey(null);
                          handleDelete(type, item.id, item.title);
                        }}
                      >
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">delete</span>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-primary)]">{t.delete}</div>
                      </MdMenuItem>
                    )}
                    {item.alternateLink && (
                      <MdMenuItem
                        onClick={() => {
                          setOpenMenuKey(null);
                          copyLinkToClipboard(item.alternateLink);
                        }}
                      >
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">link</span>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                          {lang === 'vi' ? 'Sao chép đường liên kết' : 'Copy link'}
                        </div>
                      </MdMenuItem>
                    )}
                    {item.alternateLink && (
                      <MdMenuItem
                        href={item.alternateLink}
                        target="_blank"
                        onClick={() => setOpenMenuKey(null)}
                      >
                        <div slot="start" className="flex items-center">
                          <GoogleClassroomIcon className="w-5 h-5" />
                        </div>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                          {lang === 'vi' ? 'Mở trong Classroom' : 'Open in Classroom'}
                        </div>
                      </MdMenuItem>
                    )}
                  </div>
                )}
              </div>

              <MdIconButton
                onClick={() => toggleActivityExpand(item.id)}
                title={lang === 'vi' ? 'Thu gọn' : 'Collapse'}
              >
                <span className="material-symbols-outlined text-[var(--app-icon)]">expand_less</span>
              </MdIconButton>
            </div>
          </div>

          <MdDivider />

          {/* Description Body */}
          {item.description && (
            <div className="md-typescale-body-medium text-[var(--app-text-primary)] whitespace-pre-wrap leading-relaxed">
              {item.description}
            </div>
          )}

          {/* Attachments Grid */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {attachments.map((att) => (
                <a
                  key={att.id}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (att.icon === 'style' || att.url?.includes('/flashcards') || att.url?.includes('flashcard')) {
                      e.preventDefault();
                      handleOpenFlashcardWorkspace(item.id, item.title || 'Flashcards');
                    } else if (att.icon === 'fact_check' || att.url?.includes('/attendance')) {
                      e.preventDefault();
                      handleOpenAttendanceWorkspace();
                    }
                  }}
                  className="group flex items-stretch border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] rounded-2xl overflow-hidden md-elevation-0 hover:md-elevation-1 transition-all w-full sm:max-w-md no-underline"
                >
                  <div className="p-3.5 flex-1 min-w-0 flex flex-col justify-center">
                    <span className="md-typescale-label-large font-bold text-[var(--app-text-primary)] group-hover:underline truncate">
                      {att.title}
                    </span>
                    <span className="md-typescale-label-small text-[var(--app-text-secondary)] mt-0.5">
                      {att.type}
                    </span>
                  </div>
                  <div className="w-24 sm:w-28 shrink-0 border-l border-[var(--app-border)] bg-[var(--app-card-bg)] flex items-center justify-center overflow-hidden">
                    {att.thumbnailUrl ? (
                      <img
                        src={att.thumbnailUrl}
                        alt={att.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                          const fallback = (e.target as HTMLElement).nextElementSibling;
                          if (fallback) fallback.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`w-full h-full flex items-center justify-center text-[var(--app-primary)] ${att.thumbnailUrl ? 'hidden' : ''}`}>
                      <span className="material-symbols-outlined text-2xl">{att.icon}</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}

          <MdDivider />

          {/* Card Footer Action Bar */}
          <div className="pt-1 flex items-center justify-between">
            {isAttendance ? (
              <MdFilledButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  handleOpenAttendanceWorkspace();
                }}
                style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
              >
                <span className="material-symbols-outlined text-sm" slot="icon">fact_check</span>
                {lang === 'vi' ? 'Mở bảng Điểm danh & Buổi học' : 'Open Attendance Workspace'}
              </MdFilledButton>
            ) : isFlashcard ? (
              <MdFilledButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  handleOpenFlashcardWorkspace(item.id, item.title || 'Flashcards');
                }}
              >
                <span className="material-symbols-outlined text-sm" slot="icon">style</span>
                {lang === 'vi' ? 'Mở Sổ tay Flashcards' : 'Open Flashcards Deck'}
              </MdFilledButton>
            ) : item.alternateLink ? (
              <MdTextButton href={item.alternateLink} target="_blank">
                <span className="material-symbols-outlined" slot="trailing-icon">arrow_outward</span>
                {isMaterial ? (lang === 'vi' ? 'Xem tài liệu' : 'View material') : (lang === 'vi' ? 'Xem bài tập' : 'View assignment')}
              </MdTextButton>
            ) : <div />}

            {!isMaterial && (
              <MdOutlinedButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  handleGradeWork(item);
                }}
              >
                <span className="material-symbols-outlined text-sm" slot="icon">grade</span>
                {t.tabGrades}
              </MdOutlinedButton>
            )}
          </div>
        </div>
      );
    }

    // Collapsed Row State using MdListItem (MD3 specification)
    return (
      <MdListItem
        key={item.id}
        type="button"
        onClick={() => toggleActivityExpand(item.id)}
        className="w-full text-left rounded-xl transition-all select-none cursor-pointer"
      >
        <div
          slot="start"
          className="w-10 h-10 rounded-full bg-[var(--app-primary)]/10 text-[var(--app-primary)] flex items-center justify-center shrink-0"
        >
          <span className="material-symbols-outlined text-xl">{iconType}</span>
        </div>

        <div slot="headline" className="md-typescale-title-small font-semibold text-[var(--app-text-primary)] flex items-center flex-wrap gap-2 truncate">
          <span className="truncate">{item.title}</span>
          {isAttendance && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 dark:bg-red-950/60 text-[var(--app-primary)] border border-red-200 dark:border-red-900/40 shrink-0">
              <span className="material-symbols-outlined text-[11px] mr-1">fact_check</span>
              {lang === 'vi' ? 'Điểm danh' : 'Attendance'}
            </span>
          )}
          {isFlashcard && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-[var(--app-title)] border border-amber-200 dark:border-amber-900/40 shrink-0">
              <span className="material-symbols-outlined text-[11px] mr-1">style</span>
              Flashcards
            </span>
          )}
          {isDraft && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)] border border-[var(--app-border)] shrink-0">
              {lang === 'vi' ? 'Bản nháp' : 'Draft'}
            </span>
          )}
          {isScheduled && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--app-primary)]/10 text-[var(--app-primary)] border border-[var(--app-primary)]/20 shrink-0">
              <span className="material-symbols-outlined text-[12px] mr-1">schedule</span>
              {lang === 'vi' ? 'Đã lên lịch' : 'Scheduled'}
            </span>
          )}
        </div>

        <div slot="supporting-text" className="md-typescale-body-small text-[var(--app-text-secondary)] flex items-center space-x-2">
          <span>{typeLabel}</span>
          {pointsLabel && (
            <>
              <span>•</span>
              <span className="font-semibold">{pointsLabel}</span>
            </>
          )}
          {gradeCategoryName && (
            <>
              <span>•</span>
              <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] border border-[var(--app-border)]">
                {gradeCategoryName}
              </span>
            </>
          )}
        </div>

        <div slot="end" className="flex items-center space-x-1" onClick={(e: any) => e.stopPropagation()}>
          {dateLabel && (
            <span className="md-typescale-label-small text-[var(--app-text-secondary)] mr-2 hidden sm:inline-block">
              {dateLabel}
            </span>
          )}
          <div className="relative">
            <MdIconButton
              onClick={(e: any) => {
                e.stopPropagation();
                setOpenMenuKey(isMenuOpen ? null : `act_${item.id}`);
              }}
              title={lang === 'vi' ? 'Tuỳ chọn' : 'Options'}
            >
              <span className="material-symbols-outlined text-[var(--app-icon)]">more_vert</span>
            </MdIconButton>

            {/* 3-dots Menu */}
            {isMenuOpen && (
              <div
                className="absolute right-0 top-full mt-1 w-60 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] md-elevation-3 py-1.5 z-50 overflow-hidden shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                {!isStudent && (
                  <MdMenuItem
                    onClick={() => {
                      setOpenMenuKey(null);
                      openEditModal(type, item);
                    }}
                  >
                    <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                      {isAttendance ? 'fact_check' : 'edit'}
                    </span>
                    <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                      {isAttendance ? (lang === 'vi' ? 'Cấu hình điểm danh' : 'Configure attendance') : t.edit}
                    </div>
                  </MdMenuItem>
                )}
                {!isStudent && (item.state === 'DRAFT' || item.state === 'SCHEDULED') && (
                  <MdMenuItem
                    onClick={() => {
                      setOpenMenuKey(null);
                      handlePublishNow(type, item);
                    }}
                  >
                    <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">send</span>
                    <div slot="headline" className="md-typescale-label-large font-bold text-[var(--app-primary)]">{t.publishNowAction}</div>
                  </MdMenuItem>
                )}
                {!isStudent && (
                  <MdMenuItem
                    onClick={() => {
                      setOpenMenuKey(null);
                      handleDelete(type, item.id, item.title);
                    }}
                  >
                    <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">delete</span>
                    <div slot="headline" className="md-typescale-label-large text-[var(--app-primary)]">{t.delete}</div>
                  </MdMenuItem>
                )}
                {item.alternateLink && (
                  <MdMenuItem
                    onClick={() => {
                      setOpenMenuKey(null);
                      copyLinkToClipboard(item.alternateLink);
                    }}
                  >
                    <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">link</span>
                    <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Sao chép đường liên kết' : 'Copy link'}
                    </div>
                  </MdMenuItem>
                )}
                {item.alternateLink && (
                  <MdMenuItem
                    href={item.alternateLink}
                    target="_blank"
                    onClick={() => setOpenMenuKey(null)}
                  >
                    <div slot="start" className="flex items-center">
                      <GoogleClassroomIcon className="w-5 h-5" />
                    </div>
                    <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Mở trong Classroom' : 'Open in Classroom'}
                    </div>
                  </MdMenuItem>
                )}
              </div>
            )}
          </div>
        </div>
      </MdListItem>
    );
  }

  // Restrict students from LMS interface - Companion View
  if (isStudent) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 my-auto min-h-[calc(100vh-140px)]">
        <div className="w-full max-w-md bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl p-6 sm:p-8 shadow-xl transition-all duration-300 space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-black text-2xl shadow-md mx-auto">
            <span className="material-symbols-outlined text-3xl">school</span>
          </div>
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] mb-2">
              {lang === 'vi' ? 'Cổng tiện ích học tập' : 'Student Companion'}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--app-text-primary)]">
              {lang === 'vi' ? `Chào bạn, ${authStatus.user?.name || 'Học viên'}!` : `Welcome, ${authStatus.user?.name || 'Student'}!`}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 leading-relaxed max-w-xs mx-auto">
              {lang === 'vi'
                ? 'Trang web đóng vai trò là một phần mở rộng cho Google Classroom. Học viên không truy cập giao diện quản lý LMS mà truy cập các hoạt động (Điểm danh, Sổ từ vựng Flashcards) trực tiếp từ Google Classroom.'
                : 'This site serves as an extension for Google Classroom. Students access learning activities (Attendance, Flashcards) directly from Google Classroom.'}
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <a
              href="https://classroom.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-full font-bold text-sm bg-[var(--app-primary)] text-white dark:text-black flex items-center justify-center space-x-2 shadow-md hover:opacity-95 transition-all no-underline"
            >
              <GoogleClassroomIcon className="w-5 h-5 shrink-0" />
              <span>{lang === 'vi' ? 'Quay lại Google Classroom' : 'Back to Google Classroom'}</span>
            </a>
            <MdOutlinedButton onClick={signOut} style={{ width: '100%', height: '42px' }}>
              <span className="material-symbols-outlined text-base" slot="icon">logout</span>
              <span>{lang === 'vi' ? 'Đăng xuất' : 'Sign out'}</span>
            </MdOutlinedButton>
          </div>
        </div>
      </div>
    );
  }

  // Render Classes Grid or Course Detail View
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Full Page Loaders */}
      {loadingCourses && (
        <FullPageLoader label={lang === 'vi' ? 'Đang tải danh sách lớp học...' : 'Loading classes...'} />
      )}
      {selectedCourse && loadingCourseData && (
        <FullPageLoader
          label={lang === 'vi' ? 'Đang tải dữ liệu lớp học...' : 'Loading class data...'}
          sublabel={selectedCourse.name || 'Vietnamese with Ryan'}
        />
      )}

      {!selectedCourse ? (
        /* Course Grid View */
        <div>
          {/* Unified Page Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
            <div className="space-y-1">
              <div className="flex items-center space-x-2.5">
                <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">school</span>
                <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
                  {t.coursesTitle}
                </h1>
              </div>
            </div>
          </div>

          {loadingCourses ? null : courses.length === 0 ? (
            <div className="py-16 px-6 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center max-w-md mx-auto space-y-3 md-elevation-1">
              <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] opacity-40 block mx-auto">school</span>
              <h3 className="md-typescale-title-medium font-bold text-[var(--app-title)]">{t.noCoursesFound}</h3>
              <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                {lang === 'vi'
                  ? 'Chưa tìm thấy khóa học nào trong tài khoản Google Classroom của bạn.'
                  : 'No courses found in your Google Classroom account.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {courses.map((course) => {
                const thisCourseColor = isDark ? '#ffc000' : '#ab2124';
                const cardTextClr = isDark ? '#000000' : '#ffffff';
                return (
                  <div
                    key={course.id}
                    onClick={() => selectCourse(course)}
                    className="group cursor-pointer rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] md-elevation-1 hover:md-elevation-3 hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between h-[320px]"
                  >
                    {/* Card Top Banner - Google Classroom Signature Header */}
                    <div
                      className="h-[128px] p-5 relative transition-colors flex flex-col justify-between"
                      style={{ backgroundColor: thisCourseColor, color: cardTextClr }}
                    >
                      <div className="pr-12">
                        <h3 className="md-typescale-title-medium font-bold line-clamp-2 group-hover:underline" style={{ color: cardTextClr }}>
                          {course.name}
                        </h3>
                        <p className="md-typescale-body-small truncate mt-1" style={{ color: cardTextClr, opacity: 0.85 }}>
                          {[course.section, courseLevels[course.id], course.descriptionHeading].filter(Boolean).join(' • ') || (lang === 'vi' ? 'Tiếng Việt' : 'Vietnamese')}
                        </p>
                      </div>

                      {/* Teacher Avatar overlapping banner */}
                      <div className="absolute right-4 -bottom-6">
                        {authStatus.user?.picture ? (
                          <img
                            src={authStatus.user.picture}
                            alt={authStatus.user.name}
                            className="w-12 h-12 rounded-full object-cover ring-4 ring-[var(--app-card-bg)] shadow-md"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const fallback = (e.target as HTMLElement).nextElementSibling;
                              if (fallback) fallback.classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        <div
                          className={`w-12 h-12 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] ring-4 ring-[var(--app-card-bg)] flex items-center justify-center font-bold text-base shadow-md ${
                            authStatus.user?.picture ? 'hidden' : ''
                          }`}
                        >
                          {(authStatus.user?.name ? authStatus.user.name.charAt(0) : (authStatus.user?.email ? authStatus.user.email.charAt(0) : 'T')).toUpperCase()}
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 pt-8 flex-1 flex flex-col justify-between overflow-hidden">
                      <div className="space-y-2 md-typescale-body-small text-[var(--app-text-secondary)]">
                        {course.room ? (() => {
                          const isMeet = course.room.toLowerCase().includes('meet.google.com');
                          return (
                            <div className="flex items-center space-x-2">
                              {isMeet ? (
                                <>
                                  <GoogleMeetIcon className="w-4 h-4 shrink-0" />
                                  <span className="truncate font-semibold text-[var(--app-text-primary)]">Google Meet</span>
                                </>
                              ) : (
                                <>
                                  <span className="material-symbols-outlined text-base">meeting_room</span>
                                  <span className="truncate">{course.room}</span>
                                </>
                              )}
                            </div>
                          );
                        })() : (
                          <div className="flex items-center space-x-2 opacity-60">
                            <span className="material-symbols-outlined text-base">class</span>
                            <span className="truncate">{lang === 'vi' ? 'Lớp học trực tuyến' : 'Online Classroom'}</span>
                          </div>
                        )}
                        {course.enrollmentCode && (
                          <div className="flex items-center space-x-2 font-mono text-xs">
                            <span className="material-symbols-outlined text-base">pin</span>
                            <span className="truncate">{t.courseCode}: <strong>{course.enrollmentCode}</strong></span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="h-14 px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-end">
                      {course.alternateLink && (
                        <div onClick={(e) => e.stopPropagation()}>
                          <MdOutlinedButton
                            href={course.alternateLink}
                            target="_blank"
                            title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                            style={{
                              '--md-outlined-button-container-height': '36px',
                            } as React.CSSProperties}
                          >
                            <GoogleClassroomIcon className="w-4 h-4 mr-1.5" slot="icon" />
                            <span>{t.openInClassroom}</span>
                          </MdOutlinedButton>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Course Detail View with Signature Header & MD3 Tabs */
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1">
            <MdTextButton onClick={handleBackToClasses}>
              <span className="material-symbols-outlined" slot="icon">arrow_back</span>
              {t.allClasses}
            </MdTextButton>
          </div>

          <div className="bg-[var(--app-card-bg)] rounded-3xl border border-[var(--app-border)] shadow-sm overflow-hidden">
            {/* Course Header Banner with Dynamic Theme Color */}
            {(() => {
              const isBannerLight = isLightColor(activeCourseColor);
              const bannerTextClr = isBannerLight ? '#000000' : '#ffffff';
              const bannerBorderClr = isBannerLight ? 'rgba(0, 0, 0, 0.45)' : 'rgba(255, 255, 255, 0.45)';
              const bannerHoverLayer = isBannerLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.2)';
              return (
                <div
                  className="p-6 sm:p-8 relative transition-colors"
                  style={{ backgroundColor: activeCourseColor, color: bannerTextClr }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: bannerTextClr }}>
                        {selectedCourse.name}
                      </h2>
                      <p className="text-sm mt-1 max-w-xl" style={{ color: bannerTextClr, opacity: 0.85 }}>
                        {[selectedCourse.section, courseLevels[selectedCourse.id], selectedCourse.descriptionHeading].filter(Boolean).join(' • ') || t.appSubtitle}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {meetUrl && (
                        <MdIconButton
                          href={meetUrl}
                          target="_blank"
                          title={t.joinMeet}
                        >
                          <GoogleMeetIcon className="w-5 h-5" />
                        </MdIconButton>
                      )}

                      {selectedCourse.alternateLink && (
                        <MdOutlinedButton
                          href={selectedCourse.alternateLink}
                          target="_blank"
                          title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                          style={{
                            '--md-outlined-button-label-text-color': bannerTextClr,
                            '--md-outlined-button-outline-color': bannerBorderClr,
                            '--md-outlined-button-hover-label-text-color': bannerTextClr,
                            '--md-outlined-button-hover-state-layer-color': bannerHoverLayer,
                          } as React.CSSProperties}
                        >
                          <GoogleClassroomIcon className="w-4 h-4 mr-1.5" slot="icon" />
                          <span style={{ color: bannerTextClr }}>{t.openInClassroom}</span>
                        </MdOutlinedButton>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Material Design 3 Tabs with Active Indicator */}
            <div className="border-b border-[var(--app-border)] px-4 overflow-x-auto">
              <MdTabs
                activeTabIndex={activeTabIndex}
                onChange={(e: any) => {
                  if (typeof e.target?.activeTabIndex === 'number') {
                    handleTabChange(e.target.activeTabIndex);
                  }
                }}
              >
                <MdPrimaryTab
                  onClick={() => handleTabChange(0)}
                  active={activeTabIndex === 0 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">chat</span>
                  {t.tabStream}
                </MdPrimaryTab>
                <MdPrimaryTab
                  onClick={() => handleTabChange(1)}
                  active={activeTabIndex === 1 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">assignment</span>
                  {t.tabClasswork}
                </MdPrimaryTab>
                <MdPrimaryTab
                  onClick={() => handleTabChange(2)}
                  active={activeTabIndex === 2 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">group</span>
                  {t.tabPeople}
                </MdPrimaryTab>
                {!isStudent && (
                  <MdPrimaryTab
                    onClick={() => handleTabChange(3)}
                    active={activeTabIndex === 3 ? true : undefined}
                  >
                    <span className="material-symbols-outlined" slot="icon">grade</span>
                    {t.tabGrades}
                  </MdPrimaryTab>
                )}
                <MdPrimaryTab
                  onClick={() => handleTabChange(4)}
                  active={activeTabIndex === 4 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">calendar_today</span>
                  {t.tabCalendar}
                </MdPrimaryTab>
                <MdPrimaryTab
                  onClick={() => handleTabChange(5)}
                  active={activeTabIndex === 5 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">folder_shared</span>
                  {t.tabDrive}
                </MdPrimaryTab>
                {!isStudent && (
                  <MdPrimaryTab
                    onClick={() => handleTabChange(6)}
                    active={activeTabIndex === 6 ? true : undefined}
                  >
                    <span className="material-symbols-outlined" slot="icon">settings</span>
                    {t.tabSettings}
                  </MdPrimaryTab>
                )}
              </MdTabs>
            </div>

            {/* Tab Contents */}
            <div className="p-6">
              {/* TAB 0: STREAM */}
              {activeTabIndex === 0 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Left Card: Class Info & Quick Actions */}
                    <div className="md:col-span-1 space-y-4">
                      {/* Class Code Box */}
                      <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs">
                        <div className="flex items-center space-x-1.5 mb-2">
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">pin</span>
                          <span className="md-typescale-title-small font-bold text-[var(--app-text-primary)]">
                            {lang === 'vi' ? 'Mã lớp' : 'Class code'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xl font-bold font-sans tracking-wide text-[var(--app-text-primary)] select-all">
                            {selectedCourse.enrollmentCode || '—'}
                          </span>
                          {selectedCourse.enrollmentCode && (
                            <MdIconButton
                              onClick={() => setShowDisplayCodeModal(true)}
                              title={lang === 'vi' ? 'Hiển thị mã lớp' : 'Display class code'}
                            >
                              <span className="material-symbols-outlined text-xl">crop_free</span>
                            </MdIconButton>
                          )}
                        </div>
                      </div>

                      {/* Google Meet Card if Room contains meet link */}
                      {meetUrl && (
                        <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs flex items-center justify-between gap-3">
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container)] flex items-center justify-center shrink-0 border border-[var(--app-border)]">
                              <GoogleMeetIcon className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="md-typescale-title-small font-bold text-[var(--app-title)] truncate">Google Meet</p>
                              <p className="text-[11px] text-[var(--app-text-secondary)] truncate">
                                {selectedCourse.room && !selectedCourse.room.toLowerCase().includes('meet.google.com') ? selectedCourse.room : 'Online'}
                              </p>
                            </div>
                          </div>
                          <MdTextButton
                            href={meetUrl}
                            target="_blank"
                            className="shrink-0 font-semibold text-sm"
                          >
                            {lang === 'vi' ? 'Tham gia' : 'Join'}
                          </MdTextButton>
                        </div>
                      )}

                      {/* Upcoming Deadlines Widget */}
                      <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
                        <div className="flex items-center space-x-1.5">
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">event_upcoming</span>
                          <h4 className="md-typescale-title-small font-bold text-[var(--app-text-primary)]">
                            {lang === 'vi' ? 'Sắp đến hạn' : 'Upcoming'}
                          </h4>
                        </div>
                        {coursework.filter((w) => w.dueDate).slice(0, 3).length === 0 ? (
                          <p className="text-xs text-[var(--app-text-secondary)]">{t.noUpcomingDueDates}</p>
                        ) : (
                          <div className="space-y-2">
                            {coursework
                              .filter((w) => w.dueDate)
                              .slice(0, 3)
                              .map((w) => (
                                <div
                                  key={w.id}
                                  onClick={() => {
                                    handleGradeWork(w);
                                  }}
                                  className="text-xs p-2.5 rounded-xl bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] cursor-pointer transition-colors"
                                >
                                  <p className="font-semibold text-[var(--app-text-primary)] truncate">{w.title}</p>
                                  <p className="text-[10px] text-[var(--app-text-secondary)] mt-0.5">
                                    {t.due}: {w.dueDate?.day}/{w.dueDate?.month}/{w.dueDate?.year}
                                  </p>
                                </div>
                              ))}
                          </div>
                        )}
                        <MdTextButton onClick={() => setActiveTabIndex(4)} style={{ width: '100%' }}>
                          {lang === 'vi' ? 'Xem tất cả' : 'View all'}
                        </MdTextButton>
                      </div>
                    </div>

                    {/* Right Column: Announcement Composer & Feed */}
                    <div className="md:col-span-3 space-y-4">
                      {/* Announcement Composer (Only for Teachers) */}
                      {!isStudent && (
                        <div className="p-4 sm:p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
                          <div className="flex items-start space-x-3">
                            {authStatus.user?.picture ? (
                              <img
                                src={authStatus.user.picture}
                                alt={authStatus.user.name}
                                className="w-10 h-10 rounded-full object-cover ring-1 ring-[var(--app-border)]"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-sm">
                                {(authStatus.user?.name ? authStatus.user.name.charAt(0) : (authStatus.user?.email ? authStatus.user.email.charAt(0) : 'T')).toUpperCase()}
                              </div>
                            )}
                            <div className="flex-1 space-y-2">
                              <MdFilledTextField
                                ref={announcementRef}
                                type="textarea"
                                rows={3}
                                label={t.postAnnouncement}
                                value={announcementText}
                                onInput={(e: any) => setAnnouncementText(e.target.value)}
                                placeholder={t.announcementPlaceholder}
                                style={{ width: '100%' }}
                              />
                              {streamPostError && (
                                <p className="text-xs text-red-500 font-medium">{streamPostError}</p>
                              )}
                              <div className="flex items-center justify-between pt-1">
                                <span className="text-xs text-[var(--app-text-secondary)]">
                                  {t.announcementsTitle}
                                </span>
                                <MdFilledButton
                                  onClick={handlePostAnnouncement}
                                  disabled={isPostingAnnouncement || (!announcementText.trim() && !announcementRef.current?.value)}
                                >
                                  <span className="material-symbols-outlined" slot="icon">send</span>
                                  {isPostingAnnouncement ? t.saving : t.postBtn}
                                </MdFilledButton>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Stream Activity & Announcements Feed */}
                      {loadingAnnouncements || loadingCoursework ? (
                        <FullPageLoader label={lang === 'vi' ? 'Đang tải thông báo lớp học...' : 'Loading announcements...'} />
                      ) : streamFeedItems.length === 0 ? (
                        <div className="py-12 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                          <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">campaign</span>
                          {t.noAnnouncements}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {streamFeedItems.map((feedItem) => {
                            if (feedItem.type === 'announcement') {
                              const ann = feedItem.data;
                              return (
                                <div
                                  key={`ann-${ann.id}`}
                                  className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      {authStatus.user?.picture ? (
                                        <img
                                          src={authStatus.user.picture}
                                          alt="Teacher"
                                          className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--app-border)]"
                                          referrerPolicy="no-referrer"
                                        />
                                      ) : (
                                        <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center font-bold text-xs">
                                          T
                                        </div>
                                      )}
                                      <div>
                                        <div className="flex items-center space-x-2">
                                          <h4 className="font-bold text-sm text-[var(--app-title)]">{authStatus.user?.name || 'Teacher'}</h4>
                                          {ann.state === 'DRAFT' && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)] border border-[var(--app-border)]">
                                              {lang === 'vi' ? 'Bản nháp' : 'Draft'}
                                            </span>
                                          )}
                                          {ann.state === 'SCHEDULED' && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--app-primary)]/10 text-[var(--app-primary)] border border-[var(--app-primary)]/20">
                                              <span className="material-symbols-outlined text-[12px] mr-1">schedule</span>
                                              {lang === 'vi' ? 'Đã lên lịch' : 'Scheduled'}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                                          {ann.state === 'SCHEDULED' && ann.scheduledTime
                                            ? (lang === 'vi' ? `Lên lịch: ${formatDateTime(ann.scheduledTime)}` : `Scheduled: ${formatDateTime(ann.scheduledTime)}`)
                                            : ann.creationTime ? formatDateTime(ann.creationTime) : ''}
                                        </p>
                                      </div>
                                    </div>
                                    {ann.alternateLink && (
                                      <MdIconButton
                                        href={ann.alternateLink}
                                        target="_blank"
                                        title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                                      >
                                        <GoogleClassroomIcon className="w-4 h-4" />
                                      </MdIconButton>
                                    )}
                                  </div>
                                  <p className="text-sm text-[var(--app-text-primary)] whitespace-pre-wrap leading-relaxed">
                                    {ann.text}
                                  </p>
                                </div>
                              );
                            }

                            // Coursework Item on Stream
                            const cw = feedItem.data;
                            const isAttendance = extensionActivities[cw.id]?.module_type === 'ATTENDANCE' ||
                              cw.title?.toLowerCase().includes('điểm danh') ||
                              cw.title?.toLowerCase().includes('attendance');

                            if (isAttendance) {
                              return (
                                <div
                                  key={`cw-${cw.id}`}
                                  onClick={() => setShowAttendanceWorkspace(true)}
                                  className="p-5 rounded-2xl border-2 border-[var(--app-primary)]/40 bg-[var(--app-card-bg)] shadow-xs space-y-3 cursor-pointer hover:border-[var(--app-primary)] transition-all group"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/60 text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                                        <span className="material-symbols-outlined text-2xl">fact_check</span>
                                      </div>
                                      <div>
                                        <div className="flex items-center space-x-2">
                                          <h4 className="font-bold text-sm text-[var(--app-title)]">
                                            {authStatus.user?.name || (lang === 'vi' ? 'Giáo viên' : 'Teacher')} {lang === 'vi' ? 'đã tạo hoạt động mới: ' : 'posted a new activity: '}
                                            <span className="text-[var(--app-primary)]">{cw.title || (lang === 'vi' ? 'Điểm danh' : 'Attendance')}</span>
                                          </h4>
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                                            Module
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                                          {cw.creationTime ? formatDateTime(cw.creationTime) : ''}
                                        </p>
                                      </div>
                                    </div>

                                    {cw.alternateLink && (
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <MdIconButton
                                          href={cw.alternateLink}
                                          target="_blank"
                                          title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                                        >
                                          <GoogleClassroomIcon className="w-4 h-4" />
                                        </MdIconButton>
                                      </div>
                                    )}
                                  </div>

                                  <p className="text-xs text-[var(--app-text-secondary)] leading-relaxed">
                                    {cw.description || (lang === 'vi'
                                      ? 'Theo dõi chuyên cần theo % số buổi học (thang 100), lịch học Google Calendar và quản lý học phí.'
                                      : 'Track % attendance on 100-pt scale, sync Google Calendar and manage tuition.')}
                                  </p>

                                  <div className="pt-1 flex items-center justify-between">
                                    <MdFilledButton
                                      onClick={(e: any) => {
                                        e.stopPropagation();
                                        handleOpenAttendanceWorkspace();
                                      }}
                                      style={
                                        isDark
                                          ? { backgroundColor: '#ffc000', color: '#000000' }
                                          : { backgroundColor: '#ab2124', color: '#ffffff' }
                                      }
                                    >
                                      <span className="material-symbols-outlined text-sm" slot="icon">fact_check</span>
                                      {lang === 'vi' ? 'Mở bảng Điểm danh & Buổi học' : 'Open Attendance Workspace'}
                                    </MdFilledButton>

                                    <span className="text-xs font-semibold text-[var(--app-primary)] flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                                      <span>{lang === 'vi' ? 'Quản lý điểm danh' : 'Manage attendance'}</span>
                                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                                    </span>
                                  </div>
                                </div>
                              );
                            }

                            // Flashcards Material on Stream
                            const isFlashcardFeed = extensionActivities[cw.id]?.module_type === 'FLASHCARD' ||
                              cw.title?.toLowerCase().includes('flashcard');

                            if (isFlashcardFeed) {
                              return (
                                <div
                                  key={`cw-${cw.id}`}
                                  onClick={() => {
                                    handleOpenFlashcardWorkspace(cw.id, cw.title || 'Flashcards');
                                  }}
                                  className="p-5 rounded-2xl border-2 border-amber-500/40 bg-[var(--app-card-bg)] shadow-xs space-y-3 cursor-pointer hover:border-[var(--app-title)] transition-all group"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-[var(--app-title)] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                                        <span className="material-symbols-outlined text-2xl">style</span>
                                      </div>
                                      <div>
                                        <div className="flex items-center space-x-2">
                                          <h4 className="font-bold text-sm text-[var(--app-title)]">
                                            {authStatus.user?.name || (lang === 'vi' ? 'Giáo viên' : 'Teacher')} {lang === 'vi' ? 'đã tạo hoạt động mới: ' : 'posted a new activity: '}
                                            <span className="text-[var(--app-title)]">{cw.title || 'Flashcards'}</span>
                                          </h4>
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-[var(--app-title)] border border-amber-500/20">
                                            Module
                                          </span>
                                        </div>
                                        <p className="text-[11px] font-semibold text-[var(--app-text-primary)]">
                                          {cw.creationTime ? formatDateTime(cw.creationTime) : ''}
                                        </p>
                                      </div>
                                    </div>

                                    {cw.alternateLink && (
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <MdIconButton
                                          href={cw.alternateLink}
                                          target="_blank"
                                          title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                                        >
                                          <GoogleClassroomIcon className="w-4 h-4" />
                                        </MdIconButton>
                                      </div>
                                    )}
                                  </div>

                                  <p className="text-xs font-semibold text-[var(--app-text-primary)] leading-relaxed">
                                    {cw.description || (lang === 'vi'
                                      ? 'Luyện tập Flashcards từ vựng kèm phát âm 3 miền và chu kỳ Spaced Repetition.'
                                      : 'Vocabulary flashcard material with 3 regional audios and Spaced Repetition.')}
                                  </p>

                                  <div className="pt-1 flex items-center justify-between">
                                    <MdFilledButton
                                      onClick={(e: any) => {
                                        e.stopPropagation();
                                        handleOpenFlashcardWorkspace(cw.id, cw.title || 'Flashcards');
                                      }}
                                    >
                                      <span className="material-symbols-outlined text-sm" slot="icon">style</span>
                                      {lang === 'vi' ? 'Mở Sổ tay Flashcards' : 'Open Flashcards Deck'}
                                    </MdFilledButton>

                                    <span className="text-xs font-semibold text-[var(--app-title)] flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                                      <span>{lang === 'vi' ? 'Xem từ vựng' : 'View vocabulary'}</span>
                                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                                    </span>
                                  </div>
                                </div>
                              );
                            }

                            // Quiz Activity on Stream
                            const isQuizFeed =
                              extensionActivities[cw.id]?.module_type === 'QUIZ' ||
                              cw.title?.toLowerCase().includes('quiz') ||
                              cw.title?.toLowerCase().includes('bài kiểm tra');

                            if (isQuizFeed) {
                              const ext = extensionActivities[cw.id];
                              const quizUrl = `/quiz?classId=${selectedCourse?.id}&activityId=${ext?.config?.activity_id || ext?.id || ''}&courseWorkId=${cw.id}`;

                              return (
                                <div
                                  key={`cw-${cw.id}`}
                                  onClick={() => {
                                    window.open(quizUrl, '_blank');
                                  }}
                                  className="p-5 rounded-2xl border-2 border-[var(--app-primary)]/40 bg-[var(--app-card-bg)] shadow-xs space-y-3 cursor-pointer hover:border-[var(--app-primary)] transition-all group"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                                        <span className="material-symbols-outlined text-2xl">quiz</span>
                                      </div>
                                      <div>
                                        <div className="flex items-center space-x-2">
                                          <h4 className="font-bold text-sm text-[var(--app-title)]">
                                            {authStatus.user?.name || (lang === 'vi' ? 'Giáo viên' : 'Teacher')} {lang === 'vi' ? 'đã tạo bài kiểm tra: ' : 'posted a new quiz: '}
                                            <span className="text-[var(--app-primary)]">{cw.title}</span>
                                          </h4>
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                                            Module
                                          </span>
                                        </div>
                                        <p className="text-[11px] font-semibold text-[var(--app-text-primary)]">
                                          {cw.creationTime ? formatDateTime(cw.creationTime) : ''}
                                        </p>
                                      </div>
                                    </div>

                                    {cw.alternateLink && (
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <MdIconButton
                                          href={cw.alternateLink}
                                          target="_blank"
                                          title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                                        >
                                          <GoogleClassroomIcon className="w-4 h-4" />
                                        </MdIconButton>
                                      </div>
                                    )}
                                  </div>

                                  <p className="text-xs font-semibold text-[var(--app-text-primary)] leading-relaxed">
                                    {cw.description || (lang === 'vi'
                                      ? 'Bài kiểm tra kiến thức đa dạng dạng câu hỏi tích hợp lý thuyết thích ứng EduCAT IRT.'
                                      : 'Interactive quiz activity integrated with EduCAT Computerized Adaptive Testing.')}
                                  </p>

                                  <div className="pt-1 flex items-center justify-between">
                                    <MdFilledButton
                                      onClick={(e: any) => {
                                        e.stopPropagation();
                                        window.open(quizUrl, '_blank');
                                      }}
                                    >
                                      <span className="material-symbols-outlined text-sm" slot="icon">quiz</span>
                                      {lang === 'vi' ? 'Mở Bài kiểm tra Quiz' : 'Open Quiz'}
                                    </MdFilledButton>

                                    <span className="text-xs font-semibold text-[var(--app-primary)] flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                                      <span>{lang === 'vi' ? 'Làm bài kiểm tra' : 'Take quiz'}</span>
                                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                                    </span>
                                  </div>
                                </div>
                              );
                            }

                            // Regular Coursework
                            return (
                              <div
                                key={`cw-${cw.id}`}
                                onClick={() => {
                                  handleGradeWork(cw);
                                }}
                                className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3 cursor-pointer hover:border-[var(--app-primary)]/50 transition-all"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-xs">
                                      <span className="material-symbols-outlined text-xl">assignment</span>
                                    </div>
                                    <div>
                                      <div className="flex items-center space-x-2">
                                        <h4 className="font-bold text-sm text-[var(--app-text-primary)]">
                                          {authStatus.user?.name || (lang === 'vi' ? 'Giáo viên' : 'Teacher')} {lang === 'vi' ? 'đã đăng bài tập mới: ' : 'posted a new assignment: '}
                                          <span>{cw.title}</span>
                                        </h4>
                                      </div>
                                      <p className="text-[11px] text-[var(--app-text-secondary)]">
                                        {cw.creationTime ? formatDateTime(cw.creationTime) : ''}
                                      </p>
                                    </div>
                                  </div>
                                  {cw.alternateLink && (
                                    <div onClick={(e) => e.stopPropagation()}>
                                      <MdIconButton
                                        href={cw.alternateLink}
                                        target="_blank"
                                        title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                                      >
                                        <GoogleClassroomIcon className="w-4 h-4" />
                                      </MdIconButton>
                                    </div>
                                  )}
                                </div>

                                {cw.description && (
                                  <p className="text-xs text-[var(--app-text-secondary)] line-clamp-2">
                                    {cw.description}
                                  </p>
                                )}

                                {cw.dueDate && (
                                  <div className="pt-1 flex items-center justify-between text-xs text-[var(--app-text-secondary)]">
                                    <span>
                                      {t.due}: {cw.dueDate.day}/{cw.dueDate.month}/{cw.dueDate.year}
                                    </span>
                                    <span className="font-semibold text-[var(--app-primary)]">
                                      {lang === 'vi' ? 'Xem chi tiết' : 'View details'} →
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 1: CLASSWORK & TOPICS */}
              {activeTabIndex === 1 && (
                <div className="space-y-6">
                  {/* Re-auth Permission Banner */}
                  {needReauth && (
                    <div className="p-4 bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[var(--app-text-primary)] text-xs sm:text-sm">
                      <div className="flex items-start space-x-2">
                        <span className="material-symbols-outlined text-xl flex-shrink-0 text-[var(--app-primary)]">warning</span>
                        <div className="md-typescale-body-small text-[var(--app-text-primary)]">
                          <strong className="text-[var(--app-primary)]">{t.reauthNoticeTitle}:</strong> {t.reauthNoticeDesc}
                        </div>
                      </div>
                      <MdFilledButton href="/api/auth/google">
                        {t.reauthButton}
                      </MdFilledButton>
                    </div>
                  )}

                  {/* Action Bar (MD3 Specification) */}
                  <div className="space-y-4 pb-2">
                    {/* Action Buttons (Teacher & Student) */}
                    <div className="flex flex-wrap items-center gap-3">
                      {!isStudent && (
                        <MdFilledButton
                          onClick={() => setShowCreateActivityDialog(true)}
                          style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                        >
                          <span className="material-symbols-outlined" slot="icon">add</span>
                          {t.createActivityBtn}
                        </MdFilledButton>
                      )}
                    </div>

                    {/* Topic & Status Filter & Collapse All Row */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
                      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        {/* Topic Filter Dropdown (MD3 Compliant - NO raw <select>) */}
                        <div className="relative inline-block w-full sm:w-auto">
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1">
                            {t.topicFilterLabel || (lang === 'vi' ? 'Lọc theo chủ đề' : 'Topic filter')}
                          </label>
                          <div className="relative">
                            <MdOutlinedButton
                              onClick={(e: any) => {
                                e.stopPropagation();
                                setShowTopicFilterMenu(!showTopicFilterMenu);
                                setShowStatusFilterMenu(false);
                              }}
                              className="w-full sm:w-auto min-w-[240px] text-left"
                            >
                              <span className="material-symbols-outlined" slot="icon">filter_list</span>
                              <span className="truncate">
                                {selectedTopicFilter === 'ALL'
                                  ? `${t.allTopics} (${totalActivitiesCount})`
                                  : selectedTopicFilter === 'NO_TOPIC'
                                  ? `${t.noTopic} (${unassignedActivities.length})`
                                  : `${topics.find((tp) => tp.id === selectedTopicFilter)?.name || ''} (${filteredActivities.filter((a) => a.topicId === selectedTopicFilter).length})`}
                              </span>
                              <span className="material-symbols-outlined ml-auto" slot="trailing-icon">arrow_drop_down</span>
                            </MdOutlinedButton>

                            {showTopicFilterMenu && (
                              <div
                                className="absolute left-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] md-elevation-3 py-1.5 z-50 shadow-xl"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MdMenuItem
                                  onClick={() => {
                                    setSelectedTopicFilter('ALL');
                                    setShowTopicFilterMenu(false);
                                  }}
                                >
                                  <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                    {selectedTopicFilter === 'ALL' ? 'check' : 'apps'}
                                  </span>
                                  <div slot="headline" className={`md-typescale-label-large ${selectedTopicFilter === 'ALL' ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                    {t.allTopics} ({totalActivitiesCount})
                                  </div>
                                </MdMenuItem>

                                {topics.map((tp) => {
                                  const count = filteredActivities.filter((a) => a.topicId === tp.id).length;
                                  const isSelected = selectedTopicFilter === tp.id;
                                  return (
                                    <MdMenuItem
                                      key={tp.id}
                                      onClick={() => {
                                        setSelectedTopicFilter(tp.id); updateUrl({ topic: tp.id === 'ALL' ? null : tp.id });
                                        setShowTopicFilterMenu(false);
                                      }}
                                    >
                                      <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                        {isSelected ? 'check' : 'topic'}
                                      </span>
                                      <div slot="headline" className={`md-typescale-label-large ${isSelected ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                        {tp.name} ({count})
                                      </div>
                                    </MdMenuItem>
                                  );
                                })}

                                {unassignedActivities.length > 0 && (
                                  <>
                                    <MdDivider />
                                    <MdMenuItem
                                      onClick={() => {
                                        setSelectedTopicFilter('NO_TOPIC');
                                        setShowTopicFilterMenu(false);
                                      }}
                                    >
                                      <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                        {selectedTopicFilter === 'NO_TOPIC' ? 'check' : 'folder_off'}
                                      </span>
                                      <div slot="headline" className={`md-typescale-label-large ${selectedTopicFilter === 'NO_TOPIC' ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                        {t.noTopic} ({unassignedActivities.length})
                                      </div>
                                    </MdMenuItem>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Status Filter Dropdown */}
                        <div className="relative inline-block w-full sm:w-auto">
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1">
                            {t.statusFilterLabel || (lang === 'vi' ? 'Lọc theo trạng thái' : 'Status filter')}
                          </label>
                          <div className="relative">
                            <MdOutlinedButton
                              onClick={(e: any) => {
                                e.stopPropagation();
                                setShowStatusFilterMenu(!showStatusFilterMenu);
                                setShowTopicFilterMenu(false);
                              }}
                              className="w-full sm:w-auto min-w-[200px] text-left"
                            >
                              <span className="material-symbols-outlined" slot="icon">
                                {selectedStatusFilter === 'ALL'
                                  ? 'tune'
                                  : selectedStatusFilter === 'PUBLISHED'
                                  ? 'check_circle'
                                  : selectedStatusFilter === 'DRAFT'
                                  ? 'edit_document'
                                  : 'schedule'}
                              </span>
                              <span className="truncate">
                                {selectedStatusFilter === 'ALL'
                                  ? `${t.allStatuses} (${totalActivitiesCount})`
                                  : selectedStatusFilter === 'PUBLISHED'
                                  ? `${t.statusPublished} (${publishedCount})`
                                  : selectedStatusFilter === 'DRAFT'
                                  ? `${t.statusDraft} (${draftCount})`
                                  : `${t.statusScheduled} (${scheduledCount})`}
                              </span>
                              <span className="material-symbols-outlined ml-auto" slot="trailing-icon">arrow_drop_down</span>
                            </MdOutlinedButton>

                            {showStatusFilterMenu && (
                              <div
                                className="absolute left-0 top-full mt-1.5 w-64 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] md-elevation-3 py-1.5 z-50 shadow-xl"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MdMenuItem
                                  onClick={() => {
                                    setSelectedStatusFilter('ALL');
                                    setShowStatusFilterMenu(false);
                                  }}
                                >
                                  <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                    {selectedStatusFilter === 'ALL' ? 'check' : 'apps'}
                                  </span>
                                  <div slot="headline" className={`md-typescale-label-large ${selectedStatusFilter === 'ALL' ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                    {t.allStatuses} ({totalActivitiesCount})
                                  </div>
                                </MdMenuItem>
                                <MdMenuItem
                                  onClick={() => {
                                    setSelectedStatusFilter('PUBLISHED');
                                    setShowStatusFilterMenu(false);
                                  }}
                                >
                                  <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                    {selectedStatusFilter === 'PUBLISHED' ? 'check' : 'check_circle'}
                                  </span>
                                  <div slot="headline" className={`md-typescale-label-large ${selectedStatusFilter === 'PUBLISHED' ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                    {t.statusPublished} ({publishedCount})
                                  </div>
                                </MdMenuItem>
                                <MdMenuItem
                                  onClick={() => {
                                    setSelectedStatusFilter('DRAFT');
                                    setShowStatusFilterMenu(false);
                                  }}
                                >
                                  <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                    {selectedStatusFilter === 'DRAFT' ? 'check' : 'edit_document'}
                                  </span>
                                  <div slot="headline" className={`md-typescale-label-large ${selectedStatusFilter === 'DRAFT' ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                    {t.statusDraft} ({draftCount})
                                  </div>
                                </MdMenuItem>
                                <MdMenuItem
                                  onClick={() => {
                                    setSelectedStatusFilter('SCHEDULED');
                                    setShowStatusFilterMenu(false);
                                  }}
                                >
                                  <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">
                                    {selectedStatusFilter === 'SCHEDULED' ? 'check' : 'schedule'}
                                  </span>
                                  <div slot="headline" className={`md-typescale-label-large ${selectedStatusFilter === 'SCHEDULED' ? 'font-bold text-[var(--app-primary)]' : 'text-[var(--app-text-primary)]'}`}>
                                    {t.statusScheduled} ({scheduledCount})
                                  </div>
                                </MdMenuItem>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Collapse All & Refresh */}
                      <div className="flex items-center space-x-2 self-end sm:self-center">
                        <MdTextButton onClick={toggleCollapseAll}>
                          <span className="material-symbols-outlined" slot="icon">
                            {isAllTopicsCollapsed ? 'unfold_more' : 'unfold_less'}
                          </span>
                          {isAllTopicsCollapsed ? (t.expandAllTopics || 'Expand all') : (t.collapseAllTopics || 'Collapse all')}
                        </MdTextButton>

                        <MdIconButton
                          onClick={() => {
                            loadTopics(selectedCourse.id);
                            loadCoursework(selectedCourse.id);
                            loadMaterials(selectedCourse.id);
                          }}
                          disabled={loadingCoursework || loadingMaterials}
                          title={lang === 'vi' ? 'Làm mới' : 'Refresh'}
                        >
                          <span className="material-symbols-outlined text-[var(--app-icon)]">refresh</span>
                        </MdIconButton>
                      </div>
                    </div>
                  </div>

                  {/* Activities Grouped by Topic */}
                  {loadingCoursework || loadingMaterials || loadingTopics ? (
                    <MdContainedLoading label={t.loadingData} sublabel={selectedCourse.name} />
                  ) : (
                    <div className="space-y-8 pt-2">
                      {/* 1. Unassigned Activities Section */}
                      {hasUnassignedItems && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between pb-3 pt-4 border-b border-[var(--app-border)]">
                            <h2 className="md-typescale-headline-small font-bold text-[var(--app-title)] truncate">
                              {topics.length > 0 ? (lang === 'vi' ? 'Chưa phân loại' : 'No topic') : t.tabClasswork}
                            </h2>
                          </div>
                          <MdList className="divide-y divide-[var(--app-border)]">
                            {unassignedActivities.map((act, idx) =>
                              renderActivityCard(
                                act.item,
                                act.type,
                                idx,
                                unassignedActivities.length,
                                () => moveActivity('UNASSIGNED', unassignedActivities, idx, idx - 1),
                                () => moveActivity('UNASSIGNED', unassignedActivities, idx, idx + 1)
                              )
                            )}
                            <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  setShowCreateQuizModal(true);
                }}
              >
                <div slot="start" className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">quiz</span>
                </div>
                <div slot="headline" className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                  <span>{lang === 'vi' ? 'Bài kiểm tra (Quiz)' : 'Quiz Activity'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                    Module
                  </span>
                </div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? 'Tạo bài kiểm tra nhiều phần (Parts) từ Ngân hàng câu hỏi (15 loại), chấm AI Gemini và chuẩn hóa EduCAT IRT.'
                    : 'Create multi-part quizzes from Question Bank, AI Gemini grading, and EduCAT IRT parameters.'}
                </div>
                <span slot="end" className="material-symbols-outlined text-[var(--app-primary)]">
                  arrow_forward
                </span>
              </MdListItem>
            </MdList>
                        </div>
                      )}

                      {/* 2. Topics List (MD3 Specification) */}
                      {displayedTopics.map((tp) => {
                        const rawActs = filteredActivities.filter((act) => act.topicId === tp.id);
                        const topicActs = getOrderedActivities(rawActs, tp.id);
                        const count = topicActs.length;
                        const isCollapsed = Boolean(collapsedTopics[tp.id]);

                        return (
                          <div key={tp.id} className="space-y-2">
                            {/* Topic Header Bar */}
                            <div className="flex items-center justify-between pb-3 pt-6 border-b border-[var(--app-border)]">
                              <h2
                                className="md-typescale-headline-small font-bold text-[var(--app-title)] truncate flex-1 cursor-pointer select-none"
                                onClick={() => toggleTopicCollapse(tp.id)}
                                title={tp.name}
                              >
                                {tp.name}
                              </h2>

                              <div className="flex items-center space-x-1 shrink-0 ml-3">
                                <MdIconButton
                                  onClick={() => toggleTopicCollapse(tp.id)}
                                  title={isCollapsed ? (lang === 'vi' ? 'Mở rộng' : 'Expand') : (lang === 'vi' ? 'Thu gọn' : 'Collapse')}
                                >
                                  <span className="material-symbols-outlined text-[var(--app-icon)]">
                                    {isCollapsed ? 'expand_more' : 'expand_less'}
                                  </span>
                                </MdIconButton>

                                {!isStudent && (
                                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                                    <MdIconButton
                                      onClick={(e: any) => {
                                        e.stopPropagation();
                                        setOpenMenuKey(openMenuKey === `topic_${tp.id}` ? null : `topic_${tp.id}`);
                                      }}
                                      title={lang === 'vi' ? 'Tuỳ chọn' : 'Options'}
                                    >
                                      <span className="material-symbols-outlined text-[var(--app-icon)]">more_vert</span>
                                    </MdIconButton>

                                    {/* Topic 3-dots Menu */}
                                    {openMenuKey === `topic_${tp.id}` && (
                                      <div
                                        className="absolute right-0 top-full mt-1 w-56 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] md-elevation-3 py-1.5 z-50 overflow-hidden shadow-xl"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <MdMenuItem
                                          onClick={() => {
                                            setOpenMenuKey(null);
                                            openEditModal('topic', tp);
                                          }}
                                        >
                                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">edit</span>
                                          <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                                            {lang === 'vi' ? 'Đổi tên' : 'Rename'}
                                          </div>
                                        </MdMenuItem>
                                        <MdMenuItem
                                          onClick={() => {
                                            setOpenMenuKey(null);
                                            handleDelete('topic', tp.id, tp.name);
                                          }}
                                        >
                                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">delete</span>
                                          <div slot="headline" className="md-typescale-label-large text-[var(--app-primary)]">
                                            {t.delete}
                                          </div>
                                        </MdMenuItem>
                                        <MdMenuItem
                                          onClick={() => {
                                            setOpenMenuKey(null);
                                            copyLinkToClipboard(`${window.location.origin}/classes?courseId=${selectedCourse.id}&topicId=${tp.id}`);
                                          }}
                                        >
                                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">link</span>
                                          <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">
                                            {lang === 'vi' ? 'Sao chép đường liên kết' : 'Copy link'}
                                          </div>
                                        </MdMenuItem>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Topic Activities */}
                            {!isCollapsed && (
                              count === 0 ? (
                                <div className="py-6 text-center md-typescale-body-small text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)] my-2">
                                  {t.noGradableWorkNotice}
                                </div>
                              ) : (
                                <MdList className="divide-y divide-[var(--app-border)]">
                                  {topicActs.map((act, idx) =>
                                    renderActivityCard(
                                      act.item,
                                      act.type,
                                      idx,
                                      topicActs.length,
                                      () => moveActivity(tp.id, topicActs, idx, idx - 1),
                                      () => moveActivity(tp.id, topicActs, idx, idx + 1)
                                    )
                                  )}
                                  <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  setShowCreateQuizModal(true);
                }}
              >
                <div slot="start" className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">quiz</span>
                </div>
                <div slot="headline" className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                  <span>{lang === 'vi' ? 'Bài kiểm tra (Quiz)' : 'Quiz Activity'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                    Module
                  </span>
                </div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? 'Tạo bài kiểm tra nhiều phần (Parts) từ Ngân hàng câu hỏi (15 loại), chấm AI Gemini và chuẩn hóa EduCAT IRT.'
                    : 'Create multi-part quizzes from Question Bank, AI Gemini grading, and EduCAT IRT parameters.'}
                </div>
                <span slot="end" className="material-symbols-outlined text-[var(--app-primary)]">
                  arrow_forward
                </span>
              </MdListItem>
            </MdList>
                              )
                            )}
                          </div>
                        );
                      })}

                      {totalActivitiesCount === 0 && (
                        <div className="py-16 text-center text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-3xl border border-[var(--app-border)]">
                          <span className="material-symbols-outlined text-4xl mb-2">assignment_late</span>
                          <p className="font-semibold text-base">{t.noGradableWorkNotice}</p>
                          <div className="mt-4">
                            <MdFilledButton
                              onClick={() => openCreateModal('ASSIGNMENT')}
                            >
                              <span className="material-symbols-outlined" slot="icon">add</span>
                              {t.createNow}
                            </MdFilledButton>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PEOPLE (TEACHERS & STUDENTS) */}
              {activeTabIndex === 2 && (
                <div className="space-y-8 max-w-4xl mx-auto">
                  {/* Section 1: Teachers */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b-2" style={{ borderColor: activeCourseColor }}>
                      <h3 className="text-xl sm:text-2xl font-bold" style={{ color: activeCourseColor }}>
                        {t.teachersTitle}
                      </h3>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]">
                          {teachers.length}
                        </span>
                        {!isStudent && (
                          <MdIconButton
                            onClick={() => {
                              setInviteModalRole('TEACHER');
                              setInviteEmail('');
                            }}
                            title={t.inviteTeachers}
                          >
                            <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>person_add</span>
                          </MdIconButton>
                        )}
                      </div>
                    </div>
                    {loadingTeachers ? (
                      <MdContainedLoading label={t.loadingData} sublabel={t.teachersTitle} />
                    ) : teachers.length === 0 ? (
                      <div className="p-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs text-[var(--app-text-secondary)] flex items-center space-x-3">
                        {authStatus.user?.picture ? (
                          <img
                            src={authStatus.user.picture}
                            alt={authStatus.user.name}
                            className="w-10 h-10 rounded-full object-cover ring-1 ring-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const fallback = (e.target as HTMLElement).nextElementSibling;
                              if (fallback) fallback.classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        <div
                          className={`w-10 h-10 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs ${
                            authStatus.user?.picture ? 'hidden' : ''
                          }`}
                        >
                          {(authStatus.user?.name ? authStatus.user.name.charAt(0) : (authStatus.user?.email ? authStatus.user.email.charAt(0) : 'G')).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{authStatus.user?.name}</p>
                          <p className="text-xs text-[var(--app-text-secondary)]">{authStatus.user?.email}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {teachers.map((teacher) => {
                          const photo = teacher.photoUrl || (teacher.email === authStatus.user?.email ? authStatus.user?.picture : null);
                          return (
                            <div
                              key={teacher.id}
                              className="flex items-center justify-between p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)]"
                            >
                              <div className="flex items-center space-x-3 min-w-0">
                                {photo ? (
                                  <img
                                    src={photo}
                                    alt={teacher.fullName}
                                    className="w-10 h-10 rounded-full object-cover ring-1 ring-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                      const fallback = (e.target as HTMLElement).nextElementSibling;
                                      if (fallback) fallback.classList.remove('hidden');
                                    }}
                                  />
                                ) : null}
                                <div
                                  className={`w-10 h-10 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-sm ${
                                    photo ? 'hidden' : ''
                                  }`}
                                >
                                  {(teacher?.fullName ? teacher.fullName.charAt(0) : (teacher?.email ? teacher.email.charAt(0) : 'T')).toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold truncate">{teacher.fullName}</p>
                                  <p className="text-xs text-[var(--app-text-secondary)] truncate">{teacher.email || '—'}</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2 shrink-0">
                                <Link
                                  href={`/profile/${teacher.id}`}
                                  className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-primary)] border border-[var(--app-border)] no-underline flex items-center space-x-1"
                                >
                                  <span className="material-symbols-outlined text-sm">person</span>
                                  <span>{lang === 'vi' ? 'Hồ sơ' : 'Profile'}</span>
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <MdDivider className="my-6" />

                  {/* Section 2: Students */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b-2" style={{ borderColor: activeCourseColor }}>
                      <h3 className="text-xl sm:text-2xl font-bold" style={{ color: activeCourseColor }}>
                        {t.studentsTitle}
                      </h3>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]">
                          {students.length} {t.studentsEnrolled}
                        </span>
                        {!isStudent && (
                          <MdIconButton
                            onClick={() => {
                              setInviteModalRole('STUDENT');
                              setInviteEmail('');
                            }}
                            title={t.inviteStudents}
                          >
                            <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>person_add</span>
                          </MdIconButton>
                        )}
                      </div>
                    </div>
                    {loadingStudents ? (
                      <MdContainedLoading label={t.loadingData} sublabel={t.studentsTitle} />
                    ) : students.length === 0 ? (
                      <div className="py-12 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                        {t.noStudentsInClass}
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--app-border)] border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)] overflow-hidden">
                        {students.map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center space-x-3 p-3.5 hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
                          >
                            {student.photoUrl ? (
                              <img
                                src={student.photoUrl}
                                alt={student.fullName}
                                className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = 'none';
                                  const fallback = (e.target as HTMLElement).nextElementSibling;
                                  if (fallback) fallback.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <div
                              className={`w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] flex items-center justify-center font-bold text-xs ${
                                student.photoUrl ? 'hidden' : ''
                              }`}
                            >
                              {(student?.fullName ? student.fullName.charAt(0) : (student?.email ? student.email.charAt(0) : 'S')).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold truncate">{student.fullName}</p>
                              <p className="text-xs text-[var(--app-text-secondary)] truncate">{student.email || student.id}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: GRADE SYNC TEST RUNNER */}
              {activeTabIndex === 3 && (
                <div className="space-y-6">
                  {/* Select Activity (MD3 Filled Select) */}
                  <div className="w-full max-w-xl">
                    {coursework.length === 0 ? (
                      <div className="p-4 bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] rounded-2xl md-typescale-body-small text-[var(--app-text-secondary)] flex items-center space-x-2">
                        <span className="material-symbols-outlined text-lg">info</span>
                        <span>{t.noGradableWorkNotice}</span>
                      </div>
                    ) : (
                      <MdFilledSelect
                        label={t.selectWorkToGradeLabel}
                        value={selectedWorkForGrading?.id || ''}
                        onChange={(e: any) => {
                          const selectedId = e.target.value;
                          const found = coursework.find((w) => w.id === selectedId);
                          if (found && selectedCourse) {
                            handleSelectWorkForGrading(found);
                          }
                        }}
                        style={{ width: '100%' }}
                      >
                        <span className="material-symbols-outlined" slot="leading-icon">
                          assignment
                        </span>
                        {coursework.map((w) => {
                          const catName = w.gradeCategory?.name || (w.gradeCategoryId && selectedCourse?.gradebookSettings?.gradeCategories?.find((c: any) => c.id === w.gradeCategoryId)?.name) || null;
                          return (
                            <MdSelectOption
                              key={w.id}
                              value={w.id}
                              selected={selectedWorkForGrading?.id === w.id}
                            >
                              <div slot="headline">
                                {w.title} ({w.maxPoints && w.maxPoints > 0 ? `${w.maxPoints} pts` : t.ungraded})
                              </div>
                              <div slot="supporting-text">
                                {catName && `${catName} • `}
                                {w.dueDate ? `${t.due}: ${w.dueDate.day}/${w.dueDate.month}/${w.dueDate.year}` : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                              </div>
                            </MdSelectOption>
                          );
                        })}
                      </MdFilledSelect>
                    )}
                  </div>

                  {/* Submissions Error Alert */}
                  {submissionsError && (
                    <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/10 flex items-start space-x-3 text-sm text-red-600 dark:text-red-400">
                      <span className="material-symbols-outlined text-xl flex-shrink-0">error</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold">{lang === 'vi' ? 'Không thể tải điểm / bài nộp' : 'Failed to load grades / submissions'}</div>
                        <div className="text-xs mt-0.5">{submissionsError}</div>
                      </div>
                      {selectedCourse && selectedWorkForGrading && (
                        <MdOutlinedButton
                          onClick={() => selectWorkForGrading(selectedCourse.id, selectedWorkForGrading)}
                        >
                          <span className="material-symbols-outlined text-sm" slot="icon">refresh</span>
                          {lang === 'vi' ? 'Thử lại' : 'Retry'}
                        </MdOutlinedButton>
                      )}
                    </div>
                  )}

                  {/* Sync Result Alert */}
                  {lastSyncResult && (
                    <div
                      className={`p-4 rounded-2xl border flex items-start space-x-3 text-sm ${
                        lastSyncResult.success
                          ? 'bg-[var(--md-sys-color-surface-container)] border-[var(--app-border)] text-[var(--app-text-primary)]'
                          : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
                      }`}
                    >
                      <span className={`material-symbols-outlined text-xl flex-shrink-0 ${lastSyncResult.success ? 'text-[var(--app-primary)]' : 'text-red-600 dark:text-red-400'}`}>
                        {lastSyncResult.success ? 'check_circle' : 'error'}
                      </span>
                      <div>
                        <div className="font-bold">
                          {lastSyncResult.success ? t.syncSuccess : t.syncFailed} ({lastSyncResult.timestamp})
                        </div>
                        <div className="text-xs mt-0.5">{lastSyncResult.message}</div>
                      </div>
                    </div>
                  )}

                  {/* Submissions & Grade Table */}
                  {selectedWorkForGrading && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="text-sm font-bold">{selectedWorkForGrading.title}</h4>
                          <p className="text-xs text-[var(--app-text-secondary)]">
                            {t.pointsLabel}: {selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0 ? `${selectedWorkForGrading.maxPoints} pts` : t.ungraded}
                            {(() => {
                              const cat = selectedWorkForGrading.gradeCategory?.name || (selectedWorkForGrading.gradeCategoryId && selectedCourse?.gradebookSettings?.gradeCategories?.find((c: any) => c.id === selectedWorkForGrading.gradeCategoryId)?.name) || null;
                              return cat ? ` • ${cat}` : '';
                            })()}
                          </p>
                        </div>
                        <MdOutlinedButton
                          onClick={() => selectWorkForGrading(selectedCourse.id, selectedWorkForGrading)}
                          disabled={loadingSubmissions}
                        >
                          <span className="material-symbols-outlined" slot="icon">refresh</span>
                          {t.refreshGrades}
                        </MdOutlinedButton>
                      </div>

                      {loadingSubmissions ? (
                        <FullPageLoader
                          label={lang === 'vi' ? 'Đang tải bảng điểm và bài nộp...' : 'Loading grades and submissions...'}
                          sublabel={selectedWorkForGrading?.title}
                        />
                      ) : submissions.length === 0 ? (
                        <div className="p-8 text-center bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)] text-xs text-[var(--app-text-secondary)]">
                          {t.noStudentsInWork}
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-[var(--app-border)] rounded-2xl">
                          <table className="min-w-full divide-y divide-[var(--app-border)] text-left text-sm">
                            <thead className="bg-[var(--md-sys-color-surface-container)] text-xs font-semibold text-[var(--app-text-secondary)]">
                              <tr>
                                <th className="px-4 py-3">{t.studentHeader}</th>
                                <th className="px-4 py-3">{t.statusHeader}</th>
                                <th className="px-4 py-3">{t.currentGradeHeader}</th>
                                <th className="px-4 py-3 w-48">{t.inputGradeHeader}</th>
                                <th className="px-4 py-3 text-right">{t.actionsHeader}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--app-border)] bg-[var(--app-card-bg)]">
                              {submissions.map((sub) => {
                                const isSyncing = syncingMap[sub.id] || false;
                                return (
                                  <tr key={sub.id} className="hover:bg-[var(--md-sys-color-surface-container)] transition-colors">
                                    {/* Student info with Google Avatar */}
                                    <td className="px-4 py-3">
                                      <div className="flex items-center space-x-3">
                                        {sub.studentPhoto ? (
                                          <img
                                            src={sub.studentPhoto}
                                            alt={sub.studentName}
                                            className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--app-border)]"
                                            referrerPolicy="no-referrer"
                                            onError={(e) => {
                                              (e.target as HTMLElement).style.display = 'none';
                                            }}
                                          />
                                        ) : (
                                          <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] flex items-center justify-center font-bold text-xs">
                                            {(sub.studentName || 'S').charAt(0)}
                                          </div>
                                        )}
                                        <div>
                                          <div className="font-semibold text-xs sm:text-sm">{sub.studentName || 'Student'}</div>
                                          <div className="text-[11px] text-[var(--app-text-secondary)]">{sub.studentEmail || sub.userId}</div>
                                        </div>
                                      </div>
                                    </td>

                                    {/* Status */}
                                    <td className="px-4 py-3">
                                      <span
                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                          sub.state === 'RETURNED'
                                            ? 'bg-[var(--app-primary)]/10 text-[var(--app-primary)] border border-[var(--app-primary)]/20'
                                            : sub.state === 'TURNED_IN'
                                            ? 'bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] border border-[var(--app-border)]'
                                            : 'bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] border border-[var(--app-border)]'
                                        }`}
                                      >
                                        {sub.state === 'RETURNED'
                                          ? t.statusReturned
                                          : sub.state === 'TURNED_IN'
                                          ? t.statusTurnedIn
                                          : t.statusNotTurnedIn}
                                      </span>
                                    </td>

                                    {/* Current Grade */}
                                    <td className="px-4 py-3">
                                      <div className="text-xs">
                                        {sub.assignedGrade !== null && sub.assignedGrade !== undefined ? (
                                          <span className="font-bold text-[var(--app-primary)]">
                                            {selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0
                                              ? `${sub.assignedGrade} / ${selectedWorkForGrading.maxPoints}`
                                              : `${sub.assignedGrade}`}
                                          </span>
                                        ) : sub.draftGrade !== null && sub.draftGrade !== undefined ? (
                                          <span className="font-medium text-[var(--app-text-primary)]">
                                            {selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0
                                              ? `${sub.draftGrade} / ${selectedWorkForGrading.maxPoints}`
                                              : `${sub.draftGrade}`}{' '}
                                            <span className="text-[10px] opacity-75">{t.draftGradeSuffix}</span>
                                          </span>
                                        ) : (
                                          <span className="text-[var(--app-text-secondary)] italic">{t.noGradeYet}</span>
                                        )}
                                      </div>
                                    </td>

                                    {/* Input Grade with Return checkbox */}
                                    <td className="px-4 py-3">
                                      <div className="space-y-1.5">
                                          <MdFilledTextField
                                            type="number"
                                            min="0"
                                            max={String(selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0 ? selectedWorkForGrading.maxPoints : 100)}
                                            step="0.5"
                                            value={gradeInputs[sub.id] || ''}
                                            onInput={(e: any) =>
                                              setGradeInputs((prev) => ({ ...prev, [sub.id]: e.target.value }))
                                            }
                                            placeholder={selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0 ? `0 - ${selectedWorkForGrading.maxPoints}` : t.ungraded}
                                            style={{ width: '130px' }}
                                          />
                                        <div
                                          className="flex items-center space-x-1.5 cursor-pointer"
                                          onClick={() =>
                                            setReturnToStudent((prev) => ({ ...prev, [sub.id]: !prev[sub.id] }))
                                          }
                                        >
                                          <MdCheckbox
                                            checked={returnToStudent[sub.id] || false}
                                            onChange={(e: any) =>
                                              setReturnToStudent((prev) => ({ ...prev, [sub.id]: e.target.checked }))
                                            }
                                          />
                                          <span className="text-[11px] text-[var(--app-text-secondary)] select-none">
                                            {t.returnCheckbox}
                                          </span>
                                        </div>
                                      </div>
                                    </td>

                                    {/* Grade Actions */}
                                    <td className="px-4 py-3 text-right">
                                      <div className="flex items-center justify-end space-x-2">
                                        <button
                                          type="button"
                                          onClick={() => setAiGradingSub(sub)}
                                          disabled={isSyncing}
                                          className="px-3 py-1.5 rounded-full border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-primary)] text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 shrink-0 active:scale-95 shadow-2xs"
                                          title={lang === 'vi' ? 'Chấm bài với Gemini AI' : 'Grade with Gemini AI'}
                                        >
                                          <span className="material-symbols-outlined text-sm">auto_awesome</span>
                                          <span>{lang === 'vi' ? 'AI Chấm' : 'AI Grade'}</span>
                                        </button>
                                        <MdFilledButton
                                          onClick={() => handleSyncGrade(sub)}
                                          disabled={isSyncing}
                                        >
                                          <span className="material-symbols-outlined" slot="icon">
                                            {isSyncing ? 'sync' : 'send'}
                                          </span>
                                          {isSyncing ? t.syncingBtn : t.syncGradeBtn}
                                        </MdFilledButton>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {!selectedWorkForGrading && coursework.length > 0 && (
                    <div className="p-8 text-center bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                      <span className="material-symbols-outlined text-4xl text-[var(--app-primary)] mb-2 block">assignment</span>
                      <p className="md-typescale-title-small font-bold text-[var(--app-text-primary)] mb-1">
                        {lang === 'vi' ? 'Vui lòng chọn một hoạt động' : 'Please select an activity'}
                      </p>
                      <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                        {lang === 'vi' ? 'Chọn một bài tập ở danh sách trên để xem danh sách học sinh và đồng bộ điểm số.' : 'Choose an assignment from the list above to view students and sync grades.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: CALENDAR */}
              {activeTabIndex === 4 && (
                <div className="space-y-6 max-w-5xl mx-auto">
                  {loadingCalendar && (
                    <FullPageLoader label={lang === 'vi' ? 'Đang tải lịch học Google Calendar...' : 'Loading calendar...'} />
                  )}
                  {/* Interactive Calendar Month Header */}
                  <div className="p-4 sm:p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-2xl" style={{ color: activeCourseColor }}>calendar_month</span>
                      <div>
                        <h3 className="text-lg sm:text-xl font-bold">
                          {new Date(calYear, calMonth).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' })}
                        </h3>
                        <p className="text-xs text-[var(--app-text-secondary)]">
                          {t.calendarSubtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-start sm:self-center">
                      <MdIconButton onClick={prevCalMonth} title={t.calendarPrevMonth}>
                        <span className="material-symbols-outlined">chevron_left</span>
                      </MdIconButton>
                      <MdTextButton onClick={goToCalToday}>
                        {t.calendarToday}
                      </MdTextButton>
                      <MdIconButton onClick={nextCalMonth} title={t.calendarNextMonth}>
                        <span className="material-symbols-outlined">chevron_right</span>
                      </MdIconButton>

                      <MdFilledButton
                        href={selectedCourse.calendarId ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(selectedCourse.calendarId)}` : 'https://calendar.google.com'}
                        target="_blank"
                      >
                        <span className="material-symbols-outlined" slot="icon">event</span>
                        {t.openGoogleCalendar}
                      </MdFilledButton>
                    </div>
                  </div>

                  {/* Monthly Calendar Grid */}
                  <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs overflow-hidden">
                    <div className="grid grid-cols-7 border-b border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-center text-xs font-bold text-[var(--app-text-secondary)] py-2.5">
                      {lang === 'vi' ? (
                        <>
                          <div>T2</div>
                          <div>T3</div>
                          <div>T4</div>
                          <div>T5</div>
                          <div>T6</div>
                          <div>T7</div>
                          <div className="text-red-500">CN</div>
                        </>
                      ) : (
                        <>
                          <div>Mon</div>
                          <div>Tue</div>
                          <div>Wed</div>
                          <div>Thu</div>
                          <div>Fri</div>
                          <div>Sat</div>
                          <div className="text-red-500">Sun</div>
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[var(--app-border)] text-xs">
                      {calendarDays.map((d, index) => {
                        const dateKey = `${d.year}-${d.month}-${d.day}`;
                        const dayEvents = assignmentsByDate[dateKey] || [];
                        const isSelected = selectedCalDay?.year === d.year && selectedCalDay?.month === d.month && selectedCalDay?.day === d.day;

                        return (
                          <div
                            key={index}
                            onClick={() => setSelectedCalDay({ year: d.year, month: d.month, day: d.day })}
                            className={`min-h-[90px] sm:min-h-[110px] p-1.5 sm:p-2 cursor-pointer transition-colors flex flex-col justify-between ${
                              !d.isCurrentMonth
                                ? 'bg-[var(--md-sys-color-surface-container-low)] opacity-40'
                                : 'hover:bg-[var(--md-sys-color-surface-container)]'
                            } ${isSelected ? 'ring-2 ring-inset ring-[var(--app-primary)] bg-[var(--md-sys-color-surface-container)]' : ''}`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-xs ${
                                  d.isToday
                                    ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-xs'
                                    : 'text-[var(--app-text-primary)]'
                                }`}
                              >
                                {d.day}
                              </span>
                              {dayEvents.length > 0 && (
                                <span
                                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${isLightColor(activeCourseColor) ? 'text-black' : 'text-white'}`}
                                  style={{ backgroundColor: activeCourseColor }}
                                >
                                  {dayEvents.length}
                                </span>
                              )}
                            </div>

                            <div className="space-y-1 mt-1 overflow-hidden">
                              {dayEvents.slice(0, 2).map((ev) => {
                                const isCw = ev.type === 'coursework';
                                const isSess = ev.type === 'session';
                                const bg = isCw
                                  ? activeCourseColor
                                  : (isSess ? (ev.status === 'CANCELLED' ? '#ef4444' : '#0284c7') : '#059669');
                                const isLight = isLightColor(bg);

                                return (
                                  <div
                                    key={ev.id}
                                    className={`text-[10px] truncate px-1.5 py-0.5 rounded font-medium shadow-2xs flex items-center space-x-1 ${
                                      isLight ? 'text-black' : 'text-white'
                                    }`}
                                    style={{ backgroundColor: bg }}
                                    title={`${ev.time ? `[${ev.time}] ` : ''}${ev.title}`}
                                  >
                                    <span className="material-symbols-outlined text-[10px] shrink-0">
                                      {isCw ? 'assignment' : (isSess ? 'school' : 'event')}
                                    </span>
                                    <span className="truncate">{ev.title}</span>
                                  </div>
                                );
                              })}
                              {dayEvents.length > 2 && (
                                <div className="text-[9px] text-[var(--app-text-secondary)] font-bold px-1">
                                  +{dayEvents.length - 2} more
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Day Deadlines or Upcoming Deadlines */}
                  <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--app-border)]">
                      <h4 className="text-sm font-bold flex items-center space-x-2">
                        <span className="material-symbols-outlined text-lg" style={{ color: activeCourseColor }}>event_available</span>
                        <span>
                          {selectedCalDay
                            ? `${lang === 'vi' ? 'Sự kiện & Hạn nộp' : 'Events & Deadlines'} (${selectedCalDay.day}/${selectedCalDay.month}/${selectedCalDay.year})`
                            : (lang === 'vi' ? 'Sự kiện & Hạn nộp sắp tới' : 'Upcoming Events & Deadlines')}
                        </span>
                      </h4>
                      {selectedCalDay && (
                        <MdTextButton onClick={() => setSelectedCalDay(null)}>
                          {lang === 'vi' ? 'Tất cả sự kiện' : 'All events'}
                        </MdTextButton>
                      )}
                    </div>

                    {(() => {
                      const items: any[] = selectedCalDay
                        ? assignmentsByDate[`${selectedCalDay.year}-${selectedCalDay.month}-${selectedCalDay.day}`] || []
                        : Object.values(assignmentsByDate).flat();

                      if (items.length === 0) {
                        return (
                          <p className="text-xs text-[var(--app-text-secondary)] py-4 text-center">
                            {selectedCalDay ? (lang === 'vi' ? 'Không có sự kiện hay hạn nộp nào trong ngày này' : 'No events or deadlines on this day') : (lang === 'vi' ? 'Không có hạn nộp hoặc buổi học nào sắp tới' : 'No upcoming deadlines or sessions')}
                          </p>
                        );
                      }

                      return (
                        <div className="space-y-2">
                          {items.map((ev) => {
                            const isCw = ev.type === 'coursework';
                            const isSess = ev.type === 'session';

                            return (
                              <div
                                key={ev.id}
                                onClick={() => {
                                  if (isCw && ev.work) {
                                    handleGradeWork(ev.work);
                                  } else if (ev.calendarEvent?.htmlLink) {
                                    window.open(ev.calendarEvent.htmlLink, '_blank');
                                  }
                                }}
                                className={`p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--md-sys-color-outline)] flex items-center justify-between transition-colors bg-[var(--app-card-bg)] ${
                                  isCw ? 'cursor-pointer' : ''
                                }`}
                              >
                                <div className="flex items-center space-x-3 min-w-0 flex-1">
                                  <div
                                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                                    style={{
                                      backgroundColor: isCw ? `${activeCourseColor}20` : (isSess ? '#0284c720' : '#05966920'),
                                      color: isCw ? activeCourseColor : (isSess ? '#0284c7' : '#059669'),
                                    }}
                                  >
                                    <span className="material-symbols-outlined text-lg">
                                      {isCw ? 'assignment' : (isSess ? 'school' : 'event')}
                                    </span>
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center space-x-2">
                                      <h5 className="font-bold text-sm text-[var(--app-text-primary)] truncate">
                                        {ev.title}
                                      </h5>
                                      {isSess && ev.status && (
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          ev.status === 'COMPLETED' ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300' :
                                          ev.status === 'CANCELLED' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' :
                                          'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                        }`}>
                                          {ev.status}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                                      {isCw ? `${t.due}: ` : (isSess ? `${lang === 'vi' ? 'Giờ học: ' : 'Time: '}` : `${lang === 'vi' ? 'Sự kiện: ' : 'Event: '}`)}
                                      {ev.time || (lang === 'vi' ? 'Cả ngày' : 'All day')}
                                    </p>
                                  </div>
                                </div>

                                {isCw && (
                                  <span className="material-symbols-outlined text-lg text-[var(--app-text-secondary)] shrink-0 ml-2">
                                    arrow_forward
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB 5: DRIVE */}
              {activeTabIndex === 5 && (
                <div className="space-y-6 max-w-5xl mx-auto">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--app-border)]">
                    <div className="flex items-center space-x-2">
                      <span className="material-symbols-outlined text-2xl text-[var(--app-primary)]">folder_shared</span>
                      <h3 className="md-typescale-title-medium font-bold text-[var(--app-text-primary)]">
                        {t.driveFoldersHeading} ({driveFiles.length})
                      </h3>
                    </div>
                    <div className="flex items-center space-x-2">
                      {selectedCourse.teacherFolder?.alternateLink && (
                        <MdFilledButton
                          href={selectedCourse.teacherFolder.alternateLink}
                          target="_blank"
                        >
                          <span className="material-symbols-outlined" slot="icon">cloud_download</span>
                          <span>{t.openInGoogleDrive}</span>
                        </MdFilledButton>
                      )}
                      {selectedCourse.teacherFolder?.id && (
                        <MdOutlinedButton
                          onClick={() => loadDriveFiles(selectedCourse.id, selectedCourse.teacherFolder!.id!)}
                          disabled={loadingDriveFiles}
                        >
                          <span className="material-symbols-outlined" slot="icon">refresh</span>
                          <span>{t.refreshCourses}</span>
                        </MdOutlinedButton>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">

                    {loadingDriveFiles ? (
                      <FullPageLoader label={lang === 'vi' ? 'Đang tải tệp Google Drive...' : 'Loading Google Drive files...'} />
                    ) : driveFiles.length === 0 ? (
                      <div className="py-12 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">folder_open</span>
                        {t.noDriveItemsFound}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {driveFiles.map((file) => {
                          const meta = getDriveFileMeta(file.mimeType, file.name);
                          const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                          const sizeStr = formatFileSize(file.size);
                          const dateStr = file.modifiedTime
                            ? formatDate(file.modifiedTime)
                            : '';

                          return (
                            <div
                              key={file.id}
                              className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] md-elevation-1 hover:md-elevation-3 hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between group"
                            >
                              {/* Preview / Thumbnail banner */}
                              <div className="h-36 relative bg-[var(--md-sys-color-surface-container)] flex items-center justify-center overflow-hidden border-b border-[var(--app-border)]">
                                {file.thumbnailLink && !isFolder ? (
                                  <img
                                    src={file.thumbnailLink}
                                    alt={file.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                      const fallback = (e.target as HTMLElement).nextElementSibling;
                                      if (fallback) fallback.classList.remove('hidden');
                                    }}
                                  />
                                ) : null}

                                <div
                                  className={`flex flex-col items-center justify-center space-y-1 ${
                                    file.thumbnailLink && !isFolder ? 'hidden' : ''
                                  }`}
                                >
                                  <div
                                    className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-xs"
                                    style={{ backgroundColor: meta.bg, color: meta.color }}
                                  >
                                    <span className="material-symbols-outlined text-3xl">{meta.icon}</span>
                                  </div>
                                </div>

                                {/* Badge file type top-left */}
                                <div className="absolute top-2.5 left-2.5">
                                  <span
                                    className="text-[11px] font-bold px-2 py-0.5 rounded-full backdrop-blur-md shadow-xs flex items-center space-x-1"
                                    style={{ backgroundColor: meta.bg, color: meta.color }}
                                  >
                                    <span className="material-symbols-outlined text-xs">{meta.icon}</span>
                                    <span>{meta.label}</span>
                                  </span>
                                </div>
                              </div>

                              {/* Card Body */}
                              <div className="p-4 flex-1 flex flex-col justify-between">
                                <div>
                                  <h5
                                    className="text-sm font-bold line-clamp-2 leading-snug group-hover:text-[var(--app-primary)] transition-colors"
                                    title={file.name}
                                  >
                                    {file.name}
                                  </h5>
                                  <div className="flex items-center space-x-2 text-[11px] text-[var(--app-text-secondary)] mt-1.5">
                                    {sizeStr && <span>{sizeStr}</span>}
                                    {sizeStr && dateStr && <span>•</span>}
                                    {dateStr && <span>{dateStr}</span>}
                                  </div>
                                </div>
                              </div>

                              {/* Card Footer */}
                              <div className="h-12 px-3.5 py-1.5 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                                <div className="flex items-center space-x-1 min-w-0">
                                  <MdIconButton
                                    onClick={() => {
                                      setRenameTargetFile({ id: file.id, name: file.name, isFolder });
                                      setNewFileName(file.name);
                                    }}
                                    title={lang === 'vi' ? 'Đổi tên' : 'Rename'}
                                    style={{ '--md-icon-button-icon-size': '18px', width: '32px', height: '32px' } as any}
                                  >
                                    <span className="material-symbols-outlined text-sm">edit</span>
                                  </MdIconButton>
                                  <span className="text-[11px] font-medium text-[var(--app-text-secondary)] truncate">
                                    {isFolder ? (lang === 'vi' ? 'Thư mục' : 'Folder') : meta.label}
                                  </span>
                                </div>
                                {file.webViewLink && (
                                  <MdOutlinedButton
                                    href={file.webViewLink}
                                    target="_blank"
                                    style={{ '--md-outlined-button-container-height': '32px' } as React.CSSProperties}
                                  >
                                    <span className="material-symbols-outlined text-sm mr-1" slot="icon">open_in_new</span>
                                    <span className="text-xs">{lang === 'vi' ? 'Mở' : 'Open'}</span>
                                  </MdOutlinedButton>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: SETTINGS */}
              {activeTabIndex === 6 && (
                <div className="space-y-8 max-w-4xl mx-auto">
                  {settingsSuccessMessage && (
                    <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-[var(--app-primary)] text-sm font-semibold flex items-center space-x-2">
                      <span className="material-symbols-outlined text-[var(--app-primary)]">check_circle</span>
                      <span>{settingsSuccessMessage}</span>
                    </div>
                  )}

                  {/* GROUP 1: CLASS DETAILS */}
                  <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
                      <div>
                        <h4 className="text-base font-bold flex items-center space-x-2">
                          <span className="material-symbols-outlined text-xl" style={{ color: activeCourseColor }}>info</span>
                          <span>{t.classDetailsGroup}</span>
                        </h4>
                      </div>
                      <MdFilledButton
                        onClick={handleSaveClassDetails}
                        disabled={isSavingSettings}
                      >
                        <span className="material-symbols-outlined" slot="icon">
                          {isSavingSettings ? 'sync' : 'save'}
                        </span>
                        {isSavingSettings ? t.savingClassDetails : t.saveClassDetails}
                      </MdFilledButton>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <MdFilledTextField
                          label={t.className}
                          value={settingsName}
                          onInput={(e: any) => setSettingsName(e.target.value)}
                          required
                          style={{ width: '100%' }}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <MdFilledTextField
                          type="textarea"
                          rows={3}
                          label={t.classDescription}
                          value={settingsDescription}
                          onInput={(e: any) => setSettingsDescription(e.target.value)}
                          style={{ width: '100%' }}
                        />
                      </div>

                      <div>
                        <MdFilledTextField
                          label={t.classSection}
                          value={settingsSection}
                          onInput={(e: any) => setSettingsSection(e.target.value)}
                          style={{ width: '100%' }}
                        />
                      </div>

                      <div className="space-y-2">
                        <MdFilledTextField
                          label={t.classLevels}
                          value={customLevelText}
                          onInput={(e: any) => {
                            setCustomLevelText(e.target.value);
                            setSelectedLevelOption(e.target.value);
                          }}
                          onChange={(e: any) => {
                            setCustomLevelText(e.target.value);
                            setSelectedLevelOption(e.target.value);
                          }}
                          placeholder="A1, A2, B1, Sơ cấp 1, Tự do..."
                          style={{ width: '100%' }}
                        />
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {LEVEL_OPTIONS.map((lvl) => (
                            customLevelText === lvl ? (
                              <MdFilledButton
                                key={lvl}
                                onClick={() => {
                                  setCustomLevelText(lvl);
                                  setSelectedLevelOption(lvl);
                                }}
                              >
                                {lvl}
                              </MdFilledButton>
                            ) : (
                              <MdOutlinedButton
                                key={lvl}
                                onClick={() => {
                                  setCustomLevelText(lvl);
                                  setSelectedLevelOption(lvl);
                                }}
                              >
                                {lvl}
                              </MdOutlinedButton>
                            )
                          ))}
                        </div>
                      </div>

                      <div>
                        <MdFilledTextField
                          label={t.classSubject}
                          value={settingsSubject}
                          onInput={(e: any) => setSettingsSubject(e.target.value)}
                          style={{ width: '100%' }}
                        />
                      </div>

                      <div>
                        <MdFilledTextField
                          label={t.classRoom}
                          supportingText={t.roomMeetHint}
                          value={settingsRoom}
                          onInput={(e: any) => setSettingsRoom(e.target.value)}
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* GROUP 2: GENERAL */}
                  <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-6">
                    <h4 className="text-base font-bold flex items-center space-x-2 pb-3 border-b border-[var(--app-border)]">
                      <span className="material-symbols-outlined text-xl" style={{ color: activeCourseColor }}>tune</span>
                      <span>{t.generalGroup}</span>
                    </h4>

                    {/* Invite Codes */}
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                        {t.inviteCodesHeading}
                      </h5>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                          <div>
                            <span className="text-[11px] text-[var(--app-text-secondary)] block font-medium">{t.inviteCodeLabel}</span>
                            <span className="font-sans text-base font-bold tracking-wider text-[var(--app-text-primary)]">
                              {selectedCourse.enrollmentCode || '—'}
                            </span>
                          </div>
                          {selectedCourse.enrollmentCode && (
                            <MdIconButton
                              onClick={() => setShowDisplayCodeModal(true)}
                              title={lang === 'vi' ? 'Hiển thị mã lớp' : 'Display class code'}
                            >
                              <span className="material-symbols-outlined text-xl">crop_free</span>
                            </MdIconButton>
                          )}
                        </div>

                        <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                          <div className="min-w-0 flex-1 pr-2">
                            <span className="text-[11px] text-[var(--app-text-secondary)] block font-medium">{t.inviteLink}</span>
                            <span className="text-xs truncate block font-sans text-[var(--app-text-secondary)]">
                              {selectedCourse.enrollmentCode ? `https://classroom.google.com/c/${selectedCourse.id}?cjc=${selectedCourse.enrollmentCode}` : '—'}
                            </span>
                          </div>
                          {selectedCourse.enrollmentCode && (
                            <MdOutlinedButton onClick={() => handleCopyInviteLink(`https://classroom.google.com/c/${selectedCourse.id}?cjc=${selectedCourse.enrollmentCode}`)}>
                              <span className="material-symbols-outlined" slot="icon">{linkCopied ? 'check' : 'link'}</span>
                              {linkCopied ? 'Copied' : 'Copy'}
                            </MdOutlinedButton>
                          )}
                        </div>
                      </div>
                    </div>

                    <MdDivider />

                    {/* Stream and Classwork */}
                    <div className="space-y-4">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                        {t.streamAndClassworkHeading}
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <MdFilledSelect
                            label={t.streamPermissionsLabel}
                            value={streamPermissions}
                            onChange={(e: any) => setStreamPermissions(e.target.value)}
                            style={{ width: '100%' }}
                          >
                            <MdSelectOption value="POST_AND_COMMENT">
                              <div slot="headline">{t.streamPermStudentsCanPost}</div>
                            </MdSelectOption>
                            <MdSelectOption value="COMMENT_ONLY">
                              <div slot="headline">{t.streamPermStudentsCanComment}</div>
                            </MdSelectOption>
                            <MdSelectOption value="TEACHER_ONLY">
                              <div slot="headline">{t.streamPermTeachersOnly}</div>
                            </MdSelectOption>
                          </MdFilledSelect>
                        </div>

                        <div>
                          <MdFilledSelect
                            label={t.classworkOnStreamLabel}
                            value={classworkOnStream}
                            onChange={(e: any) => setClassworkOnStream(e.target.value)}
                            style={{ width: '100%' }}
                          >
                            <MdSelectOption value="CONDENSED">
                              <div slot="headline">{t.classworkCondensed}</div>
                            </MdSelectOption>
                            <MdSelectOption value="DETAILED">
                              <div slot="headline">{t.classworkDetailed}</div>
                            </MdSelectOption>
                            <MdSelectOption value="HIDE">
                              <div slot="headline">{t.classworkHide}</div>
                            </MdSelectOption>
                          </MdFilledSelect>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* GROUP 3: GRADING (Live Synchronized from Google Classroom) */}
                  <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[var(--app-border)]">
                      <div>
                        <h4 className="text-base font-bold flex items-center space-x-2 text-[var(--app-title)]">
                          <span className="material-symbols-outlined text-xl" style={{ color: activeCourseColor }}>grade</span>
                          <span>{t.gradingGroup}</span>
                        </h4>
                        <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                          {lang === 'vi' ? 'Đồng bộ trực tiếp từ Google Classroom' : 'Synchronized live from Google Classroom'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {selectedCourse.alternateLink && (
                          <MdOutlinedButton
                            href={`${selectedCourse.alternateLink}/settings`}
                            target="_blank"
                          >
                            <GoogleClassroomIcon className="w-4 h-4" slot="icon" />
                            {lang === 'vi' ? 'Cài đặt trên Classroom' : 'Classroom Settings'}
                          </MdOutlinedButton>
                        )}
                        <MdIconButton
                          onClick={async () => {
                            if (!selectedCourse) return;
                            try {
                              const res = await fetch(`/api/classroom/courses/${selectedCourse.id}`);
                              const data = await res.json();
                              if (data.course) {
                                setSelectedCourse(data.course);
                                setCourses((prev) => prev.map((c) => (c.id === data.course.id ? data.course : c)));
                                showSnackbar(lang === 'vi' ? 'Đã làm mới cài đặt điểm' : 'Grade settings refreshed', 'success');
                              }
                            } catch (_) {}
                          }}
                          title={lang === 'vi' ? 'Làm mới' : 'Refresh'}
                        >
                          <span className="material-symbols-outlined">refresh</span>
                        </MdIconButton>
                      </div>
                    </div>

                    {/* Calculation Type & Display Settings */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] space-y-1">
                        <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                          {t.gradeCalculationHeading}
                        </span>
                        <div className="text-sm font-bold text-[var(--app-text-primary)] flex items-center space-x-1.5">
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">functions</span>
                          <span>
                            {selectedCourse.gradebookSettings?.calculationType === 'TOTAL_POINTS'
                              ? (lang === 'vi' ? 'Tổng số điểm' : 'Total points')
                              : selectedCourse.gradebookSettings?.calculationType === 'WEIGHTED_CATEGORIES'
                              ? (lang === 'vi' ? 'Trọng số theo danh mục' : 'Weighted by category')
                              : (lang === 'vi' ? 'Không tính điểm tổng thể' : 'No overall grade')}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] space-y-1">
                        <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                          {t.showOverallGradeToStudents}
                        </span>
                        <div className="text-sm font-bold text-[var(--app-text-primary)] flex items-center space-x-1.5">
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">visibility</span>
                          <span>
                            {selectedCourse.gradebookSettings?.displaySetting === 'SHOW_OVERALL_GRADE'
                              ? (lang === 'vi' ? 'Hiển thị cho học viên' : 'Visible to students')
                              : (lang === 'vi' ? 'Ẩn với học viên' : 'Hidden from students')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Grade Categories List */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs font-bold tracking-wider text-[var(--app-text-secondary)]">
                          {t.gradeCategoriesHeading}
                        </h5>
                        {selectedCourse.gradebookSettings?.gradeCategories && selectedCourse.gradebookSettings.gradeCategories.length > 0 && (
                          <span className="text-xs font-semibold text-[var(--app-text-secondary)]">
                            {selectedCourse.gradebookSettings.gradeCategories.length} {lang === 'vi' ? 'danh mục' : 'categories'}
                          </span>
                        )}
                      </div>

                      {selectedCourse.gradebookSettings?.gradeCategories && selectedCourse.gradebookSettings.gradeCategories.length > 0 ? (
                        <div className="space-y-2">
                          {selectedCourse.gradebookSettings.gradeCategories.map((cat: any) => {
                            const weightPct = cat.weight ? (cat.weight > 100 ? cat.weight / 10000 : cat.weight) : null;
                            return (
                              <div
                                key={cat.id || cat.name}
                                className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 rounded-full bg-[var(--app-card-bg)] border border-[var(--app-border)] flex items-center justify-center text-[var(--app-primary)]">
                                    <span className="material-symbols-outlined text-base">category</span>
                                  </div>
                                  <div>
                                    <div className="text-sm font-bold text-[var(--app-text-primary)]">{cat.name}</div>
                                    {cat.defaultGradeDenominator && (
                                      <div className="text-xs text-[var(--app-text-secondary)]">
                                        {lang === 'vi' ? `Điểm mặc định: ${cat.defaultGradeDenominator}` : `Default points: ${cat.defaultGradeDenominator}`}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {weightPct !== null && (
                                  <div className="px-3 py-1 rounded-full bg-[var(--app-card-bg)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-primary)]">
                                    {weightPct}%
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-6 px-4 rounded-2xl border border-dashed border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-center space-y-2">
                          <p className="text-xs text-[var(--app-text-secondary)]">
                            {lang === 'vi'
                              ? 'Chưa thiết lập danh mục điểm trên Google Classroom. Bạn có thể thêm các danh mục điểm như Bài tập về nhà, Kiểm tra, Dự án...'
                              : 'No grade categories configured in Google Classroom yet.'}
                          </p>
                          {selectedCourse.alternateLink && (
                            <MdFilledButton
                              href={`${selectedCourse.alternateLink}/settings`}
                              target="_blank"
                            >
                              <GoogleClassroomIcon className="w-4 h-4" slot="icon" />
                              {lang === 'vi' ? 'Mở cài đặt Google Classroom' : 'Open Google Classroom Settings'}
                            </MdFilledButton>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE ACTIVITY (Assignment, Quiz, Question, Material, Topic, Reuse) */}
      {createModalType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>
                  {createModalType === 'TOPIC' ? 'topic' : createModalType === 'MATERIAL' ? 'bookmark' : 'assignment'}
                </span>
                <span>
                  {createModalType === 'ASSIGNMENT' && t.assignment}
                  {createModalType === 'QUIZ' && t.quizAssignment}
                  {createModalType === 'QUESTION' && t.question}
                  {createModalType === 'MATERIAL' && t.material}
                  {createModalType === 'TOPIC' && t.topic}
                  {createModalType === 'REUSE' && t.reusePost}
                </span>
              </h3>
              <MdIconButton onClick={() => setCreateModalType(null)}>
                <span className="material-symbols-outlined">close</span>
              </MdIconButton>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Reuse selection */}
              {createModalType === 'REUSE' && (
                <div>
                  <MdFilledSelect
                    label={t.reusePost}
                    onChange={(e: any) => {
                      const found = coursework.find((w) => w.id === e.target.value);
                      if (found) {
                        setFormTitle(`${found.title} (Copy)`);
                        setFormDescription(found.description || '');
                        setFormMaxPoints(found.maxPoints && found.maxPoints > 0 ? found.maxPoints : 0);
                        setFormTopicId(found.topicId || '');
                      }
                    }}
                    style={{ width: '100%' }}
                  >
                    <MdSelectOption value="">
                      <div slot="headline">{lang === 'vi' ? '-- Chọn bài tập để sao chép --' : '-- Choose item to duplicate --'}</div>
                    </MdSelectOption>
                    {coursework.map((w) => (
                      <MdSelectOption key={w.id} value={w.id}>
                        <div slot="headline">{w.title}</div>
                      </MdSelectOption>
                    ))}
                  </MdFilledSelect>
                </div>
              )}

              {/* Title Input */}
              <div>
                <MdFilledTextField
                  label={t.titleLabel}
                  required
                  value={formTitle}
                  onInput={(e: any) => setFormTitle(e.target.value)}
                  placeholder={t.titlePlaceholder}
                  style={{ width: '100%' }}
                />
              </div>

              {/* Description */}
              {createModalType !== 'TOPIC' && (
                <div>
                  <MdFilledTextField
                    type="textarea"
                    rows={3}
                    label={t.descLabel}
                    value={formDescription}
                    onInput={(e: any) => setFormDescription(e.target.value)}
                    placeholder={t.descPlaceholder}
                    style={{ width: '100%' }}
                  />
                </div>
              )}

              {/* Points & Topic */}
              {createModalType !== 'TOPIC' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {createModalType !== 'MATERIAL' && (
                    <div>
                      <MdFilledTextField
                        type="number"
                        min="0"
                        max="1000"
                        label={t.pointsLabel}
                        value={String(formMaxPoints)}
                        onInput={(e: any) => setFormMaxPoints(Number(e.target.value))}
                        style={{ width: '100%' }}
                      />
                    </div>
                  )}

                  <div className={createModalType === 'MATERIAL' ? 'sm:col-span-2' : ''}>
                    <MdFilledSelect
                      label={t.topicLabel}
                      value={formTopicId}
                      onChange={(e: any) => setFormTopicId(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <MdSelectOption value="">
                        <div slot="headline">{t.chooseTopicPlaceholder}</div>
                      </MdSelectOption>
                      {topics.map((tp) => (
                        <MdSelectOption key={tp.id} value={tp.id}>
                          <div slot="headline">{tp.name}</div>
                        </MdSelectOption>
                      ))}
                    </MdFilledSelect>
                  </div>
                </div>
              )}

              {/* MD3 Date & Time Pickers for Assignments and Questions */}
              {createModalType !== 'TOPIC' && createModalType !== 'MATERIAL' && (
                <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-bold text-[var(--app-title)]">
                      <span className="material-symbols-outlined text-base">schedule</span>
                      <span>{lang === 'vi' ? 'Hạn nộp bài tập' : 'Due Date & Time'}</span>
                    </div>
                    {formDueDate && (
                      <MdTextButton
                        type="button"
                        onClick={() => {
                          setFormDueDate(null);
                          setFormDueTime(null);
                        }}
                      >
                        <span className="material-symbols-outlined text-sm" slot="icon">delete_sweep</span>
                        {lang === 'vi' ? 'Xoá hạn nộp' : 'Clear due'}
                      </MdTextButton>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                        {lang === 'vi' ? 'Ngày hạn nộp' : 'Due Date'}
                      </label>
                      <div className="flex items-center space-x-1">
                        <MdOutlinedButton
                          type="button"
                          onClick={() => {
                            setDatePickerTarget('due');
                            setShowDatePickerModal(true);
                          }}
                          className="flex-1 text-left justify-between"
                        >
                          <span className="truncate">
                            {formDueDate
                              ? formatDate(formDueDate)
                              : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                          </span>
                          <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">calendar_month</span>
                        </MdOutlinedButton>
                        {formDueDate && (
                          <MdIconButton
                            type="button"
                            onClick={() => {
                              setFormDueDate(null);
                              setFormDueTime(null);
                            }}
                            title={lang === 'vi' ? 'Xoá ngày hạn' : 'Clear date'}
                          >
                            <span className="material-symbols-outlined text-[var(--app-icon)] text-base">close</span>
                          </MdIconButton>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                        {lang === 'vi' ? 'Giờ hạn nộp' : 'Due Time'}
                      </label>
                      <div className="flex items-center space-x-1">
                        <MdOutlinedButton
                          type="button"
                          disabled={!formDueDate}
                          onClick={() => {
                            setTimePickerTarget('due');
                            setShowTimePickerModal(true);
                          }}
                          className="flex-1 text-left justify-between"
                        >
                          <span className="truncate">
                            {!formDueDate
                              ? (lang === 'vi' ? 'Chọn ngày trước' : 'Pick date first')
                              : formDueTime
                              ? formatTime(formDueTime)
                              : (lang === 'vi' ? 'Bỏ trống (Không đặt giờ)' : 'Empty (No time)')}
                          </span>
                          <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">schedule</span>
                        </MdOutlinedButton>
                        {formDueDate && formDueTime && (
                          <MdIconButton
                            type="button"
                            onClick={() => setFormDueTime(null)}
                            title={lang === 'vi' ? 'Bỏ trống giờ hạn nộp' : 'Leave time empty'}
                          >
                            <span className="material-symbols-outlined text-[var(--app-icon)] text-base">close</span>
                          </MdIconButton>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Question Specific Formats */}
              {createModalType === 'QUESTION' && (
                <div className="space-y-3 pt-2 border-t border-[var(--app-border)]">
                  <div>
                    <label className="block text-xs font-bold mb-2 text-[var(--app-text-secondary)]">
                      {t.questionTypeLabel}
                    </label>
                    <div className="flex items-center space-x-6">
                      <div
                        className="flex items-center space-x-2 cursor-pointer"
                        onClick={() => setFormQuestionType('SHORT_ANSWER_QUESTION')}
                      >
                        <MdRadio
                          name="qType"
                          checked={formQuestionType === 'SHORT_ANSWER_QUESTION'}
                          onChange={() => setFormQuestionType('SHORT_ANSWER_QUESTION')}
                        />
                        <span className="text-xs font-medium">{t.shortAnswer}</span>
                      </div>
                      <div
                        className="flex items-center space-x-2 cursor-pointer"
                        onClick={() => setFormQuestionType('MULTIPLE_CHOICE_QUESTION')}
                      >
                        <MdRadio
                          name="qType"
                          checked={formQuestionType === 'MULTIPLE_CHOICE_QUESTION'}
                          onChange={() => setFormQuestionType('MULTIPLE_CHOICE_QUESTION')}
                        />
                        <span className="text-xs font-medium">{t.multipleChoice}</span>
                      </div>
                    </div>
                  </div>

                  {formQuestionType === 'MULTIPLE_CHOICE_QUESTION' && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-[var(--app-text-secondary)]">
                        {t.answerChoices}
                      </label>
                      {formChoices.map((choice, idx) => (
                        <div key={idx} className="flex items-center space-x-2">
                          <div className="flex-1">
                            <MdFilledTextField
                              value={choice}
                              onInput={(e: any) => {
                                const updated = [...formChoices];
                                updated[idx] = e.target.value;
                                setFormChoices(updated);
                              }}
                              style={{ width: '100%' }}
                            />
                          </div>
                          {formChoices.length > 2 && (
                            <MdIconButton
                              onClick={() => setFormChoices(formChoices.filter((_, i) => i !== idx))}
                              title="Delete choice"
                            >
                              <span className="material-symbols-outlined text-red-500">close</span>
                            </MdIconButton>
                          )}
                        </div>
                      ))}
                      <MdTextButton
                        onClick={() => setFormChoices([...formChoices, `Option ${formChoices.length + 1}`])}
                      >
                        <span className="material-symbols-outlined" slot="icon">add</span>
                        {t.addChoice}
                      </MdTextButton>
                    </div>
                  )}
                </div>
              )}

              {/* Link Attachment for Quiz & Material */}
              {(createModalType === 'QUIZ' || createModalType === 'MATERIAL') && (
                <div>
                  <MdFilledTextField
                    type="url"
                    label={t.linkAttachmentLabel}
                    value={formLink}
                    onInput={(e: any) => setFormLink(e.target.value)}
                    placeholder="https://docs.google.com/forms/..."
                    style={{ width: '100%' }}
                  />
                </div>
              )}

              {/* Status Selector (Published / Draft / Scheduled) */}
              {createModalType !== 'TOPIC' && (
                <div className="space-y-3 pt-2 border-t border-[var(--app-border)]">
                  <div>
                    <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                      {t.activityStateLabel || (lang === 'vi' ? 'Trạng thái hoạt động' : 'Status')}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormState('PUBLISHED')}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          formState === 'PUBLISHED'
                            ? 'bg-[var(--md-sys-color-primary-container)] border-[var(--app-primary)] text-[var(--app-primary)] font-bold shadow-xs'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container-high)] font-medium'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">send</span>
                        <span className="md-typescale-label-medium truncate max-w-full">{t.statusPublished}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormState('DRAFT')}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          formState === 'DRAFT'
                            ? 'bg-[var(--md-sys-color-primary-container)] border-[var(--app-primary)] text-[var(--app-primary)] font-bold shadow-xs'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container-high)] font-medium'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">edit_document</span>
                        <span className="md-typescale-label-medium truncate max-w-full">{t.statusDraft}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFormState('SCHEDULED');
                          if (!formScheduledDate) {
                            const tomorrow = new Date();
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            setFormScheduledDate({ year: tomorrow.getFullYear(), month: tomorrow.getMonth() + 1, day: tomorrow.getDate() });
                          }
                          if (!formScheduledTime) {
                            setFormScheduledTime({ hours: 8, minutes: 0 });
                          }
                        }}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          formState === 'SCHEDULED'
                            ? 'bg-[var(--md-sys-color-primary-container)] border-[var(--app-primary)] text-[var(--app-primary)] font-bold shadow-xs'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container-high)] font-medium'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">schedule</span>
                        <span className="md-typescale-label-medium truncate max-w-full">{t.statusScheduled}</span>
                      </button>
                    </div>
                  </div>

                  {formState === 'SCHEDULED' && (
                    <div className="p-3.5 rounded-2xl border border-[var(--app-primary)]/30 bg-[var(--app-primary)]/5 space-y-3">
                      <div className="flex items-center space-x-2 text-xs font-bold text-[var(--app-primary)]">
                        <span className="material-symbols-outlined text-base">schedule</span>
                        <span>{t.scheduleDateLabel}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                            {t.scheduleDateLabel}
                          </label>
                          <MdOutlinedButton
                            onClick={() => {
                              setDatePickerTarget('schedule');
                              setShowDatePickerModal(true);
                            }}
                            className="w-full text-left justify-between"
                          >
                            <span className="truncate">
                              {formScheduledDate
                                ? formatDate(formScheduledDate)
                                : (lang === 'vi' ? 'Chọn ngày' : 'Select date')}
                            </span>
                            <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">calendar_month</span>
                          </MdOutlinedButton>
                        </div>

                        <div>
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                            {t.scheduleTimeLabel}
                          </label>
                          <MdOutlinedButton
                            onClick={() => {
                              setTimePickerTarget('schedule');
                              setShowTimePickerModal(true);
                            }}
                            className="w-full text-left justify-between"
                          >
                            <span className="truncate">
                              {formScheduledTime
                                ? formatTime(formScheduledTime)
                                : '08:00'}
                            </span>
                            <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">schedule</span>
                          </MdOutlinedButton>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <MdTextButton type="button" onClick={() => setCreateModalType(null)}>
                  {t.cancel}
                </MdTextButton>
                <MdFilledButton
                  type="submit"
                  onClick={handleCreateSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? t.creating
                    : formState === 'DRAFT'
                    ? (lang === 'vi' ? 'Lưu bản nháp' : 'Save draft')
                    : formState === 'SCHEDULED'
                    ? (lang === 'vi' ? 'Lên lịch' : 'Schedule')
                    : (lang === 'vi' ? 'Giao bài ngay' : 'Assign now')}
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT ACTIVITY */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>edit</span>
                <span>{t.editTitle}</span>
              </h3>
              <MdIconButton onClick={() => setEditingItem(null)}>
                <span className="material-symbols-outlined">close</span>
              </MdIconButton>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <MdFilledTextField
                  label={t.titleLabel}
                  required
                  value={formTitle}
                  onInput={(e: any) => setFormTitle(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              {editingItem.type !== 'topic' && (
                <div>
                  <MdFilledTextField
                    type="textarea"
                    rows={3}
                    label={t.descLabel}
                    value={formDescription}
                    onInput={(e: any) => setFormDescription(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              )}

              {editingItem.type !== 'topic' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {editingItem.type !== 'material' && (
                    <div>
                      <MdFilledTextField
                        type="number"
                        min="0"
                        max="1000"
                        label={t.pointsLabel}
                        value={String(formMaxPoints)}
                        onInput={(e: any) => setFormMaxPoints(Number(e.target.value))}
                        style={{ width: '100%' }}
                      />
                    </div>
                  )}

                  <div className={editingItem.type === 'material' ? 'sm:col-span-2' : ''}>
                    <MdFilledSelect
                      label={t.topicLabel}
                      value={formTopicId}
                      onChange={(e: any) => setFormTopicId(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <MdSelectOption value="">
                        <div slot="headline">{t.chooseTopicPlaceholder}</div>
                      </MdSelectOption>
                      {topics.map((tp) => (
                        <MdSelectOption key={tp.id} value={tp.id}>
                          <div slot="headline">{tp.name}</div>
                        </MdSelectOption>
                      ))}
                    </MdFilledSelect>
                  </div>

                  {/* MD3 Date & Time Pickers for Edit Modal */}
                  {editingItem.type !== 'material' && (
                    <div className="sm:col-span-2 p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 text-xs font-bold text-[var(--app-title)]">
                          <span className="material-symbols-outlined text-base">schedule</span>
                          <span>{lang === 'vi' ? 'Hạn nộp bài tập' : 'Due Date & Time'}</span>
                        </div>
                        {formDueDate && (
                          <MdTextButton
                            type="button"
                            onClick={() => {
                              setFormDueDate(null);
                              setFormDueTime(null);
                            }}
                          >
                            <span className="material-symbols-outlined text-sm" slot="icon">delete_sweep</span>
                            {lang === 'vi' ? 'Xoá hạn nộp' : 'Clear due'}
                          </MdTextButton>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                            {lang === 'vi' ? 'Ngày hạn nộp' : 'Due Date'}
                          </label>
                          <div className="flex items-center space-x-1">
                            <MdOutlinedButton
                              type="button"
                              onClick={() => {
                                setDatePickerTarget('due');
                                setShowDatePickerModal(true);
                              }}
                              className="flex-1 text-left justify-between"
                            >
                              <span className="truncate">
                                {formDueDate
                                  ? formatDate(formDueDate)
                                  : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                              </span>
                              <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">calendar_month</span>
                            </MdOutlinedButton>
                            {formDueDate && (
                              <MdIconButton
                                type="button"
                                onClick={() => {
                                  setFormDueDate(null);
                                  setFormDueTime(null);
                                }}
                                title={lang === 'vi' ? 'Xoá ngày hạn' : 'Clear date'}
                              >
                                <span className="material-symbols-outlined text-[var(--app-icon)] text-base">close</span>
                              </MdIconButton>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                            {lang === 'vi' ? 'Giờ hạn nộp' : 'Due Time'}
                          </label>
                          <div className="flex items-center space-x-1">
                            <MdOutlinedButton
                              type="button"
                              disabled={!formDueDate}
                              onClick={() => {
                                setTimePickerTarget('due');
                                setShowTimePickerModal(true);
                              }}
                              className="flex-1 text-left justify-between"
                            >
                              <span className="truncate">
                                {!formDueDate
                                  ? (lang === 'vi' ? 'Chọn ngày trước' : 'Pick date first')
                                  : formDueTime
                                  ? formatTime(formDueTime)
                                  : (lang === 'vi' ? 'Bỏ trống (Không đặt giờ)' : 'Empty (No time)')}
                              </span>
                              <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">schedule</span>
                            </MdOutlinedButton>
                            {formDueDate && formDueTime && (
                              <MdIconButton
                                type="button"
                                onClick={() => setFormDueTime(null)}
                                title={lang === 'vi' ? 'Bỏ trống giờ hạn nộp' : 'Leave time empty'}
                              >
                                <span className="material-symbols-outlined text-[var(--app-icon)] text-base">close</span>
                              </MdIconButton>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Status Selector for Edit Modal */}
              {editingItem.type !== 'topic' && (
                <div className="space-y-3 pt-2 border-t border-[var(--app-border)]">
                  <div>
                    <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                      {t.activityStateLabel || (lang === 'vi' ? 'Trạng thái hoạt động' : 'Status')}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormState('PUBLISHED')}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          formState === 'PUBLISHED'
                            ? 'bg-[var(--md-sys-color-primary-container)] border-[var(--app-primary)] text-[var(--app-primary)] font-bold shadow-xs'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container-high)] font-medium'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">send</span>
                        <span className="md-typescale-label-medium truncate max-w-full">{t.statusPublished}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormState('DRAFT')}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          formState === 'DRAFT'
                            ? 'bg-[var(--md-sys-color-primary-container)] border-[var(--app-primary)] text-[var(--app-primary)] font-bold shadow-xs'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container-high)] font-medium'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">edit_document</span>
                        <span className="md-typescale-label-medium truncate max-w-full">{t.statusDraft}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFormState('SCHEDULED');
                          if (!formScheduledDate) {
                            const tomorrow = new Date();
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            setFormScheduledDate({ year: tomorrow.getFullYear(), month: tomorrow.getMonth() + 1, day: tomorrow.getDate() });
                          }
                          if (!formScheduledTime) {
                            setFormScheduledTime({ hours: 8, minutes: 0 });
                          }
                        }}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          formState === 'SCHEDULED'
                            ? 'bg-[var(--md-sys-color-primary-container)] border-[var(--app-primary)] text-[var(--app-primary)] font-bold shadow-xs'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container-high)] font-medium'
                        }`}
                      >
                        <span className="material-symbols-outlined text-xl">schedule</span>
                        <span className="md-typescale-label-medium truncate max-w-full">{t.statusScheduled}</span>
                      </button>
                    </div>
                  </div>

                  {formState === 'SCHEDULED' && (
                    <div className="p-3.5 rounded-2xl border border-[var(--app-primary)]/30 bg-[var(--app-primary)]/5 space-y-3">
                      <div className="flex items-center space-x-2 text-xs font-bold text-[var(--app-primary)]">
                        <span className="material-symbols-outlined text-base">schedule</span>
                        <span>{t.scheduleDateLabel}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                            {t.scheduleDateLabel}
                          </label>
                          <MdOutlinedButton
                            onClick={() => {
                              setDatePickerTarget('schedule');
                              setShowDatePickerModal(true);
                            }}
                            className="w-full text-left justify-between"
                          >
                            <span className="truncate">
                              {formScheduledDate
                                ? `${formScheduledDate.day}/${formScheduledDate.month}/${formScheduledDate.year}`
                                : (lang === 'vi' ? 'Chọn ngày' : 'Select date')}
                            </span>
                            <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">calendar_month</span>
                          </MdOutlinedButton>
                        </div>

                        <div>
                          <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                            {t.scheduleTimeLabel}
                          </label>
                          <MdOutlinedButton
                            onClick={() => {
                              setTimePickerTarget('schedule');
                              setShowTimePickerModal(true);
                            }}
                            className="w-full text-left justify-between"
                          >
                            <span className="truncate">
                              {formScheduledTime
                                ? `${String(formScheduledTime.hours).padStart(2, '0')}:${String(formScheduledTime.minutes).padStart(2, '0')}`
                                : '08:00'}
                            </span>
                            <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">schedule</span>
                          </MdOutlinedButton>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <MdTextButton type="button" onClick={() => setEditingItem(null)}>
                  {t.cancel}
                </MdTextButton>
                <MdFilledButton
                  type="submit"
                  onClick={handleEditSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t.saving : t.saveChanges}
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MD3 CONFIRMATION DIALOG */}
      <MdDialog
        open={Boolean(confirmDialog && confirmDialog.open)}
        onClose={() => setConfirmDialog(null)}
      >
        {activeConfirm && (
          <>
            <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
              <span className="material-symbols-outlined text-red-500">warning</span>
              <span>{activeConfirm.title}</span>
            </div>
            <div slot="content" className="text-sm text-[var(--app-text-primary)] py-2">
              {activeConfirm.message}
            </div>
            <div slot="actions" className="flex items-center space-x-2">
              <MdTextButton onClick={() => setConfirmDialog(null)}>
                {t.cancel}
              </MdTextButton>
              <MdFilledButton
                onClick={() => {
                  const action = activeConfirm.onConfirm;
                  setConfirmDialog(null);
                  action();
                }}
                style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
              >
                <span className="material-symbols-outlined" slot="icon">delete</span>
                {t.delete}
              </MdFilledButton>
            </div>
          </>
        )}
      </MdDialog>

      {/* MD3 INVITE DIALOG (TEACHER & STUDENT) */}
      <MdDialog
        open={Boolean(inviteModalRole)}
        onClose={() => {
          if (!isInviting) {
            setInviteModalRole(null);
            setInviteEmail('');
          }
        }}
      >
        <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
          <span className="material-symbols-outlined text-[var(--app-primary)]">
            {activeInviteRole === 'TEACHER' ? 'person_add' : 'group_add'}
          </span>
          <span>
            {activeInviteRole === 'TEACHER' ? t.inviteTeacherDialogTitle : t.inviteStudentDialogTitle}
          </span>
        </div>

        <div slot="content" className="py-2 space-y-4 min-w-[280px] sm:min-w-[420px]">
          {/* Context info for teacher / student */}
          <p className="text-xs text-[var(--app-text-secondary)]">
            {activeInviteRole === 'TEACHER' ? t.inviteTeacherDesc : t.inviteStudentDesc}
          </p>

          {/* Student: Show invite link with copy button */}
          {activeInviteRole === 'STUDENT' && selectedCourse?.enrollmentCode && (
            <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--app-title)]">
                  {t.inviteLink}
                </span>
                <MdTextButton
                  onClick={() => {
                    const link = `https://classroom.google.com/c/${selectedCourse.id}?cjc=${selectedCourse.enrollmentCode}`;
                    handleCopyInviteLink(link);
                    showSnackbar(t.inviteLinkCopied, 'success');
                  }}
                >
                  <span className="material-symbols-outlined mr-1 text-sm" slot="icon">
                    {linkCopied ? 'check' : 'content_copy'}
                  </span>
                  {linkCopied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : t.copyInviteLink}
                </MdTextButton>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--app-card-bg)] border border-[var(--app-border)] font-mono text-xs text-[var(--app-text-primary)] break-all select-all">
                {`https://classroom.google.com/c/${selectedCourse.id}?cjc=${selectedCourse.enrollmentCode}`}
              </div>
            </div>
          )}

          {/* Email input field */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendInvitation();
            }}
            id="invite-dialog-form"
            className="space-y-3"
          >
            <MdFilledTextField
              label={activeInviteRole === 'TEACHER' ? t.teacherEmailPlaceholder : t.studentEmailPlaceholder}
              type="email"
              value={inviteEmail}
              onInput={(e: any) => setInviteEmail(e.target.value)}
              className="w-full block"
              disabled={isInviting}
              required
            >
              <span className="material-symbols-outlined" slot="leading-icon">mail</span>
            </MdFilledTextField>
          </form>
        </div>

        <div slot="actions" className="flex items-center space-x-2">
          <MdTextButton
            onClick={() => {
              setInviteModalRole(null);
              setInviteEmail('');
            }}
            disabled={isInviting}
          >
            {t.cancel}
          </MdTextButton>
          <MdFilledButton
            onClick={handleSendInvitation}
            disabled={isInviting || !inviteEmail.trim() || !inviteEmail.includes('@')}
            style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
          >
            {isInviting ? (
              <>
                <MdCircularProgress indeterminate className="w-4 h-4 mr-2" />
                {t.inviting}
              </>
            ) : (
              <>
                <span className="material-symbols-outlined" slot="icon">send</span>
                {t.inviteBtn}
              </>
            )}
          </MdFilledButton>
        </div>
      </MdDialog>

      {/* MODAL 4: MD3 DATE PICKER */}
      {showDatePickerModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          style={{ zIndex: 200 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDatePickerModal(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <MdDatePicker
              value={datePickerTarget === 'due' ? formDueDate : formScheduledDate}
              onChange={(val) => {
                if (datePickerTarget === 'due') {
                  setFormDueDate(val);
                } else {
                  setFormScheduledDate(val);
                }
                setShowDatePickerModal(false);
              }}
              onClose={() => setShowDatePickerModal(false)}
              title={datePickerTarget === 'due'
                ? (lang === 'vi' ? 'Chọn ngày hạn nộp' : 'Select due date')
                : (lang === 'vi' ? 'Chọn ngày lên lịch đăng' : 'Select scheduled date')}
              lang={lang}
            />
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 5: MD3 TIME PICKER (DIAL) */}
      {showTimePickerModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          style={{ zIndex: 200 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTimePickerModal(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <MdTimePicker
              value={timePickerTarget === 'due' ? formDueTime : formScheduledTime}
              onChange={(val) => {
                if (timePickerTarget === 'due') {
                  setFormDueTime(val);
                } else {
                  setFormScheduledTime(val);
                }
                setShowTimePickerModal(false);
              }}
              onClose={() => setShowTimePickerModal(false)}
              title={timePickerTarget === 'due'
                ? (lang === 'vi' ? 'Chọn giờ hạn nộp' : 'Select due time')
                : (lang === 'vi' ? 'Chọn giờ lên lịch đăng' : 'Select scheduled time')}
              lang={lang}
            />
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: CREATE ACTIVITY (2 GROUPS: Google Classroom & Vietnamese with Ryan) */}
      <MdDialog
        open={showCreateActivityDialog}
        onClose={() => setShowCreateActivityDialog(false)}
        className="w-full max-w-2xl"
      >
        <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
          <span className="material-symbols-outlined text-[var(--app-primary)]">add_circle</span>
          <span className="font-bold">{lang === 'vi' ? 'Tạo hoạt động mới' : 'Create New Activity'}</span>
        </div>

        <div slot="content" className="space-y-6 py-2">
          {/* GROUP 1: GOOGLE CLASSROOM */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 pb-1 border-b border-[var(--app-border)]">
              <span className="material-symbols-outlined text-lg text-emerald-600 dark:text-emerald-400">school</span>
              <h4 className="md-typescale-title-small font-bold text-[var(--app-text-primary)]">
                Google Classroom
              </h4>
            </div>

            <MdList className="rounded-2xl border border-[var(--app-border)] overflow-hidden bg-[var(--app-card-bg)]">
              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  openCreateModal('ASSIGNMENT');
                }}
              >
                <div slot="start" className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">assignment</span>
                </div>
                <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">{t.assignment}</div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">{lang === 'vi' ? 'Giao bài tập chấm điểm' : 'Graded assignment'}</div>
              </MdListItem>

              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  openCreateModal('QUIZ');
                }}
              >
                <div slot="start" className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">quiz</span>
                </div>
                <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">{t.quizAssignment}</div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">{lang === 'vi' ? 'Bài tập trắc nghiệm Google Form' : 'Google Form quiz'}</div>
              </MdListItem>

              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  openCreateModal('QUESTION');
                }}
              >
                <div slot="start" className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">help</span>
                </div>
                <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">{t.question}</div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">{lang === 'vi' ? 'Đặt câu hỏi thảo luận' : 'Discussion question'}</div>
              </MdListItem>

              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  openCreateModal('MATERIAL');
                }}
              >
                <div slot="start" className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">bookmark</span>
                </div>
                <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">{t.material}</div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">{lang === 'vi' ? 'Tài liệu học tập' : 'Study materials'}</div>
              </MdListItem>

              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  openCreateModal('REUSE');
                }}
              >
                <div slot="start" className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">repeat</span>
                </div>
                <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">{t.reusePost}</div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">{lang === 'vi' ? 'Sử dụng lại bài đăng cũ' : 'Reuse previous post'}</div>
              </MdListItem>

              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  openCreateModal('TOPIC');
                }}
              >
                <div slot="start" className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">topic</span>
                </div>
                <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">{t.topic}</div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">{lang === 'vi' ? 'Tạo chủ đề phân loại' : 'Organize with topic'}</div>
              </MdListItem>
              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  setShowCreateQuizModal(true);
                }}
              >
                <div slot="start" className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">quiz</span>
                </div>
                <div slot="headline" className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                  <span>{lang === 'vi' ? 'Bài kiểm tra (Quiz)' : 'Quiz Activity'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                    Module
                  </span>
                </div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? 'Tạo bài kiểm tra nhiều phần (Parts) từ Ngân hàng câu hỏi (15 loại), chấm AI Gemini và chuẩn hóa EduCAT IRT.'
                    : 'Create multi-part quizzes from Question Bank, AI Gemini grading, and EduCAT IRT parameters.'}
                </div>
                <span slot="end" className="material-symbols-outlined text-[var(--app-primary)]">
                  arrow_forward
                </span>
              </MdListItem>
            </MdList>
          </div>

          {/* GROUP 2: VIETNAMESE WITH RYAN */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 pb-1 border-b border-[var(--app-border)]">
              <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">stars</span>
              <h4 className="md-typescale-title-small font-bold text-[var(--app-title)]">
                Vietnamese with Ryan
              </h4>
            </div>

            <MdList className="rounded-2xl border-2 border-[var(--app-primary)]/40 overflow-hidden bg-[var(--app-card-bg)]">
              <MdListItem
                type="button"
                onClick={handleCreateAttendanceActivity}
              >
                <div slot="start" className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">fact_check</span>
                </div>
                <div slot="headline" className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                  <span>{lang === 'vi' ? 'Điểm danh' : 'Attendance'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                    Module
                  </span>
                </div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)]">
                  {lang === 'vi'
                    ? 'Theo dõi chuyên cần theo % số buổi học (thang 100), lịch học Google Calendar và quản lý học phí.'
                    : 'Track % attendance on 100-pt scale, sync Google Calendar and manage tuition.'}
                </div>
                <span slot="end" className="material-symbols-outlined text-[var(--app-primary)]">
                  arrow_forward
                </span>
              </MdListItem>

              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  setShowCreateFlashcardMaterialModal(true);
                }}
              >
                <div slot="start" className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-[var(--app-title)] flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">style</span>
                </div>
                <div slot="headline" className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                  <span>{lang === 'vi' ? 'Sổ tay Flashcards' : 'Flashcards'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-[var(--app-title)] border border-amber-500/20">
                    Module
                  </span>
                </div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? 'Tài liệu luyện tập từ vựng kèm hình ảnh, phát âm 3 miền và chu kỳ Spaced Repetition.'
                    : 'Vocabulary flashcard material with 3 regional audios and Spaced Repetition.'}
                </div>
                <span slot="end" className="material-symbols-outlined text-[var(--app-title)]">
                  arrow_forward
                </span>
              </MdListItem>
              <MdDivider />

              <MdListItem
                type="button"
                onClick={() => {
                  setShowCreateActivityDialog(false);
                  setShowCreateQuizModal(true);
                }}
              >
                <div slot="start" className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">quiz</span>
                </div>
                <div slot="headline" className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                  <span>{lang === 'vi' ? 'Bài kiểm tra (Quiz)' : 'Quiz Activity'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-[var(--app-primary)] border border-red-500/20">
                    Module
                  </span>
                </div>
                <div slot="supporting-text" className="text-xs text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? 'Tạo bài kiểm tra nhiều phần (Parts) từ Ngân hàng câu hỏi (15 loại), chấm AI Gemini và chuẩn hóa EduCAT IRT.'
                    : 'Create multi-part quizzes from Question Bank, AI Gemini grading, and EduCAT IRT parameters.'}
                </div>
                <span slot="end" className="material-symbols-outlined text-[var(--app-primary)]">
                  arrow_forward
                </span>
              </MdListItem>
            </MdList>
          </div>
        </div>

        <div slot="actions" className="flex items-center space-x-2">
          <MdTextButton onClick={() => setShowCreateActivityDialog(false)}>
            {t.cancel}
          </MdTextButton>
        </div>
      </MdDialog>

      {/* MODAL: DISPLAY CLASS CODE (ENLARGED) */}
      {showDisplayCodeModal && selectedCourse && (
        <MdDialog
          open={showDisplayCodeModal}
          onClose={() => setShowDisplayCodeModal(false)}
          zIndex={130}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined">crop_free</span>
            <span className="md-typescale-title-large font-bold">
              {lang === 'vi' ? 'Hiển thị mã lớp' : 'Display class code'}
            </span>
          </div>

          <div slot="content" className="py-6 flex flex-col items-center justify-center text-center space-y-4">
            <p className="text-sm font-semibold text-[var(--app-text-secondary)]">
              {selectedCourse.name} {selectedCourse.section ? `• ${selectedCourse.section}` : ''}
            </p>

            <div className="p-6 sm:p-8 rounded-3xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] shadow-inner w-full max-w-sm flex items-center justify-center">
              <span className="font-sans font-bold text-4xl sm:text-5xl tracking-widest text-[var(--app-text-primary)] select-all">
                {selectedCourse.enrollmentCode || '—'}
              </span>
            </div>

            <p className="text-xs text-[var(--app-text-secondary)]">
              {lang === 'vi' ? 'Học sinh nhập mã này tại Google Classroom để tham gia lớp' : 'Students enter this code in Google Classroom to join'}
            </p>
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdOutlinedButton
              onClick={() => {
                handleCopyInviteLink(`https://classroom.google.com/c/${selectedCourse.id}?cjc=${selectedCourse.enrollmentCode}`);
              }}
            >
              <span className="material-symbols-outlined" slot="icon">link</span>
              <span>{lang === 'vi' ? 'Sao chép liên kết' : 'Copy link'}</span>
            </MdOutlinedButton>

            <MdFilledButton
              onClick={() => {
                handleCopyCode(selectedCourse.enrollmentCode || '');
              }}
              style={{ backgroundColor: activeCourseColor, color: isLightColor(activeCourseColor) ? '#000000' : '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">content_copy</span>
              <span>{codeCopied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : (lang === 'vi' ? 'Sao chép mã' : 'Copy code')}</span>
            </MdFilledButton>

            <MdTextButton onClick={() => setShowDisplayCodeModal(false)}>
              {lang === 'vi' ? 'Đóng' : 'Close'}
            </MdTextButton>
          </div>
        </MdDialog>
      )}

      {/* MODAL: RENAME DRIVE FILE/FOLDER */}
      {renameTargetFile && (
        <MdDialog
          open={Boolean(renameTargetFile)}
          onClose={() => setRenameTargetFile(null)}
          zIndex={130}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined">edit</span>
            <span>{renameTargetFile.isFolder ? (lang === 'vi' ? 'Đổi tên thư mục' : 'Rename folder') : (lang === 'vi' ? 'Đổi tên tệp' : 'Rename file')}</span>
          </div>

          <div slot="content" className="py-4">
            <MdFilledTextField
              label={lang === 'vi' ? 'Tên mới' : 'New name'}
              value={newFileName}
              onInput={(e: any) => setNewFileName(e.target.value)}
              className="w-full"
              autoFocus
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setRenameTargetFile(null)}>
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton
              onClick={handleRenameDriveFile}
              disabled={isRenamingFile || !newFileName.trim() || newFileName.trim() === renameTargetFile.name}
              style={{ backgroundColor: activeCourseColor, color: isLightColor(activeCourseColor) ? '#000000' : '#ffffff' }}
            >
              <span>{isRenamingFile ? (lang === 'vi' ? 'Đang đổi...' : 'Renaming...') : (lang === 'vi' ? 'Lưu' : 'Save')}</span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* ATTENDANCE WORKSPACE MODAL */}
      {selectedCourse && (
        <AttendanceWorkspaceModal
          isOpen={showAttendanceWorkspace}
          onClose={handleCloseAttendanceWorkspace}
          courseId={selectedCourse.id}
          courseTitle={selectedCourse.name}
          courseSection={selectedCourse.section}
          isStudent={isStudent}
          initialTab={
            searchParams.get('attendanceTab') !== null
              ? Number(searchParams.get('attendanceTab'))
              : undefined
          }
          initialSessionId={searchParams.get('session') || null}
          onTabChange={(tab) => {
            updateUrl({ attendance: 'true', attendanceTab: String(tab) });
          }}
          onSessionChange={(sessId) => {
            updateUrl({ attendance: 'true', session: sessId });
          }}
        />
      )}

      {/* CREATE ATTENDANCE ACTIVITY MODAL */}
      {selectedCourse && showCreateAttendanceModal && (
        <CreateAttendanceActivityModal
          isOpen={showCreateAttendanceModal}
          onClose={() => setShowCreateAttendanceModal(false)}
          courseId={selectedCourse.id}
          courseTitle={selectedCourse.name}
          classroomTopics={topics}
          onSuccess={async () => {
            if (selectedCourse) {
              await Promise.all([
                loadCoursework(selectedCourse.id),
                loadExtensionActivities(selectedCourse.id),
              ]);
            }
            setShowAttendanceWorkspace(true);
          }}
        />
      )}

      {/* CREATE FLASHCARD MATERIAL MODAL */}
      {selectedCourse && showCreateFlashcardMaterialModal && (
        <CreateFlashcardMaterialModal
          isOpen={showCreateFlashcardMaterialModal}
          onClose={() => setShowCreateFlashcardMaterialModal(false)}
          courseId={selectedCourse.id}
          courseTitle={selectedCourse.name}
          classroomTopics={topics}
          onSuccess={(createdMaterialId: string, title: string) => {
            loadMaterials(selectedCourse.id);
            loadCoursework(selectedCourse.id);
            loadExtensionActivities(selectedCourse.id);
            handleOpenFlashcardWorkspace(createdMaterialId, title);
          }}
        />
      )}

      {/* CREATE QUIZ ACTIVITY MODAL */}
      {selectedCourse && showCreateQuizModal && (
        <CreateQuizActivityModal
          isOpen={showCreateQuizModal}
          onClose={() => setShowCreateQuizModal(false)}
          courseId={selectedCourse.id}
          onSuccess={() => {
            if (selectedCourse) {
              loadCoursework(selectedCourse.id);
              loadExtensionActivities(selectedCourse.id);
            }
          }}
        />
      )}

      {/* FLASHCARD WORKSPACE MODAL */}
      {selectedCourse && Boolean(activeFlashcardActivity) && (
        <FlashcardWorkspaceModal
          isOpen={showFlashcardWorkspace}
          onClose={handleCloseFlashcardWorkspace}
          courseId={selectedCourse.id}
          courseTitle={selectedCourse.name}
          courseSection={selectedCourse.section}
          activityId={activeFlashcardActivity?.id || ''}
          activityTitle={activeFlashcardActivity?.title || 'Flashcards'}
          isStudent={isStudent}
        />
      )}

      {/* AI GRADING MODAL */}
      {aiGradingSub && selectedWorkForGrading && (
        <AiGradingModal
          isOpen={Boolean(aiGradingSub)}
          onClose={() => setAiGradingSub(null)}
          onApplyGrade={(grade) => {
            setGradeInputs((prev) => ({ ...prev, [aiGradingSub.id]: String(grade) }));
          }}
          assignmentTitle={selectedWorkForGrading.title}
          assignmentDescription={selectedWorkForGrading.description || ''}
          maxPoints={selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0 ? selectedWorkForGrading.maxPoints : 10}
          studentName={aiGradingSub.studentName || 'Học sinh'}
          initialContent=""
        />
      )}
    </div>
  );
}

export default function ClassesPage() {
  return (
    <Suspense fallback={<MdContainedLoading label="Đang tải lớp học..." fullPage />}>
      <ClassesContent />
    </Suspense>
  );
}
