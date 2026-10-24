'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
} from '@/components/md3';
import { isLightColor } from '@/lib/color';
import MdContainedLoading from '@/components/md3/MdContainedLoading';
import MdDatePicker, { DatePickerValue } from '@/components/md3/MdDatePicker';
import MdTimePicker, { TimePickerValue } from '@/components/md3/MdTimePicker';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';
import GoogleMeetIcon from '@/components/GoogleMeetIcon';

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

export default function ClassesPage() {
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
  } = useApp();

  const isStudent = authStatus.user?.role === 'student';

  // Active Tab Index: 0 Stream, 1 Classwork, 2 People, 3 Grades, 4 Calendar, 5 Drive, 6 Settings
  const [activeTabIndex, setActiveTabIndex] = useState(0);

  // Classroom Data States
  const [topics, setTopics] = useState<ClassroomTopic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);

  const [coursework, setCoursework] = useState<ClassroomCourseWork[]>([]);
  const [loadingCoursework, setLoadingCoursework] = useState(false);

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
  const [showTopicFilterMenu, setShowTopicFilterMenu] = useState(false);
  const [collapsedTopics, setCollapsedTopics] = useState<{ [topicId: string]: boolean }>({});
  const [expandedActivityIds, setExpandedActivityIds] = useState<{ [id: string]: boolean }>({});
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);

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

  // Google Meet URL derived strictly from room field if it contains a meet link
  const meetUrl = useMemo(() => {
    if (!selectedCourse?.room) return null;
    const roomText = selectedCourse.room.trim();
    if (roomText.toLowerCase().includes('meet.google.com')) {
      return roomText.startsWith('http') ? roomText : `https://${roomText}`;
    }
    return null;
  }, [selectedCourse]);

  // When selected course changes, reload its data
  useEffect(() => {
    if (selectedCourse) {
      setSelectedTopicFilter('ALL');
      setSettingsName(selectedCourse.name || '');
      setSettingsSection(selectedCourse.section || '');
      setSettingsSubject(selectedCourse.descriptionHeading || '');
      setSettingsRoom(selectedCourse.room || '');
      setSettingsDescription(selectedCourse.description || '');

      const currentLvl = courseLevels[selectedCourse.id] || selectedCourse.descriptionHeading || '';
      setSelectedLevelOption(currentLvl);
      setCustomLevelText(currentLvl);

      loadTopics(selectedCourse.id);
      loadCoursework(selectedCourse.id);
      loadMaterials(selectedCourse.id);
      loadStudents(selectedCourse.id);
      loadTeachers(selectedCourse.id);
      loadAnnouncements(selectedCourse.id);
      if (selectedCourse.teacherFolder?.id) {
        loadDriveFiles(selectedCourse.id, selectedCourse.teacherFolder.id);
      } else {
        setDriveFiles([]);
      }
      setSelectedWorkForGrading(null);
      setSubmissions([]);
      setLastSyncResult(null);
    }
  }, [selectedCourse]);

  // 1. Select a Course & Load Live Details
  async function selectCourse(course: ClassroomCourse) {
    setSelectedCourse(course);
    setActiveTabIndex(0);
    try {
      const res = await fetch(`/api/classroom/courses/${course.id}`);
      const data = await res.json();
      if (data?.course) {
        setSelectedCourse(data.course);
      }
    } catch (_) {}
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

  // 3. Load Coursework (Fixed: uses data.coursework)
  async function loadCoursework(courseId: string) {
    setLoadingCoursework(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Failed to load coursework');
      const loadedCoursework: ClassroomCourseWork[] = data.coursework || [];
      setCoursework(loadedCoursework);
      if (loadedCoursework.length > 0 && !selectedWorkForGrading) {
        const gradableWork = loadedCoursework.find((w) => w.state === 'PUBLISHED') || loadedCoursework[0];
        selectWorkForGrading(courseId, gradableWork);
      }
    } catch (err: any) {
      console.warn('Failed to load coursework:', err);
    } finally {
      setLoadingCoursework(false);
    }
  }

  // 4. Load Materials (Fixed: uses data.materials)
  async function loadMaterials(courseId: string) {
    setLoadingMaterials(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/materials`);
      const data = await res.json();
      if (data.needReauth) setNeedReauth(true);
      if (res.ok && data.materials) {
        setMaterials(data.materials || []);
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

  // 8. Post Announcement (Stream)
  async function handlePostAnnouncement(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const textToPost = (announcementText || announcementRef.current?.value || '').trim();
    if (!textToPost) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập nội dung thông báo' : 'Please enter announcement content', 'error');
      return;
    }
    if (!selectedCourse) return;
    setIsPostingAnnouncement(true);
    setStreamPostError(null);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToPost }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Failed to post announcement');
      setAnnouncementText('');
      if (announcementRef.current) announcementRef.current.value = '';
      await loadAnnouncements(selectedCourse.id);
    } catch (err: any) {
      setStreamPostError(err.message);
    } finally {
      setIsPostingAnnouncement(false);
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

  // 10. Select Coursework for Grading
  async function selectWorkForGrading(courseId: string, work: ClassroomCourseWork) {
    setSelectedWorkForGrading(work);
    setLoadingSubmissions(true);
    setLastSyncResult(null);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework/${work.id}/submissions`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Failed to load submissions');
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
    } catch (err) {
      console.warn('Failed to load submissions:', err);
    } finally {
      setLoadingSubmissions(false);
    }
  }

  // 11. Sync Grade Runner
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

    setSyncingMap((prev) => ({ ...prev, [submission.id]: true }));
    setLastSyncResult(null);

    try {
      const isReturn = returnToStudent[submission.id] || false;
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
        timestamp: new Date().toLocaleTimeString(),
      });
      selectWorkForGrading(selectedCourse.id, selectedWorkForGrading);
    } catch (err: any) {
      setLastSyncResult({
        submissionId: submission.id,
        success: false,
        message: err.message || t.syncFailed,
        timestamp: new Date().toLocaleTimeString(),
      });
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
    const map: { [key: string]: ClassroomCourseWork[] } = {};
    coursework.forEach((w) => {
      if (w.dueDate?.year && w.dueDate?.month && w.dueDate?.day) {
        const key = `${w.dueDate.year}-${w.dueDate.month}-${w.dueDate.day}`;
        if (!map[key]) map[key] = [];
        map[key].push(w);
      }
    });
    return map;
  }, [coursework]);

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

  // 14. Modals and CRUD
  function openCreateModal(type: ActivityType) {
    setShowCreateMenu(false);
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

    setIsSubmitting(true);
    try {
      if (createModalType === 'TOPIC') {
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/topics`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: formTitle }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create topic');
        await loadTopics(selectedCourse.id);
        showSnackbar(lang === 'vi' ? 'Đã tạo chủ đề thành công' : 'Topic created successfully', 'success');
      } else if (createModalType === 'MATERIAL') {
        const scheduledTime = formState === 'SCHEDULED' ? getScheduledTimeISO(formScheduledDate, formScheduledTime) : undefined;
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/materials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            description: formDescription,
            topicId: formTopicId || undefined,
            link: formLink || undefined,
            state: formState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create material');
        await loadMaterials(selectedCourse.id);
        showSnackbar(lang === 'vi' ? 'Đã lưu tài liệu thành công' : 'Material saved successfully', 'success');
      } else {
        const workType = createModalType === 'QUESTION' ? formQuestionType : 'ASSIGNMENT';
        const scheduledTime = formState === 'SCHEDULED' ? getScheduledTimeISO(formScheduledDate, formScheduledTime) : undefined;
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            description: formDescription,
            maxPoints: formMaxPoints,
            workType,
            topicId: formTopicId || undefined,
            choices: formQuestionType === 'MULTIPLE_CHOICE_QUESTION' ? formChoices : undefined,
            link: formLink || undefined,
            dueDate: formDueDate ? { year: formDueDate.year, month: formDueDate.month, day: formDueDate.day } : undefined,
            dueTime: formDueTime ? { hours: formDueTime.hours, minutes: formDueTime.minutes } : undefined,
            state: formState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create activity');
        await loadCoursework(selectedCourse.id);
        showSnackbar(lang === 'vi' ? 'Đã lưu hoạt động thành công' : 'Activity saved successfully', 'success');
      }

      setCreateModalType(null);
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  function openEditModal(type: 'coursework' | 'material' | 'topic', item: any) {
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
        setFormDueDate(item.dueDate || null);
        setFormDueTime(item.dueTime ? { hours: item.dueTime.hours ?? 23, minutes: item.dueTime.minutes ?? 59 } : null);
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

    setIsSubmitting(true);
    try {
      if (editingItem.type === 'topic') {
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/topics/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: formTitle }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update topic');
        await loadTopics(selectedCourse.id);
      } else if (editingItem.type === 'material') {
        const scheduledTime = formState === 'SCHEDULED' ? getScheduledTimeISO(formScheduledDate, formScheduledTime) : null;
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/materials/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            description: formDescription,
            topicId: formTopicId || null,
            state: formState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update material');
        await loadMaterials(selectedCourse.id);
      } else {
        const scheduledTime = formState === 'SCHEDULED' ? getScheduledTimeISO(formScheduledDate, formScheduledTime) : null;
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            description: formDescription,
            maxPoints: formMaxPoints,
            topicId: formTopicId || null,
            dueDate: formDueDate || undefined,
            dueTime: formDueDate ? (formDueTime || { hours: 23, minutes: 59 }) : undefined,
            state: formState,
            scheduledTime,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update coursework');
        await loadCoursework(selectedCourse.id);
      }

      setEditingItem(null);
      showSnackbar(lang === 'vi' ? 'Đã cập nhật thay đổi thành công' : 'Updated successfully', 'success');
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePublishNow(type: 'coursework' | 'material', item: any) {
    if (!selectedCourse) return;
    setIsSubmitting(true);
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
      if (type === 'material') {
        await loadMaterials(selectedCourse.id);
      } else {
        await loadCoursework(selectedCourse.id);
      }
      showSnackbar(lang === 'vi' ? 'Đã giao bài thành công' : 'Published successfully', 'success');
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleDelete(type: 'coursework' | 'material' | 'topic', id: string, name: string) {
    if (!selectedCourse) return;
    setConfirmDialog({
      open: true,
      title: t.confirmDelete,
      message: `"${name}"`,
      onConfirm: async () => {
        setDeletingId(id);
        try {
          let endpoint = '';
          if (type === 'topic') endpoint = `/api/classroom/courses/${selectedCourse.id}/topics/${id}`;
          else if (type === 'material') endpoint = `/api/classroom/courses/${selectedCourse.id}/materials/${id}`;
          else endpoint = `/api/classroom/courses/${selectedCourse.id}/coursework/${id}`;

          const res = await fetch(endpoint, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.details || data.error || 'Failed to delete');

          showSnackbar(lang === 'vi' ? 'Đã xoá thành công' : 'Deleted successfully', 'success');
          if (type === 'topic') await loadTopics(selectedCourse.id);
          else if (type === 'material') await loadMaterials(selectedCourse.id);
          else await loadCoursework(selectedCourse.id);
        } catch (err: any) {
          showSnackbar(err.message, 'error');
        } finally {
          setDeletingId(null);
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

  // Google Classroom exact order: newest creation/update/scheduled first
  function getOrderedActivities(acts: UnifiedActivity[]): UnifiedActivity[] {
    return [...acts].sort((a, b) => {
      const itemA = a.item as any;
      const itemB = b.item as any;
      const timeA = itemA.scheduledTime
        ? new Date(itemA.scheduledTime).getTime()
        : (a.updateTime || a.creationTime) ? new Date(a.updateTime || a.creationTime!).getTime() : 0;
      const timeB = itemB.scheduledTime
        ? new Date(itemB.scheduledTime).getTime()
        : (b.updateTime || b.creationTime) ? new Date(b.updateTime || b.creationTime!).getTime() : 0;
      return timeB - timeA;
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
    return getOrderedActivities(unassigned);
  }, [filteredActivities, knownTopicIds]);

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
        const d = new Date(item.scheduledTime);
        const dateStr = d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
          day: 'numeric',
          month: 'short',
        });
        const timeStr = d.toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        return lang === 'vi' ? `Đã lên lịch: ${dateStr}, ${timeStr}` : `Scheduled: ${dateStr}, ${timeStr}`;
      }
      return lang === 'vi' ? 'Đã lên lịch' : 'Scheduled';
    }

    // 2. Draft activity
    if (item.state === 'DRAFT') {
      if (item.updateTime) {
        const d = new Date(item.updateTime);
        const dateStr = d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
          day: 'numeric',
          month: 'short',
        });
        return lang === 'vi' ? `Bản nháp (lưu ${dateStr})` : `Draft (saved ${dateStr})`;
      }
      return lang === 'vi' ? 'Bản nháp' : 'Draft';
    }

    // 3. Due date (coursework)
    if (item.dueDate) {
      const d = item.dueDate;
      const dateStr = `${d.day}/${d.month}/${d.year}`;
      const timeStr = item.dueTime?.hours !== undefined
        ? ` ${String(item.dueTime.hours).padStart(2, '0')}:${String(item.dueTime.minutes || 0).padStart(2, '0')}`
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
      return `${prefix} ${lang === 'vi' ? 'hôm nay' : 'Today'}`;
    }
    if (isYesterday) {
      return `${prefix} ${lang === 'vi' ? 'hôm qua' : 'Yesterday'}`;
    }

    const formattedDate = d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
      day: 'numeric',
      month: 'short',
    });
    return `${prefix} ${formattedDate}`;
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
        const title = lk.title || lk.url || 'Web link';
        const url = lk.url || '';
        const thumbnailUrl = lk.thumbnailUrl || null;

        list.push({
          id: `link_${index}`,
          title,
          type: lang === 'vi' ? 'Liên kết' : 'Link',
          url,
          thumbnailUrl,
          icon: 'link',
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
    type: 'coursework' | 'material'
  ) {
    const isMaterial = type === 'material';
    const isQuestion = item.workType === 'SHORT_ANSWER_QUESTION' || item.workType === 'MULTIPLE_CHOICE_QUESTION';
    const isQuiz = item.workType === 'ASSIGNMENT' && item.materials?.some((m: any) => m.form || m.link?.url?.includes('forms'));
    const isExpanded = Boolean(expandedActivityIds[item.id]);
    const isDraft = item.state === 'DRAFT';
    const isScheduled = item.state === 'SCHEDULED';
    const dateLabel = formatClassroomDate(item);
    const attachments = getAttachmentList(item);
    const isMenuOpen = openMenuKey === `act_${item.id}`;

    const iconType = isMaterial ? 'bookmark' : isQuestion ? 'help' : isQuiz ? 'quiz' : 'assignment';
    const typeLabel = isMaterial
      ? t.material
      : isQuestion
      ? t.question
      : isQuiz
      ? t.quizAssignment
      : t.assignment;
    const pointsLabel = !isMaterial
      ? (item.maxPoints && item.maxPoints > 0 ? `${item.maxPoints} pts` : t.ungraded)
      : null;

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
                        <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">edit</span>
                        <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.edit}</div>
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
                  onClick={(e) => e.stopPropagation()}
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
            {item.alternateLink ? (
              <MdTextButton href={item.alternateLink} target="_blank">
                <span className="material-symbols-outlined" slot="trailing-icon">arrow_outward</span>
                {isMaterial ? (lang === 'vi' ? 'Xem tài liệu' : 'View material') : (lang === 'vi' ? 'Xem bài tập' : 'View assignment')}
              </MdTextButton>
            ) : <div />}

            {!isMaterial && (
              <MdOutlinedButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  selectWorkForGrading(selectedCourse!.id, item);
                  setActiveTabIndex(3);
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
                    <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">edit</span>
                    <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.edit}</div>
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

  // Render Classes Grid or Course Detail View
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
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

          {loadingCourses ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-[320px] rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] animate-pulse md-elevation-1" />
              ))}
            </div>
          ) : courses.length === 0 ? (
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
                          {authStatus.user?.name.charAt(0) || 'T'}
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 pt-8 flex-1 flex flex-col justify-between overflow-hidden">
                      <div className="space-y-2 md-typescale-body-small text-[var(--app-text-secondary)]">
                        {course.room ? (
                          <div className="flex items-center space-x-2">
                            <span className="material-symbols-outlined text-base">meeting_room</span>
                            <span className="truncate">{course.room}</span>
                          </div>
                        ) : (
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
            <MdTextButton onClick={() => setSelectedCourse(null)}>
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
              <md-tabs
                active-tab-index={activeTabIndex}
                activeTabIndex={activeTabIndex}
                onChange={(e: any) => {
                  if (typeof e.target?.activeTabIndex === 'number') {
                    setActiveTabIndex(e.target.activeTabIndex);
                  }
                }}
              >
                <md-primary-tab
                  onClick={() => setActiveTabIndex(0)}
                  active={activeTabIndex === 0 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">chat</span>
                  {t.tabStream}
                </md-primary-tab>
                <md-primary-tab
                  onClick={() => setActiveTabIndex(1)}
                  active={activeTabIndex === 1 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">assignment</span>
                  {t.tabClasswork}
                </md-primary-tab>
                <md-primary-tab
                  onClick={() => setActiveTabIndex(2)}
                  active={activeTabIndex === 2 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">group</span>
                  {t.tabPeople}
                </md-primary-tab>
                {!isStudent && (
                  <md-primary-tab
                    onClick={() => setActiveTabIndex(3)}
                    active={activeTabIndex === 3 ? true : undefined}
                  >
                    <span className="material-symbols-outlined" slot="icon">grade</span>
                    {t.tabGrades}
                  </md-primary-tab>
                )}
                <md-primary-tab
                  onClick={() => setActiveTabIndex(4)}
                  active={activeTabIndex === 4 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">calendar_today</span>
                  {t.tabCalendar}
                </md-primary-tab>
                <md-primary-tab
                  onClick={() => setActiveTabIndex(5)}
                  active={activeTabIndex === 5 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">folder_shared</span>
                  {t.tabDrive}
                </md-primary-tab>
                {!isStudent && (
                  <md-primary-tab
                    onClick={() => setActiveTabIndex(6)}
                    active={activeTabIndex === 6 ? true : undefined}
                  >
                    <span className="material-symbols-outlined" slot="icon">settings</span>
                    {t.tabSettings}
                  </md-primary-tab>
                )}
              </md-tabs>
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
                        <div className="flex items-center justify-between text-xs text-[var(--app-text-secondary)] font-medium mb-1">
                          <span>{t.inviteCode}</span>
                          <span className="material-symbols-outlined text-base">pin</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold font-mono tracking-wider text-[var(--app-text-primary)]">
                            {selectedCourse.enrollmentCode || '—'}
                          </span>
                          {selectedCourse.enrollmentCode && (
                            <MdIconButton
                              onClick={() => handleCopyCode(selectedCourse.enrollmentCode!)}
                              title={t.copyCode}
                            >
                              <span className="material-symbols-outlined text-base">
                                {codeCopied ? 'check' : 'content_copy'}
                              </span>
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
                              <p className="text-xs font-bold text-[var(--app-title)] truncate">{t.meetLink}</p>
                              <p className="text-[11px] text-[var(--app-text-secondary)] truncate">{meetUrl}</p>
                            </div>
                          </div>
                          <MdIconButton
                            href={meetUrl}
                            target="_blank"
                            title={t.joinMeet}
                            className="shrink-0"
                          >
                            <GoogleMeetIcon className="w-5 h-5" />
                          </MdIconButton>
                        </div>
                      )}

                      {/* Upcoming Deadlines Widget */}
                      <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                          {t.upcomingDueDates}
                        </h4>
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
                                    selectWorkForGrading(selectedCourse.id, w);
                                    setActiveTabIndex(3);
                                  }}
                                  className="text-xs p-2 rounded-xl bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] cursor-pointer transition-colors"
                                >
                                  <p className="font-semibold truncate">{w.title}</p>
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
                                {authStatus.user?.name.charAt(0) || 'T'}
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

                      {/* Announcements Feed */}
                      {loadingAnnouncements ? (
                        <div className="py-12 text-center">
                          <MdCircularProgress indeterminate />
                        </div>
                      ) : announcements.length === 0 ? (
                        <div className="py-12 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                          <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">campaign</span>
                          {t.noAnnouncements}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {announcements.map((ann) => (
                            <div
                              key={ann.id}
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
                                      <h4 className="font-bold text-sm">{authStatus.user?.name || 'Teacher'}</h4>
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
                                        ? (lang === 'vi' ? `Lên lịch: ${new Date(ann.scheduledTime).toLocaleString('vi-VN')}` : `Scheduled: ${new Date(ann.scheduledTime).toLocaleString('en-US')}`)
                                        : ann.creationTime ? new Date(ann.creationTime).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US') : ''}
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
                          ))}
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
                    {/* + Create Button (Teacher Only) */}
                    {!isStudent && (
                      <div className="relative inline-block">
                        <MdFilledButton
                          onClick={(e: any) => {
                            e.stopPropagation();
                            setShowCreateMenu(!showCreateMenu);
                          }}
                        >
                          <span className="material-symbols-outlined" slot="icon">add</span>
                          {t.createActivityBtn}
                        </MdFilledButton>

                        {/* MD3 Menu */}
                        {showCreateMenu && (
                          <div
                            className="absolute left-0 mt-2 w-72 bg-[var(--app-card-bg)] rounded-2xl md-elevation-3 border border-[var(--app-border)] py-1.5 z-50 overflow-hidden shadow-xl"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MdMenuItem
                              onClick={() => {
                                setShowCreateMenu(false);
                                openCreateModal('ASSIGNMENT');
                              }}
                            >
                              <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">assignment</span>
                              <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.assignment}</div>
                            </MdMenuItem>
                            <MdMenuItem
                              onClick={() => {
                                setShowCreateMenu(false);
                                openCreateModal('QUIZ');
                              }}
                            >
                              <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">quiz</span>
                              <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.quizAssignment}</div>
                            </MdMenuItem>
                            <MdMenuItem
                              onClick={() => {
                                setShowCreateMenu(false);
                                openCreateModal('QUESTION');
                              }}
                            >
                              <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">help</span>
                              <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.question}</div>
                            </MdMenuItem>
                            <MdMenuItem
                              onClick={() => {
                                setShowCreateMenu(false);
                                openCreateModal('MATERIAL');
                              }}
                            >
                              <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">bookmark</span>
                              <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.material}</div>
                            </MdMenuItem>
                            <MdMenuItem
                              onClick={() => {
                                setShowCreateMenu(false);
                                openCreateModal('REUSE');
                              }}
                            >
                              <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">repeat</span>
                              <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.reusePost}</div>
                            </MdMenuItem>
                            <MdDivider />
                            <MdMenuItem
                              onClick={() => {
                                setShowCreateMenu(false);
                                openCreateModal('TOPIC');
                              }}
                            >
                              <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">topic</span>
                              <div slot="headline" className="md-typescale-label-large font-bold text-[var(--app-primary)]">{t.topic}</div>
                            </MdMenuItem>
                          </div>
                        )}
                      </div>
                    )}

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
                                        setSelectedTopicFilter(tp.id);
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
                            {unassignedActivities.map((act) =>
                              renderActivityCard(act.item, act.type)
                            )}
                          </MdList>
                        </div>
                      )}

                      {/* 2. Topics List (MD3 Specification) */}
                      {displayedTopics.map((tp) => {
                        const rawActs = filteredActivities.filter((act) => act.topicId === tp.id);
                        const topicActs = getOrderedActivities(rawActs);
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
                                  {topicActs.map((act) =>
                                    renderActivityCard(act.item, act.type)
                                  )}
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
                          {authStatus.user?.name.charAt(0) || 'G'}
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
                                  {teacher.fullName.charAt(0) || 'T'}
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
                              {student.fullName.charAt(0) || 'S'}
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
                  {/* Select Activity */}
                  <div>
                    {coursework.length === 0 ? (
                      <div className="p-4 bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] rounded-2xl md-typescale-body-small text-[var(--app-text-secondary)]">
                        {t.noGradableWorkNotice}
                      </div>
                    ) : (
                      <md-outlined-select
                        label={t.selectWorkToGradeLabel}
                        value={selectedWorkForGrading?.id || ''}
                        onChange={(e: any) => {
                          const found = coursework.find((w) => w.id === e.target.value);
                          if (found) selectWorkForGrading(selectedCourse.id, found);
                        }}
                        style={{ minWidth: '320px', maxWidth: '100%' }}
                      >
                        {coursework.map((w) => (
                          <md-select-option key={w.id} value={w.id}>
                            <div slot="headline">{w.title} ({w.maxPoints && w.maxPoints > 0 ? `${w.maxPoints} pts` : t.ungraded})</div>
                          </md-select-option>
                        ))}
                      </md-outlined-select>
                    )}
                  </div>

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
                        <div className="py-8 text-center text-xs text-[var(--app-text-secondary)]">
                          <MdCircularProgress indeterminate />
                        </div>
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

                                    {/* Sync Grade Button */}
                                    <td className="px-4 py-3 text-right">
                                      <MdFilledButton
                                        onClick={() => handleSyncGrade(sub)}
                                        disabled={isSyncing}
                                      >
                                        <span className="material-symbols-outlined" slot="icon">
                                          {isSyncing ? 'sync' : 'send'}
                                        </span>
                                        {isSyncing ? t.syncingBtn : t.syncGradeBtn}
                                      </MdFilledButton>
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
                </div>
              )}

              {/* TAB 4: CALENDAR */}
              {activeTabIndex === 4 && (
                <div className="space-y-6 max-w-5xl mx-auto">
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
                              {dayEvents.slice(0, 2).map((ev) => (
                                <div
                                  key={ev.id}
                                  className={`text-[10px] truncate px-1.5 py-0.5 rounded font-medium shadow-2xs ${isLightColor(activeCourseColor) ? 'text-black' : 'text-white'}`}
                                  style={{ backgroundColor: activeCourseColor }}
                                  title={ev.title}
                                >
                                  {ev.title}
                                </div>
                              ))}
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
                            ? `${t.eventsOnDay} (${selectedCalDay.day}/${selectedCalDay.month}/${selectedCalDay.year})`
                            : t.upcomingDueDates}
                        </span>
                      </h4>
                      {selectedCalDay && (
                        <MdTextButton onClick={() => setSelectedCalDay(null)}>
                          {t.allClasses}
                        </MdTextButton>
                      )}
                    </div>

                    {(() => {
                      const items = selectedCalDay
                        ? assignmentsByDate[`${selectedCalDay.year}-${selectedCalDay.month}-${selectedCalDay.day}`] || []
                        : coursework.filter((w) => w.dueDate);

                      if (items.length === 0) {
                        return (
                          <p className="text-xs text-[var(--app-text-secondary)] py-4 text-center">
                            {selectedCalDay ? t.noEventsOnDay : t.noUpcomingDueDates}
                          </p>
                        );
                      }

                      return (
                        <div className="space-y-2">
                          {items.map((work) => (
                            <div
                              key={work.id}
                              onClick={() => {
                                selectWorkForGrading(selectedCourse.id, work);
                                setActiveTabIndex(3);
                              }}
                              className="p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--md-sys-color-outline)] cursor-pointer flex items-center justify-between transition-colors bg-[var(--app-card-bg)]"
                            >
                              <div className="min-w-0 flex-1">
                                <h5 className="font-bold text-sm truncate">{work.title}</h5>
                                <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                                  {t.due}: {work.dueDate?.day}/{work.dueDate?.month}/{work.dueDate?.year}
                                  {work.dueTime?.hours !== undefined && ` • ${work.dueTime.hours}:${String(work.dueTime.minutes || 0).padStart(2, '0')}`}
                                </p>
                              </div>
                              <span className="material-symbols-outlined text-lg text-[var(--app-text-secondary)]">arrow_forward</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB 5: DRIVE */}
              {activeTabIndex === 5 && (
                <div className="space-y-6 max-w-4xl mx-auto">
                  <div className="p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold flex items-center space-x-2">
                        <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">folder_shared</span>
                        <span>{t.driveTitle}</span>
                      </h3>
                      <p className="text-xs text-[var(--app-text-secondary)] mt-1">
                        {t.driveSubtitle}
                      </p>
                      <p className="text-xs font-mono text-[var(--app-text-secondary)] mt-1">
                        Folder ID: {selectedCourse.teacherFolder?.id || '—'}
                      </p>
                    </div>
                    {selectedCourse.teacherFolder?.alternateLink && (
                      <MdFilledButton
                        href={selectedCourse.teacherFolder.alternateLink}
                        target="_blank"
                      >
                        <span className="material-symbols-outlined" slot="icon">cloud_download</span>
                        {t.openInGoogleDrive}
                      </MdFilledButton>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[var(--app-text-secondary)] uppercase tracking-wider">
                        {t.driveFoldersHeading} ({driveFiles.length})
                      </h4>
                      {selectedCourse.teacherFolder?.id && (
                        <MdOutlinedButton
                          onClick={() => loadDriveFiles(selectedCourse.id, selectedCourse.teacherFolder!.id!)}
                          disabled={loadingDriveFiles}
                        >
                          <span className="material-symbols-outlined" slot="icon">refresh</span>
                          {t.refreshCourses}
                        </MdOutlinedButton>
                      )}
                    </div>

                    {loadingDriveFiles ? (
                      <div className="py-8 text-center"><MdCircularProgress indeterminate /></div>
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
                            ? new Date(file.modifiedTime).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')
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
                                <span className="text-[11px] font-medium text-[var(--app-text-secondary)] truncate">
                                  {isFolder ? (lang === 'vi' ? 'Thư mục Drive' : 'Drive Folder') : meta.label}
                                </span>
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
                            <span className="font-mono text-base font-bold tracking-wider">{selectedCourse.enrollmentCode || '—'}</span>
                          </div>
                          {selectedCourse.enrollmentCode && (
                            <MdOutlinedButton onClick={() => handleCopyCode(selectedCourse.enrollmentCode!)}>
                              <span className="material-symbols-outlined" slot="icon">{codeCopied ? 'check' : 'content_copy'}</span>
                              {codeCopied ? 'Copied' : 'Copy'}
                            </MdOutlinedButton>
                          )}
                        </div>

                        <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                          <div className="min-w-0 flex-1 pr-2">
                            <span className="text-[11px] text-[var(--app-text-secondary)] block font-medium">{t.inviteLink}</span>
                            <span className="text-xs truncate block font-mono text-[var(--app-text-secondary)]">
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
                          <md-outlined-select
                            label={t.streamPermissionsLabel}
                            value={streamPermissions}
                            onChange={(e: any) => setStreamPermissions(e.target.value)}
                            style={{ width: '100%' }}
                          >
                            <md-select-option value="POST_AND_COMMENT">
                              <div slot="headline">{t.streamPermStudentsCanPost}</div>
                            </md-select-option>
                            <md-select-option value="COMMENT_ONLY">
                              <div slot="headline">{t.streamPermStudentsCanComment}</div>
                            </md-select-option>
                            <md-select-option value="TEACHER_ONLY">
                              <div slot="headline">{t.streamPermTeachersOnly}</div>
                            </md-select-option>
                          </md-outlined-select>
                        </div>

                        <div>
                          <md-outlined-select
                            label={t.classworkOnStreamLabel}
                            value={classworkOnStream}
                            onChange={(e: any) => setClassworkOnStream(e.target.value)}
                            style={{ width: '100%' }}
                          >
                            <md-select-option value="CONDENSED">
                              <div slot="headline">{t.classworkCondensed}</div>
                            </md-select-option>
                            <md-select-option value="DETAILED">
                              <div slot="headline">{t.classworkDetailed}</div>
                            </md-select-option>
                            <md-select-option value="HIDE">
                              <div slot="headline">{t.classworkHide}</div>
                            </md-select-option>
                          </md-outlined-select>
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
                  <md-outlined-select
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
                    <md-select-option value="">
                      <div slot="headline">{lang === 'vi' ? '-- Chọn bài tập để sao chép --' : '-- Choose item to duplicate --'}</div>
                    </md-select-option>
                    {coursework.map((w) => (
                      <md-select-option key={w.id} value={w.id}>
                        <div slot="headline">{w.title}</div>
                      </md-select-option>
                    ))}
                  </md-outlined-select>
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
                    <md-outlined-select
                      label={t.topicLabel}
                      value={formTopicId}
                      onChange={(e: any) => setFormTopicId(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <md-select-option value="">
                        <div slot="headline">{t.chooseTopicPlaceholder}</div>
                      </md-select-option>
                      {topics.map((tp) => (
                        <md-select-option key={tp.id} value={tp.id}>
                          <div slot="headline">{tp.name}</div>
                        </md-select-option>
                      ))}
                    </md-outlined-select>
                  </div>
                </div>
              )}

              {/* MD3 Date & Time Pickers for Assignments and Questions */}
              {createModalType !== 'TOPIC' && createModalType !== 'MATERIAL' && (
                <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] space-y-3">
                  <div className="flex items-center space-x-2 text-xs font-bold text-[var(--app-title)]">
                    <span className="material-symbols-outlined text-base">schedule</span>
                    <span>{lang === 'vi' ? 'Hạn nộp bài tập (MD3 Date & Time)' : 'Due Date & Time'}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                        {lang === 'vi' ? 'Ngày hạn nộp' : 'Due Date'}
                      </label>
                      <MdOutlinedButton
                        onClick={() => {
                          setDatePickerTarget('due');
                          setShowDatePickerModal(true);
                        }}
                        className="w-full text-left justify-between"
                      >
                        <span className="truncate">
                          {formDueDate
                            ? `${formDueDate.day}/${formDueDate.month}/${formDueDate.year}`
                            : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                        </span>
                        <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">calendar_month</span>
                      </MdOutlinedButton>
                    </div>

                    <div>
                      <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                        {lang === 'vi' ? 'Giờ hạn nộp (Mặt số)' : 'Due Time (Clock Dial)'}
                      </label>
                      <MdOutlinedButton
                        onClick={() => {
                          setTimePickerTarget('due');
                          setShowTimePickerModal(true);
                        }}
                        className="w-full text-left justify-between"
                      >
                        <span className="truncate">
                          {formDueTime
                            ? `${String(formDueTime.hours).padStart(2, '0')}:${String(formDueTime.minutes).padStart(2, '0')}`
                            : (lang === 'vi' ? '23:59 (Mặc định)' : '23:59 (Default)')}
                        </span>
                        <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">schedule</span>
                      </MdOutlinedButton>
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
                    <md-outlined-select
                      label={t.topicLabel}
                      value={formTopicId}
                      onChange={(e: any) => setFormTopicId(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <md-select-option value="">
                        <div slot="headline">{t.chooseTopicPlaceholder}</div>
                      </md-select-option>
                      {topics.map((tp) => (
                        <md-select-option key={tp.id} value={tp.id}>
                          <div slot="headline">{tp.name}</div>
                        </md-select-option>
                      ))}
                    </md-outlined-select>
                  </div>

                  {editingItem.type !== 'material' && (
                    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                          {lang === 'vi' ? 'Hạn nộp bài' : 'Due Date'}
                        </label>
                        <MdOutlinedButton
                          onClick={() => {
                            setDatePickerTarget('due');
                            setShowDatePickerModal(true);
                          }}
                          className="w-full text-left justify-between"
                        >
                          <span className="truncate">
                            {formDueDate
                              ? `${formDueDate.day}/${formDueDate.month}/${formDueDate.year}`
                              : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                          </span>
                          <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">calendar_month</span>
                        </MdOutlinedButton>
                      </div>

                      <div>
                        <label className="block md-typescale-label-small font-semibold text-[var(--app-text-secondary)] mb-1.5">
                          {lang === 'vi' ? 'Giờ hạn nộp (Mặt số)' : 'Due Time (Clock Dial)'}
                        </label>
                        <MdOutlinedButton
                          onClick={() => {
                            setTimePickerTarget('due');
                            setShowTimePickerModal(true);
                          }}
                          className="w-full text-left justify-between"
                        >
                          <span className="truncate">
                            {formDueTime
                              ? `${String(formDueTime.hours).padStart(2, '0')}:${String(formDueTime.minutes).padStart(2, '0')}`
                              : (lang === 'vi' ? 'Mặc định (23:59)' : 'Default (23:59)')}
                          </span>
                          <span className="material-symbols-outlined text-[var(--app-icon)]" slot="trailing-icon">schedule</span>
                        </MdOutlinedButton>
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
      {showDatePickerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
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
      )}

      {/* MODAL 5: MD3 TIME PICKER (DIAL) */}
      {showTimePickerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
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
      )}
    </div>
  );
}
