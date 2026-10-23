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
import { PRESET_COURSE_COLORS } from '@/lib/i18n';
import { isLightColor } from '@/lib/color';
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
} from '@/components/md3';
import MdContainedLoading from '@/components/md3/MdContainedLoading';
import MdDatePicker, { DatePickerValue } from '@/components/md3/MdDatePicker';
import MdTimePicker, { TimePickerValue } from '@/components/md3/MdTimePicker';

const LEVEL_OPTIONS = [
  'Tiền Bậc 1 | Pre A1',
  'Bậc 1 | A1',
  'Bậc 2 | A2',
  'Bậc 3 | B1',
  'Bậc 4 | B2',
] as const;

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
    courseColors,
    activeCourseColor,
    saveCourseColor,
    resetCourseColor,
    courseLevels,
    setCourseLevel,
    isDark,
    setErrorMessage,
    showSnackbar,
    availableCourseColors,
    addCourseColor,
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
  const [draftZeroForMissing, setDraftZeroForMissing] = useState(true);
  const [gradeCalculationType, setGradeCalculationType] = useState<'NONE' | 'TOTAL_POINTS' | 'WEIGHTED_CATEGORIES'>('TOTAL_POINTS');
  const [showOverallGrade, setShowOverallGrade] = useState(true);
  const [gradeCategories, setGradeCategories] = useState<Array<{ name: string; weight: number }>>([
    { name: 'Homework', weight: 40 },
    { name: 'Quizzes', weight: 50 },
    { name: 'Participation', weight: 10 },
  ]);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccessMessage, setSettingsSuccessMessage] = useState<string | null>(null);

  // Classwork View Filters, Ordering & Menus
  const [selectedTopicFilter, setSelectedTopicFilter] = useState('ALL');
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [collapsedTopics, setCollapsedTopics] = useState<{ [topicId: string]: boolean }>({});
  const [activitySortMode, setActivitySortMode] = useState<'CHRONO_ASC' | 'CHRONO_DESC' | 'TITLE_ASC'>('CHRONO_ASC');
  const [customActivityOrders, setCustomActivityOrders] = useState<{ [groupKey: string]: string[] }>({});
  const [customTopicOrders, setCustomTopicOrders] = useState<{ [courseId: string]: string[] }>({});

  // Modals State
  const [createModalType, setCreateModalType] = useState<ActivityType | null>(null);
  const [editingItem, setEditingItem] = useState<{
    type: 'coursework' | 'material' | 'topic';
    id: string;
    item: any;
  } | null>(null);
  const [showColorPickerModal, setShowColorPickerModal] = useState(false);
  const [customColorInput, setCustomColorInput] = useState('#ab2124');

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
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [showTimePickerModal, setShowTimePickerModal] = useState(false);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#ab2124');
  const [isAddingNewColor, setIsAddingNewColor] = useState(false);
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

  // Load saved preferences from localStorage
  useEffect(() => {
    try {
      const savedSort = localStorage.getItem('vwr_activity_sort');
      if (savedSort === 'CHRONO_ASC' || savedSort === 'CHRONO_DESC' || savedSort === 'TITLE_ASC') {
        setActivitySortMode(savedSort);
      }
      const savedActOrders = localStorage.getItem('vwr_activity_orders');
      if (savedActOrders) setCustomActivityOrders(JSON.parse(savedActOrders));

      const savedTopicOrders = localStorage.getItem('vwr_topic_orders');
      if (savedTopicOrders) setCustomTopicOrders(JSON.parse(savedTopicOrders));
    } catch (_) {}
  }, []);

  // When selected course changes, reload its data
  useEffect(() => {
    if (selectedCourse) {
      setSettingsName(selectedCourse.name || '');
      setSettingsSection(selectedCourse.section || '');
      setSettingsSubject(selectedCourse.descriptionHeading || '');
      setSettingsRoom(selectedCourse.room || '');
      setSettingsDescription(selectedCourse.description || '');

      const currentLvl = courseLevels[selectedCourse.id] || '';
      if (LEVEL_OPTIONS.includes(currentLvl as any)) {
        setSelectedLevelOption(currentLvl);
        setCustomLevelText('');
      } else if (currentLvl) {
        setSelectedLevelOption('CUSTOM');
        setCustomLevelText(currentLvl);
      } else {
        setSelectedLevelOption(LEVEL_OPTIONS[0]);
        setCustomLevelText('');
      }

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

      const existingColor = courseColors[selectedCourse.id] || (isDark ? '#ffc000' : '#ab2124');
      setCustomColorInput(existingColor);
    }
  }, [selectedCourse]);

  // 1. Select a Course
  function selectCourse(course: ClassroomCourse) {
    setSelectedCourse(course);
    setActiveTabIndex(0);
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
        selectWorkForGrading(courseId, loadedCoursework[0]);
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
      if (!res.ok) throw new Error(data.error || 'Failed to update course details');

      const finalLevel = selectedLevelOption === 'CUSTOM' ? customLevelText.trim() : selectedLevelOption;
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
  }

  async function handleCreateSubmit(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse) return;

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
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/materials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            description: formDescription,
            topicId: formTopicId || undefined,
            link: formLink || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create material');
        await loadMaterials(selectedCourse.id);
        showSnackbar(lang === 'vi' ? 'Đã đăng tài liệu thành công' : 'Material posted successfully', 'success');
      } else {
        const workType = createModalType === 'QUESTION' ? formQuestionType : 'ASSIGNMENT';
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
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create activity');
        await loadCoursework(selectedCourse.id);
        showSnackbar(lang === 'vi' ? 'Đã tạo hoạt động thành công' : 'Activity created successfully', 'success');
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
    } else {
      setFormTitle(item.title);
      setFormDescription(item.description || '');
      setFormMaxPoints(item.maxPoints && item.maxPoints > 0 ? item.maxPoints : 0);
      setFormTopicId(item.topicId || '');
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
        const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/materials/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            description: formDescription,
            topicId: formTopicId || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update material');
        await loadMaterials(selectedCourse.id);
      } else {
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

  async function handleDelete(type: 'coursework' | 'material' | 'topic', id: string, name: string) {
    if (!selectedCourse) return;
    const confirmDelete = window.confirm(`${t.confirmDelete}\n"${name}"`);
    if (!confirmDelete) return;

    setDeletingId(id);
    try {
      let endpoint = '';
      if (type === 'topic') endpoint = `/api/classroom/courses/${selectedCourse.id}/topics/${id}`;
      else if (type === 'material') endpoint = `/api/classroom/courses/${selectedCourse.id}/materials/${id}`;
      else endpoint = `/api/classroom/courses/${selectedCourse.id}/coursework/${id}`;

      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Failed to delete');

      if (type === 'topic') await loadTopics(selectedCourse.id);
      else if (type === 'material') await loadMaterials(selectedCourse.id);
      else await loadCoursework(selectedCourse.id);
    } catch (err: any) {
      showSnackbar(err.message || 'Error', 'error');
    } finally {
      setDeletingId(null);
    }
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

  function handleSortModeChange(newMode: 'CHRONO_ASC' | 'CHRONO_DESC' | 'TITLE_ASC') {
    setActivitySortMode(newMode);
    try {
      localStorage.setItem('vwr_activity_sort', newMode);
    } catch (_) {}
  }

  function sortGroupActivities(acts: UnifiedActivity[], groupKey: string): UnifiedActivity[] {
    const customOrder = customActivityOrders[groupKey];
    if (customOrder && customOrder.length > 0) {
      const list = [...acts];
      return list.sort((a, b) => {
        const idxA = customOrder.indexOf(a.id);
        const idxB = customOrder.indexOf(b.id);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        const tA = a.creationTime ? new Date(a.creationTime).getTime() : 0;
        const tB = b.creationTime ? new Date(b.creationTime).getTime() : 0;
        return tA - tB;
      });
    }

    const list = [...acts];
    if (activitySortMode === 'CHRONO_ASC') {
      return list.sort((a, b) => {
        const tA = a.creationTime ? new Date(a.creationTime).getTime() : 0;
        const tB = b.creationTime ? new Date(b.creationTime).getTime() : 0;
        return tA - tB;
      });
    } else if (activitySortMode === 'CHRONO_DESC') {
      return list.sort((a, b) => {
        const tA = a.creationTime ? new Date(a.creationTime).getTime() : 0;
        const tB = b.creationTime ? new Date(b.creationTime).getTime() : 0;
        return tB - tA;
      });
    } else if (activitySortMode === 'TITLE_ASC') {
      return list.sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }

  function moveActivity(groupKey: string, currentList: UnifiedActivity[], fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= currentList.length) return;
    const newItems = [...currentList];
    const [moved] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, moved);
    const newOrder = newItems.map((item) => item.id);
    const updatedOrders = { ...customActivityOrders, [groupKey]: newOrder };
    setCustomActivityOrders(updatedOrders);
    try {
      localStorage.setItem('vwr_activity_orders', JSON.stringify(updatedOrders));
    } catch (_) {}
  }

  function moveTopic(fromIndex: number, toIndex: number) {
    if (!selectedCourse) return;
    if (toIndex < 0 || toIndex >= displayedTopics.length) return;
    const newTopics = [...displayedTopics];
    const [moved] = newTopics.splice(fromIndex, 1);
    newTopics.splice(toIndex, 0, moved);
    const newOrder = newTopics.map((tp) => tp.id);
    const updated = { ...customTopicOrders, [selectedCourse.id]: newOrder };
    setCustomTopicOrders(updated);
    try {
      localStorage.setItem('vwr_topic_orders', JSON.stringify(updated));
    } catch (_) {}
  }

  const displayedTopics = useMemo(() => {
    const filtered = selectedTopicFilter === 'ALL'
      ? topics
      : topics.filter((tp) => tp.id === selectedTopicFilter);

    if (!selectedCourse) return filtered;
    const customOrder = customTopicOrders[selectedCourse.id];
    if (customOrder && customOrder.length > 0 && selectedTopicFilter === 'ALL') {
      const list = [...filtered];
      return list.sort((a, b) => {
        const idxA = customOrder.indexOf(a.id);
        const idxB = customOrder.indexOf(b.id);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return 0;
      });
    }
    return filtered;
  }, [topics, selectedTopicFilter, selectedCourse, customTopicOrders]);

  const unassignedActivities = useMemo(() => {
    const unassigned = allActivities.filter((act) => !act.topicId || !knownTopicIds.has(act.topicId));
    const groupKey = selectedCourse ? `${selectedCourse.id}_UNASSIGNED` : 'UNASSIGNED';
    return sortGroupActivities(unassigned, groupKey);
  }, [allActivities, knownTopicIds, selectedCourse, customActivityOrders, activitySortMode]);

  const hasUnassignedItems = (selectedTopicFilter === 'ALL' || selectedTopicFilter === 'NO_TOPIC') &&
    unassignedActivities.length > 0;

  const totalActivitiesCount = allActivities.length;

  function toggleTopicCollapse(topicId: string) {
    setCollapsedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  }

  function renderActivityCard(
    item: any,
    type: 'coursework' | 'material',
    index?: number,
    totalInGroup?: number,
    onMoveUp?: () => void,
    onMoveDown?: () => void
  ) {
    const isMaterial = type === 'material';
    const isQuestion = item.workType === 'SHORT_ANSWER_QUESTION' || item.workType === 'MULTIPLE_CHOICE_QUESTION';
    const isQuiz = item.workType === 'ASSIGNMENT' && item.materials?.some((m: any) => m.form || m.link?.url?.includes('forms'));

    return (
      <md-list-item
        key={item.id}
        type="button"
        className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] hover:bg-[var(--md-sys-color-surface-container)] transition-colors shadow-2xs my-1.5"
      >
        <div slot="start" className="p-2 rounded-xl bg-[var(--md-sys-color-surface-container)] flex items-center justify-center">
          <span
            className={`material-symbols-outlined text-xl ${
              isMaterial
                ? 'text-violet-500'
                : isQuestion
                ? 'text-amber-500'
                : isQuiz
                ? 'text-emerald-500'
                : 'text-blue-500'
            }`}
          >
            {isMaterial ? 'bookmark' : isQuestion ? 'help' : isQuiz ? 'quiz' : 'assignment'}
          </span>
        </div>

        <div slot="headline" className="font-bold text-sm text-[var(--app-text-primary)]">
          {item.title}
        </div>

        <div slot="supporting-text" className="text-xs text-[var(--app-text-secondary)] space-y-0.5 mt-0.5">
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <span
              className={`text-[10px] font-bold px-2 py-0.2 rounded-full ${
                isMaterial
                  ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                  : isQuestion
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : isQuiz
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
              }`}
            >
              {isMaterial ? t.material : isQuestion ? t.question : isQuiz ? t.quizAssignment : t.assignment}
            </span>
            {!isMaterial && (
              <span className="font-semibold">
                {item.maxPoints && item.maxPoints > 0 ? `${item.maxPoints} pts` : t.ungraded}
              </span>
            )}
            {item.dueDate && (
              <span className="inline-flex items-center space-x-1 text-[var(--app-title)] font-medium">
                <span className="material-symbols-outlined text-[13px]">calendar_month</span>
                <span>
                  {t.due}: {item.dueDate.day}/{item.dueDate.month}/{item.dueDate.year}
                  {item.dueTime?.hours !== undefined && ` ${String(item.dueTime.hours).padStart(2, '0')}:${String(item.dueTime.minutes || 0).padStart(2, '0')}`}
                </span>
              </span>
            )}
          </div>
          {item.description && (
            <p className="line-clamp-1">{item.description}</p>
          )}
        </div>

        <div slot="end" className="flex items-center space-x-1">
          {onMoveUp && (
            <MdIconButton
              onClick={(e: any) => {
                e.stopPropagation();
                onMoveUp();
              }}
              disabled={index === 0}
              title={t.moveUp}
            >
              <span className="material-symbols-outlined text-base">arrow_upward</span>
            </MdIconButton>
          )}
          {onMoveDown && (
            <MdIconButton
              onClick={(e: any) => {
                e.stopPropagation();
                onMoveDown();
              }}
              disabled={index !== undefined && totalInGroup !== undefined && index === totalInGroup - 1}
              title={t.moveDown}
            >
              <span className="material-symbols-outlined text-base">arrow_downward</span>
            </MdIconButton>
          )}

          {!isMaterial && (
            <MdOutlinedButton
              onClick={(e: any) => {
                e.stopPropagation();
                selectWorkForGrading(selectedCourse!.id, item);
                setActiveTabIndex(3);
              }}
              title={t.syncGradeBtn}
            >
              <span className="material-symbols-outlined text-sm" slot="icon">grade</span>
              {t.tabGrades}
            </MdOutlinedButton>
          )}

          {item.alternateLink && (
            <MdIconButton
              href={item.alternateLink}
              target="_blank"
              title={t.openInClassroom}
              onClick={(e: any) => e.stopPropagation()}
            >
              <span className="material-symbols-outlined text-base">open_in_new</span>
            </MdIconButton>
          )}
          {!isStudent && (
            <>
              <MdIconButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  openEditModal(type, item);
                }}
                title={t.edit}
              >
                <span className="material-symbols-outlined text-base">edit</span>
              </MdIconButton>
              <MdIconButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  handleDelete(type, item.id, item.title);
                }}
                disabled={deletingId === item.id}
                title={t.delete}
              >
                <span className="material-symbols-outlined text-base text-red-500">delete</span>
              </MdIconButton>
            </>
          )}
        </div>
      </md-list-item>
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
              <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                {lang === 'vi'
                  ? 'Quản lý, đồng bộ hoạt động và điểm số các khóa học Google Classroom'
                  : 'Manage and sync Google Classroom activities and grades'}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <MdOutlinedButton onClick={loadCourses} disabled={loadingCourses}>
                <span className="material-symbols-outlined" slot="icon">refresh</span>
                {t.refreshCourses}
              </MdOutlinedButton>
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
                const thisCourseColor = courseColors[course.id] || (isDark ? '#ffc000' : '#ab2124');
                const isCardLight = isLightColor(thisCourseColor);
                const cardTextClr = isCardLight ? '#000000' : '#ffffff';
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
                    <div className="h-14 px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                      <span className="md-typescale-label-small font-semibold text-[var(--app-primary)]">
                        {t.selectCoursePrompt}
                      </span>
                      <div className="flex items-center space-x-0.5" onClick={(e) => e.stopPropagation()}>
                        {course.alternateLink && (
                          <MdIconButton href={course.alternateLink} target="_blank" title={t.openInClassroom}>
                            <span className="material-symbols-outlined text-base">open_in_new</span>
                          </MdIconButton>
                        )}
                      </div>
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
                      {!isStudent && (
                        <MdOutlinedButton
                          onClick={() => setShowColorPickerModal(true)}
                          style={{
                            '--md-outlined-button-label-text-color': bannerTextClr,
                            '--md-outlined-button-outline-color': bannerBorderClr,
                            '--md-outlined-button-hover-label-text-color': bannerTextClr,
                            '--md-outlined-button-hover-state-layer-color': bannerHoverLayer,
                          } as React.CSSProperties}
                          title={t.customizeThemeColor}
                        >
                          <span className="material-symbols-outlined" slot="icon" style={{ color: bannerTextClr }}>palette</span>
                          <span style={{ color: bannerTextClr }}>{t.customizeThemeColor}</span>
                        </MdOutlinedButton>
                      )}

                      {selectedCourse.alternateLink && (
                        <MdOutlinedButton
                          href={selectedCourse.alternateLink}
                          target="_blank"
                          style={{
                            '--md-outlined-button-label-text-color': bannerTextClr,
                            '--md-outlined-button-outline-color': bannerBorderClr,
                            '--md-outlined-button-hover-label-text-color': bannerTextClr,
                            '--md-outlined-button-hover-state-layer-color': bannerHoverLayer,
                          } as React.CSSProperties}
                        >
                          <span className="material-symbols-outlined" slot="icon" style={{ color: bannerTextClr }}>open_in_new</span>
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
                  {t.tabClasswork} ({totalActivitiesCount})
                </md-primary-tab>
                <md-primary-tab
                  onClick={() => setActiveTabIndex(2)}
                  active={activeTabIndex === 2 ? true : undefined}
                >
                  <span className="material-symbols-outlined" slot="icon">group</span>
                  {t.tabPeople} ({teachers.length + students.length})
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
                        <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-2">
                          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="material-symbols-outlined text-base">video_camera_front</span>
                            <span>{t.meetLink}</span>
                          </div>
                          <MdFilledButton
                            href={meetUrl}
                            target="_blank"
                            style={{ backgroundColor: '#188038', width: '100%' }}
                          >
                            <span className="material-symbols-outlined" slot="icon">videocam</span>
                            Tham gia Google Meet
                          </MdFilledButton>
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
                                    <h4 className="font-bold text-sm">{authStatus.user?.name || 'Teacher'}</h4>
                                    <p className="text-[11px] text-[var(--app-text-secondary)]">
                                      {ann.creationTime ? new Date(ann.creationTime).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US') : ''}
                                    </p>
                                  </div>
                                </div>
                                {ann.alternateLink && (
                                  <MdIconButton href={ann.alternateLink} target="_blank" title={t.openInClassroom}>
                                    <span className="material-symbols-outlined text-base">open_in_new</span>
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
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-600 dark:text-amber-400 text-xs sm:text-sm">
                      <div className="flex items-start space-x-2">
                        <span className="material-symbols-outlined text-xl flex-shrink-0">warning</span>
                        <div>
                          <strong>{t.reauthNoticeTitle}:</strong> {t.reauthNoticeDesc}
                        </div>
                      </div>
                      <MdFilledButton href="/api/auth/google">
                        {t.reauthButton}
                      </MdFilledButton>
                    </div>
                  )}

                  {/* Action Bar: Create Menu & Topic Filter */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[var(--app-border)]">
                    {/* Topic Filter & Activity Sort Dropdowns */}
                    <div className="flex items-center space-x-3 flex-wrap gap-y-2">
                      <md-outlined-select
                        label={t.topicFilterLabel}
                        value={selectedTopicFilter}
                        onChange={(e: any) => setSelectedTopicFilter(e.target.value)}
                        style={{ minWidth: '220px' }}
                      >
                        <md-select-option value="ALL">
                          <div slot="headline">{t.allTopics}</div>
                        </md-select-option>
                        {topics.map((tp) => (
                          <md-select-option key={tp.id} value={tp.id}>
                            <div slot="headline">{tp.name}</div>
                          </md-select-option>
                        ))}
                      </md-outlined-select>

                      <md-outlined-select
                        label={t.sortActivitiesLabel}
                        value={activitySortMode}
                        onChange={(e: any) => handleSortModeChange(e.target.value)}
                        style={{ minWidth: '220px' }}
                      >
                        <md-select-option value="CHRONO_ASC">
                          <div slot="headline">{t.sortChronoAsc}</div>
                        </md-select-option>
                        <md-select-option value="CHRONO_DESC">
                          <div slot="headline">{t.sortChronoDesc}</div>
                        </md-select-option>
                        <md-select-option value="TITLE_ASC">
                          <div slot="headline">{t.sortTitleAsc}</div>
                        </md-select-option>
                      </md-outlined-select>
                    </div>

                    {/* + Create Button & Refresh */}
                    <div className="flex items-center space-x-2 relative self-end sm:self-center">
                      <MdIconButton
                        onClick={() => {
                          loadTopics(selectedCourse.id);
                          loadCoursework(selectedCourse.id);
                          loadMaterials(selectedCourse.id);
                        }}
                        disabled={loadingCoursework || loadingMaterials}
                      >
                        <span className="material-symbols-outlined">refresh</span>
                      </MdIconButton>

                      {!isStudent && (
                        <div className="relative">
                          <MdFilledButton
                            onClick={() => setShowCreateMenu(!showCreateMenu)}
                          >
                            <span className="material-symbols-outlined" slot="icon">add</span>
                            {t.createActivityBtn}
                            <span className="material-symbols-outlined text-sm ml-1">expand_more</span>
                          </MdFilledButton>

                          {/* MD3-style Popup Menu */}
                          {showCreateMenu && (
                            <div className="absolute right-0 mt-2 w-72 bg-[var(--app-card-bg)] rounded-2xl shadow-xl border border-[var(--app-border)] py-2 z-50 overflow-hidden">
                              <md-menu-item onClick={() => openCreateModal('ASSIGNMENT')}>
                                <span className="material-symbols-outlined text-blue-500" slot="start">assignment</span>
                                <div slot="headline">{t.assignment}</div>
                              </md-menu-item>
                              <md-menu-item onClick={() => openCreateModal('QUIZ')}>
                                <span className="material-symbols-outlined text-emerald-500" slot="start">quiz</span>
                                <div slot="headline">{t.quizAssignment}</div>
                              </md-menu-item>
                              <md-menu-item onClick={() => openCreateModal('QUESTION')}>
                                <span className="material-symbols-outlined text-amber-500" slot="start">help</span>
                                <div slot="headline">{t.question}</div>
                              </md-menu-item>
                              <md-menu-item onClick={() => openCreateModal('MATERIAL')}>
                                <span className="material-symbols-outlined text-violet-500" slot="start">bookmark</span>
                                <div slot="headline">{t.material}</div>
                              </md-menu-item>
                              <md-menu-item onClick={() => openCreateModal('REUSE')}>
                                <span className="material-symbols-outlined text-slate-500" slot="start">repeat</span>
                                <div slot="headline">{t.reusePost}</div>
                              </md-menu-item>
                              <MdDivider />
                              <md-menu-item onClick={() => openCreateModal('TOPIC')}>
                                <span className="material-symbols-outlined" slot="start" style={{ color: activeCourseColor }}>topic</span>
                                <div slot="headline" style={{ color: activeCourseColor, fontWeight: 'bold' }}>{t.topic}</div>
                              </md-menu-item>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Activities Grouped by Topic */}
                  {loadingCoursework || loadingMaterials || loadingTopics ? (
                    <MdContainedLoading label={t.loadingData} sublabel={selectedCourse.name} />
                  ) : (
                    <div className="space-y-8">
                      {/* 1. Unassigned Activities Section */}
                      {hasUnassignedItems && (
                        <div className="space-y-3">
                          <div className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)] pb-1 border-b border-[var(--app-border)]">
                            {topics.length > 0 ? `${t.noTopic} (${unassignedActivities.length})` : `${t.tabClasswork} (${unassignedActivities.length})`}
                          </div>
                          <md-list className="space-y-1">
                            {unassignedActivities.map((act, actIndex) => {
                              const unassignedGroupKey = selectedCourse ? `${selectedCourse.id}_UNASSIGNED` : 'UNASSIGNED';
                              return renderActivityCard(
                                act.item,
                                act.type,
                                actIndex,
                                unassignedActivities.length,
                                () => moveActivity(unassignedGroupKey, unassignedActivities, actIndex, actIndex - 1),
                                () => moveActivity(unassignedGroupKey, unassignedActivities, actIndex, actIndex + 1)
                              );
                            })}
                          </md-list>
                        </div>
                      )}

                      {/* 2. Topics List */}
                      {displayedTopics.map((tp, topicIndex) => {
                        const groupKey = selectedCourse ? `${selectedCourse.id}_${tp.id}` : tp.id;
                        const rawActs = allActivities.filter((act) => act.topicId === tp.id);
                        const topicActs = sortGroupActivities(rawActs, groupKey);
                        const count = topicActs.length;
                        const isCollapsed = Boolean(collapsedTopics[tp.id]);

                        return (
                          <div key={tp.id} className="space-y-3">
                            <div
                              className="flex items-center justify-between pb-2 border-b-2"
                              style={{ borderColor: activeCourseColor }}
                            >
                              <div className="flex items-center space-x-1">
                                <MdIconButton onClick={() => toggleTopicCollapse(tp.id)}>
                                  <span className="material-symbols-outlined">
                                    {isCollapsed ? 'expand_more' : 'expand_less'}
                                  </span>
                                </MdIconButton>
                                <h3
                                  className="text-lg font-bold cursor-pointer select-none"
                                  onClick={() => toggleTopicCollapse(tp.id)}
                                >
                                  {tp.name}
                                </h3>
                                <span className="text-xs text-[var(--app-text-secondary)]">({count} {t.activitiesCount})</span>
                              </div>
                              {!isStudent && (
                                <div className="flex items-center space-x-1">
                                  {selectedTopicFilter === 'ALL' && (
                                    <>
                                      <MdIconButton
                                        onClick={() => moveTopic(topicIndex, topicIndex - 1)}
                                        disabled={topicIndex === 0}
                                        title={t.moveTopicUp}
                                      >
                                        <span className="material-symbols-outlined">arrow_upward</span>
                                      </MdIconButton>
                                      <MdIconButton
                                        onClick={() => moveTopic(topicIndex, topicIndex + 1)}
                                        disabled={topicIndex === displayedTopics.length - 1}
                                        title={t.moveTopicDown}
                                      >
                                        <span className="material-symbols-outlined">arrow_downward</span>
                                      </MdIconButton>
                                    </>
                                  )}
                                  <MdIconButton onClick={() => openEditModal('topic', tp)}>
                                    <span className="material-symbols-outlined">edit</span>
                                  </MdIconButton>
                                  <MdIconButton
                                    onClick={() => handleDelete('topic', tp.id, tp.name)}
                                    disabled={deletingId === tp.id}
                                  >
                                    <span className="material-symbols-outlined">delete</span>
                                  </MdIconButton>
                                </div>
                              )}
                            </div>

                            {!isCollapsed && (
                              count === 0 ? (
                                <div className="py-6 text-center text-xs text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-dashed border-[var(--app-border)]">
                                  {t.noGradableWorkNotice}
                                </div>
                              ) : (
                                <md-list className="space-y-1">
                                  {topicActs.map((act, actIndex) =>
                                    renderActivityCard(
                                      act.item,
                                      act.type,
                                      actIndex,
                                      topicActs.length,
                                      () => moveActivity(groupKey, topicActs, actIndex, actIndex - 1),
                                      () => moveActivity(groupKey, topicActs, actIndex, actIndex + 1)
                                    )
                                  )}
                                </md-list>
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
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]">
                        {teachers.length}
                      </span>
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
                              className="flex items-center space-x-3 p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)]"
                            >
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
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]">
                        {students.length} {t.studentsEnrolled}
                      </span>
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
                  {/* Notice Banner */}
                  <div className="p-4 bg-sky-500/10 border border-sky-500/30 rounded-2xl text-sky-700 dark:text-sky-300 text-xs sm:text-sm flex items-start space-x-3">
                    <span className="material-symbols-outlined text-xl flex-shrink-0">info</span>
                    <div>
                      <strong>{t.syncNoticeTitle}</strong> {t.syncNoticeDesc}
                    </div>
                  </div>

                  {/* Select Activity */}
                  <div>
                    {coursework.length === 0 ? (
                      <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-600 dark:text-amber-400">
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
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                          : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl flex-shrink-0">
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
                            <thead className="bg-[var(--md-sys-color-surface-container)] text-xs font-semibold text-[var(--app-text-secondary)] uppercase">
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
                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                            : sub.state === 'TURNED_IN'
                                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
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
                                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                            {selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0
                                              ? `${sub.assignedGrade} / ${selectedWorkForGrading.maxPoints}`
                                              : `${sub.assignedGrade}`}
                                          </span>
                                        ) : sub.draftGrade !== null && sub.draftGrade !== undefined ? (
                                          <span className="font-medium text-amber-600 dark:text-amber-400">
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
                        <span className="material-symbols-outlined text-xl text-amber-500">folder_shared</span>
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
                      <div className="divide-y divide-[var(--app-border)] border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)] overflow-hidden">
                        {driveFiles.map((file) => {
                          const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                          return (
                            <div
                              key={file.id}
                              className="flex items-center justify-between p-3.5 hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
                            >
                              <div className="flex items-center space-x-3 min-w-0 flex-1">
                                <span
                                  className={`material-symbols-outlined text-2xl ${
                                    isFolder ? 'text-amber-500' : 'text-blue-500'
                                  }`}
                                >
                                  {isFolder ? 'folder' : 'description'}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold truncate">{file.name}</p>
                                  <p className="text-[11px] text-[var(--app-text-secondary)]">
                                    {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US') : ''}
                                  </p>
                                </div>
                              </div>
                              {file.webViewLink && (
                                <MdIconButton href={file.webViewLink} target="_blank" title={t.viewFile}>
                                  <span className="material-symbols-outlined text-lg">open_in_new</span>
                                </MdIconButton>
                              )}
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
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-sm font-semibold flex items-center space-x-2">
                      <span className="material-symbols-outlined">check_circle</span>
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
                        <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                          {t.settingsSubtitle}
                        </p>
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

                      <div className="space-y-3">
                        <md-outlined-select
                          label={t.classLevels}
                          value={selectedLevelOption}
                          onChange={(e: any) => setSelectedLevelOption(e.target.value)}
                          style={{ width: '100%' }}
                        >
                          {LEVEL_OPTIONS.map((lvl) => (
                            <md-select-option key={lvl} value={lvl}>
                              <div slot="headline">{lvl}</div>
                            </md-select-option>
                          ))}
                          <md-select-option value="CUSTOM">
                            <div slot="headline">{t.customLevelOption}</div>
                          </md-select-option>
                        </md-outlined-select>

                        {selectedLevelOption === 'CUSTOM' && (
                          <MdFilledTextField
                            label={t.customLevelLabel}
                            value={customLevelText}
                            onInput={(e: any) => setCustomLevelText(e.target.value)}
                            style={{ width: '100%' }}
                          />
                        )}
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

                    <MdDivider />

                    {/* Theme Color in Settings */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                            {t.courseColorTheme}
                          </h5>
                          <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">{t.chooseColorForClass}</p>
                        </div>
                        <div className="w-7 h-7 rounded-full border-2 border-white shadow-xs" style={{ backgroundColor: activeCourseColor }} />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {PRESET_COURSE_COLORS.map((preset) => (
                          <div
                            key={preset.hex}
                            onClick={() => saveCourseColor(preset.hex)}
                            className={`w-8 h-8 rounded-full cursor-pointer transition-transform flex items-center justify-center ${
                              activeCourseColor.toLowerCase() === preset.hex.toLowerCase()
                                ? 'ring-3 ring-offset-2 ring-[var(--app-primary)] scale-110'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: preset.hex }}
                            title={preset.name}
                          >
                            {activeCourseColor.toLowerCase() === preset.hex.toLowerCase() && (
                              <span className="material-symbols-outlined text-white text-sm">check</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* GROUP 3: GRADING */}
                  <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-6">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
                      <div>
                        <h4 className="text-base font-bold flex items-center space-x-2">
                          <span className="material-symbols-outlined text-xl" style={{ color: activeCourseColor }}>grade</span>
                          <span>{t.gradingGroup}</span>
                        </h4>
                        <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                          {t.gradeCalculationHeading} &amp; {t.gradeCategoriesHeading}
                        </p>
                      </div>
                      <MdFilledButton
                        onClick={handleSaveGradingSettings}
                      >
                        <span className="material-symbols-outlined" slot="icon">save</span>
                        {t.saveSettings}
                      </MdFilledButton>
                    </div>

                    {/* Draft Grade for Missing Assignments */}
                    <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between gap-4">
                      <div>
                        <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                          {t.draftGradeMissingHeading}
                        </h5>
                        <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                          {t.applyDraftZero}
                        </p>
                      </div>
                      <MdSwitch
                        selected={draftZeroForMissing}
                        onChange={(e: any) => setDraftZeroForMissing(e.target.selected)}
                      />
                    </div>

                    {/* Overall Grade Calculation */}
                    <div className="space-y-4">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                        {t.gradeCalculationHeading}
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <md-outlined-select
                            label={t.gradeCalculationHeading}
                            value={gradeCalculationType}
                            onChange={(e: any) => setGradeCalculationType(e.target.value)}
                            style={{ width: '100%' }}
                          >
                            <md-select-option value="NONE">
                              <div slot="headline">{t.gradeCalcNone}</div>
                            </md-select-option>
                            <md-select-option value="TOTAL_POINTS">
                              <div slot="headline">{t.gradeCalcTotalPoints}</div>
                            </md-select-option>
                            <md-select-option value="WEIGHTED_CATEGORIES">
                              <div slot="headline">{t.gradeCalcWeighted}</div>
                            </md-select-option>
                          </md-outlined-select>
                        </div>

                        <div className="p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                          <span className="text-xs font-semibold">{t.showOverallGradeToStudents}</span>
                          <MdSwitch
                            selected={showOverallGrade}
                            onChange={(e: any) => setShowOverallGrade(e.target.selected)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Grade Categories */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                          {t.gradeCategoriesHeading}
                        </h5>
                        <span className="text-xs font-semibold text-[var(--app-text-secondary)]">
                          Total weight:{' '}
                          <strong className={gradeCategories.reduce((acc, c) => acc + c.weight, 0) === 100 ? 'text-emerald-600' : 'text-amber-500'}>
                            {gradeCategories.reduce((acc, c) => acc + c.weight, 0)}%
                          </strong>
                        </span>
                      </div>

                      <div className="space-y-2">
                        {gradeCategories.map((cat, idx) => (
                          <div key={idx} className="flex items-center space-x-2">
                            <div className="flex-1">
                              <MdFilledTextField
                                label={t.gradeCategoryName}
                                value={cat.name}
                                onInput={(e: any) => {
                                  const updated = [...gradeCategories];
                                  updated[idx].name = e.target.value;
                                  setGradeCategories(updated);
                                }}
                                style={{ width: '100%' }}
                              />
                            </div>
                            <div className="w-28">
                              <MdFilledTextField
                                type="number"
                                min="0"
                                max="100"
                                label={t.gradeCategoryWeight}
                                value={String(cat.weight)}
                                onInput={(e: any) => {
                                  const updated = [...gradeCategories];
                                  updated[idx].weight = Number(e.target.value);
                                  setGradeCategories(updated);
                                }}
                                style={{ width: '100%' }}
                              />
                            </div>
                            {gradeCategories.length > 1 && (
                              <MdIconButton
                                onClick={() => setGradeCategories(gradeCategories.filter((_, i) => i !== idx))}
                              >
                                <span className="material-symbols-outlined text-red-500">delete</span>
                              </MdIconButton>
                            )}
                          </div>
                        ))}
                      </div>

                      <MdTextButton
                        onClick={() => setGradeCategories([...gradeCategories, { name: 'New Category', weight: 0 }])}
                      >
                        <span className="material-symbols-outlined" slot="icon">add</span>
                        {t.addGradeCategory}
                      </MdTextButton>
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
                      <label className="block text-[11px] font-medium text-[var(--app-text-secondary)] mb-1">
                        {lang === 'vi' ? 'Ngày hạn nộp' : 'Due Date'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowDatePickerModal(true)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs text-[var(--app-text-primary)] hover:border-[var(--app-primary)] transition-colors"
                      >
                        <span className="font-semibold truncate">
                          {formDueDate
                            ? `${formDueDate.day}/${formDueDate.month}/${formDueDate.year}`
                            : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                        </span>
                        <span className="material-symbols-outlined text-base text-[var(--app-icon)]">calendar_month</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[var(--app-text-secondary)] mb-1">
                        {lang === 'vi' ? 'Giờ hạn nộp (Mặt số)' : 'Due Time (Clock Dial)'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowTimePickerModal(true)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs text-[var(--app-text-primary)] hover:border-[var(--app-primary)] transition-colors"
                      >
                        <span className="font-semibold truncate">
                          {formDueTime
                            ? `${String(formDueTime.hours).padStart(2, '0')}:${String(formDueTime.minutes).padStart(2, '0')}`
                            : (lang === 'vi' ? '23:59 (Mặc định)' : '23:59 (Default)')}
                        </span>
                        <span className="material-symbols-outlined text-base text-[var(--app-icon)]">schedule</span>
                      </button>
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
                  {isSubmitting ? t.creating : t.createNow}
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
                        <label className="block text-[11px] font-medium text-[var(--app-text-secondary)] mb-1">
                          {lang === 'vi' ? 'Hạn nộp bài' : 'Due Date'}
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowDatePickerModal(true)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs text-[var(--app-text-primary)] hover:border-[var(--app-primary)] transition-colors"
                        >
                          <span className="font-semibold truncate">
                            {formDueDate
                              ? `${formDueDate.day}/${formDueDate.month}/${formDueDate.year}`
                              : (lang === 'vi' ? 'Không có hạn nộp' : 'No due date')}
                          </span>
                          <span className="material-symbols-outlined text-base text-[var(--app-icon)]">calendar_month</span>
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[var(--app-text-secondary)] mb-1">
                          {lang === 'vi' ? 'Giờ hạn nộp (Mặt số)' : 'Due Time (Clock Dial)'}
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowTimePickerModal(true)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs text-[var(--app-text-primary)] hover:border-[var(--app-primary)] transition-colors"
                        >
                          <span className="font-semibold truncate">
                            {formDueTime
                              ? `${String(formDueTime.hours).padStart(2, '0')}:${String(formDueTime.minutes).padStart(2, '0')}`
                              : (lang === 'vi' ? 'Mặc định (23:59)' : 'Default (23:59)')}
                          </span>
                          <span className="material-symbols-outlined text-base text-[var(--app-icon)]">schedule</span>
                        </button>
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

      {/* MODAL 3: COURSE THEME COLOR PICKER */}
      {showColorPickerModal && selectedCourse && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>palette</span>
                <span>{t.chooseThemeColorTitle}</span>
              </h3>
              <MdIconButton onClick={() => setShowColorPickerModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </MdIconButton>
            </div>

            <p className="text-xs text-[var(--app-text-secondary)] mb-4">
              {selectedCourse.name}
            </p>

            <div className="space-y-4">
              {/* Presets from Database-Managed course_colors */}
              <div>
                <label className="block text-xs font-bold mb-2 text-[var(--app-text-secondary)]">
                  {t.presetColors} ({availableCourseColors.length})
                </label>
                <div className="grid grid-cols-5 gap-2.5">
                  {availableCourseColors.map((preset) => (
                    <div
                      key={preset.hex}
                      onClick={() => setCustomColorInput(preset.hex)}
                      className={`h-9 rounded-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${
                        customColorInput.toLowerCase() === preset.hex.toLowerCase()
                          ? 'ring-2 ring-offset-2 ring-black dark:ring-white scale-105'
                          : ''
                      }`}
                      style={{ backgroundColor: preset.hex }}
                      title={preset.name}
                    >
                      {customColorInput.toLowerCase() === preset.hex.toLowerCase() && (
                        <span className="material-symbols-outlined text-white text-base">check</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom HEX Input */}
              <div>
                <MdFilledTextField
                  label={t.customHexColor}
                  value={customColorInput}
                  onInput={(e: any) => setCustomColorInput(e.target.value)}
                  placeholder="#1967d2"
                  style={{ width: '100%' }}
                />
              </div>

              {/* Add New Color to DB Palette Accordion */}
              <div className="p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--app-title)]">
                    {lang === 'vi' ? 'Thêm màu vào bảng màu' : 'Add color to palette'}
                  </span>
                  <MdIconButton onClick={() => setIsAddingNewColor(!isAddingNewColor)}>
                    <span className="material-symbols-outlined text-base">
                      {isAddingNewColor ? 'expand_less' : 'add'}
                    </span>
                  </MdIconButton>
                </div>

                {isAddingNewColor && (
                  <div className="space-y-2 pt-1">
                    <MdFilledTextField
                      label={lang === 'vi' ? 'Tên màu' : 'Color Name'}
                      value={newColorName}
                      onInput={(e: any) => setNewColorName(e.target.value)}
                      style={{ width: '100%' }}
                    />
                    <div className="flex items-center space-x-2">
                      <MdFilledTextField
                        label={lang === 'vi' ? 'Mã HEX' : 'HEX Code'}
                        value={newColorHex}
                        onInput={(e: any) => setNewColorHex(e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <MdFilledButton
                        onClick={async () => {
                          if (!newColorName.trim() || !newColorHex.trim()) return;
                          const ok = await addCourseColor(newColorName, newColorHex);
                          if (ok) {
                            setCustomColorInput(newColorHex);
                            setNewColorName('');
                            setIsAddingNewColor(false);
                          }
                        }}
                      >
                        {lang === 'vi' ? 'Lưu' : 'Save'}
                      </MdFilledButton>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-[var(--app-border)]">
                <MdTextButton onClick={resetCourseColor}>
                  {t.resetColor}
                </MdTextButton>
                <div className="flex items-center space-x-2">
                  <MdTextButton onClick={() => setShowColorPickerModal(false)}>
                    {t.cancel}
                  </MdTextButton>
                  <MdFilledButton
                    onClick={() => {
                      saveCourseColor(customColorInput);
                      setShowColorPickerModal(false);
                      showSnackbar(lang === 'vi' ? 'Đã áp dụng màu chủ đề' : 'Theme color applied', 'success');
                    }}
                    style={{ backgroundColor: customColorInput }}
                  >
                    {t.applyColor}
                  </MdFilledButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: MD3 DATE PICKER */}
      {showDatePickerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <MdDatePicker
            value={formDueDate}
            onChange={(val) => {
              setFormDueDate(val);
              setShowDatePickerModal(false);
            }}
            onClose={() => setShowDatePickerModal(false)}
            title={lang === 'vi' ? 'Chọn ngày hạn nộp' : 'Select due date'}
            lang={lang}
          />
        </div>
      )}

      {/* MODAL 5: MD3 TIME PICKER (DIAL) */}
      {showTimePickerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <MdTimePicker
            value={formDueTime}
            onChange={(val) => {
              setFormDueTime(val);
              setShowTimePickerModal(false);
            }}
            onClose={() => setShowTimePickerModal(false)}
            title={lang === 'vi' ? 'Chọn giờ hạn nộp' : 'Select due time'}
            lang={lang}
          />
        </div>
      )}
    </div>
  );
}
