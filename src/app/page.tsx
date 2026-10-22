'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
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
import { translations, Language, PRESET_COURSE_COLORS } from '@/lib/i18n';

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

export default function HomePage() {
  // Theme & Language State
  const [lang, setLang] = useState<Language>('en');
  const [isDark, setIsDark] = useState(false);
  const t = useMemo(() => translations[lang], [lang]);

  // Auth State
  const [authStatus, setAuthStatus] = useState<{
    authenticated: boolean;
    user: { userId: string; email: string; name: string; picture?: string; role?: string } | null;
    supabaseConfigured: boolean;
  }>({
    authenticated: false,
    user: null,
    supabaseConfigured: false,
  });
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Courses State
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<ClassroomCourse | null>(null);

  // Per-course custom color mapping: { [courseId]: string }
  const [courseColors, setCourseColors] = useState<{ [courseId: string]: string }>({});
  const [showColorPickerModal, setShowColorPickerModal] = useState(false);
  const [customColorInput, setCustomColorInput] = useState('#1967d2');

  // Top Navigation View: 'classes' | 'templates' | 'profile'
  const [currentNav, setCurrentNav] = useState<'classes' | 'templates' | 'profile'>('classes');

  // Template Courses State
  const [templateCourses, setTemplateCourses] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [deployingTemplateId, setDeployingTemplateId] = useState<string | null>(null);
  const [deploySuccessMessage, setDeploySuccessMessage] = useState<string | null>(null);
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);
  const [tmplTitle, setTmplTitle] = useState('');
  const [tmplCode, setTmplCode] = useState('');
  const [tmplSection, setTmplSection] = useState('');
  const [tmplDescription, setTmplDescription] = useState('');
  const [tmplColor, setTmplColor] = useState('#ab2124');
  const [templateModalError, setTemplateModalError] = useState<string | null>(null);
  const tmplTitleRef = useRef<any>(null);
  const tmplCodeRef = useRef<any>(null);
  const tmplSectionRef = useRef<any>(null);
  const tmplDescRef = useRef<any>(null);

  // Google Meet URL derived strictly from room field if it contains a meet link
  const meetUrl = useMemo(() => {
    if (!selectedCourse?.room) return null;
    const roomText = selectedCourse.room.trim();
    if (roomText.toLowerCase().includes('meet.google.com')) {
      return roomText.startsWith('http') ? roomText : `https://${roomText}`;
    }
    return null;
  }, [selectedCourse]);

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
  const [courseLevels, setCourseLevels] = useState<{ [courseId: string]: string }>({});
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
  const [linkCopied, setLinkCopied] = useState(false);

  // Topic Collapsible State: { [topicId: string]: boolean }
  const [collapsedTopics, setCollapsedTopics] = useState<{ [topicId: string]: boolean }>({});

  // Activity Sort & Custom Order State
  const [activitySortMode, setActivitySortMode] = useState<'CHRONO_ASC' | 'CHRONO_DESC' | 'TITLE_ASC'>('CHRONO_ASC');
  const [customActivityOrders, setCustomActivityOrders] = useState<{ [groupKey: string]: string[] }>({});
  const [customTopicOrders, setCustomTopicOrders] = useState<{ [courseId: string]: string[] }>({});

  // Active Tab: 0 = Stream, 1 = Classwork, 2 = People, 3 = Grades, 4 = Calendar, 5 = Drive, 6 = Settings
  const [activeTabIndex, setActiveTabIndex] = useState(0);

  // Teachers State (for People tab)
  const [teachers, setTeachers] = useState<ClassroomTeacher[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);

  // Stream / Announcements State
  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);
  const [announcementText, setAnnouncementText] = useState('');
  const [streamPostError, setStreamPostError] = useState<string | null>(null);
  const announcementRef = useRef<any>(null);
  const [isPostingAnnouncement, setIsPostingAnnouncement] = useState(false);

  // Drive State
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [loadingDriveFiles, setLoadingDriveFiles] = useState(false);
  const [driveShareEmail, setDriveShareEmail] = useState('');
  const [isSharingDrive, setIsSharingDrive] = useState(false);
  const [driveShareSuccess, setDriveShareSuccess] = useState<string | null>(null);

  // Quick code copy feedback
  const [codeCopied, setCodeCopied] = useState(false);

  // Topics & Coursework & Materials
  const [topics, setTopics] = useState<ClassroomTopic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('ALL');
  const [needReauth, setNeedReauth] = useState(false);

  const [coursework, setCoursework] = useState<ClassroomCourseWork[]>([]);
  const [loadingCoursework, setLoadingCoursework] = useState(false);

  const [materials, setMaterials] = useState<ClassroomMaterial[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Create Modal
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [createModalType, setCreateModalType] = useState<ActivityType | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formMaxPoints, setFormMaxPoints] = useState(100);
  const [formTopicId, setFormTopicId] = useState('');
  const [formQuestionType, setFormQuestionType] = useState<'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION'>('SHORT_ANSWER_QUESTION');
  const [formChoices, setFormChoices] = useState<string[]>(['Option 1', 'Option 2']);
  const [formLink, setFormLink] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Modal
  const [editingItem, setEditingItem] = useState<{
    type: 'coursework' | 'material' | 'topic';
    id: string;
    item: any;
  } | null>(null);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Grade Sync State
  const [selectedWorkForGrading, setSelectedWorkForGrading] = useState<ClassroomCourseWork | null>(null);
  const [submissions, setSubmissions] = useState<ClassroomSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradeInputs, setGradeInputs] = useState<{ [submissionId: string]: string }>({});
  const [returnToStudent, setReturnToStudent] = useState<{ [submissionId: string]: boolean }>({});
  const [syncingMap, setSyncingMap] = useState<{ [submissionId: string]: boolean }>({});
  const [lastSyncResult, setLastSyncResult] = useState<{
    submissionId: string;
    success: boolean;
    message: string;
    timestamp: string;
  } | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<{
    connected: boolean;
    allTablesReady: boolean;
    missingTables: string[];
  } | null>(null);

  // 1. Initialize Theme & Language from localStorage on client
  useEffect(() => {
    // Check Supabase health
    fetch('/api/supabase/status')
      .then((r) => r.json())
      .then((data) => setSupabaseStatus(data))
      .catch((e) => console.warn('Supabase status check failed:', e));

    // Theme
    const savedTheme = localStorage.getItem('vwr_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldBeDark = savedTheme ? savedTheme === 'dark' : prefersDark;
    setIsDark(shouldBeDark);
    if (shouldBeDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Language (Default: 'en')
    const savedLang = localStorage.getItem('vwr_lang') as Language;
    if (savedLang === 'vi' || savedLang === 'en') {
      setLang(savedLang);
    }

    // Check error param from URL
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const err = urlParams.get('error');
      const email = urlParams.get('email');
      const detail = urlParams.get('detail');
      if (err === 'unauthorized_teacher') {
        setErrorMessage(
          email
            ? `${t.unauthorizedTeacherError} (${email})`
            : t.unauthorizedTeacherError
        );
      } else if (err === 'supabase_not_configured') {
        setErrorMessage(t.supabaseNotConfiguredError);
      } else if (err === 'database_error') {
        setErrorMessage(
          detail
            ? `${t.databaseConnectionError}: ${detail}`
            : t.databaseConnectionError
        );
      }
    } catch (e) {
      // ignore
    }

    // Saved Course Colors
    try {
      const savedColors = localStorage.getItem('vwr_course_colors');
      if (savedColors) {
        setCourseColors(JSON.parse(savedColors));
      }
    } catch (e) {
      console.warn('Failed to load course colors:', e);
    }

    // Saved Course Levels
    try {
      const savedLevels = localStorage.getItem('vwr_course_levels');
      if (savedLevels) {
        setCourseLevels(JSON.parse(savedLevels));
      }
    } catch (e) {
      console.warn('Failed to load course levels:', e);
    }

    // Saved Activity Sorting & Custom Ordering
    try {
      const savedSort = localStorage.getItem('vwr_activity_sort');
      if (savedSort) setActivitySortMode(savedSort as any);
      const savedActOrders = localStorage.getItem('vwr_activity_orders');
      if (savedActOrders) setCustomActivityOrders(JSON.parse(savedActOrders));
      const savedTopOrders = localStorage.getItem('vwr_topic_orders');
      if (savedTopOrders) setCustomTopicOrders(JSON.parse(savedTopOrders));
    } catch (e) {
      console.warn('Failed to load custom activity/topic orders:', e);
    }

    fetchAuth();
  }, []);

  function toggleTheme() {
    const nextDark = !isDark;
    setIsDark(nextDark);
    localStorage.setItem('vwr_theme', nextDark ? 'dark' : 'light');
    if (nextDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  function changeLanguage(newLang: Language) {
    setLang(newLang);
    localStorage.setItem('vwr_lang', newLang);
  }

  // 2. Fetch Authentication
  async function fetchAuth() {
    setLoadingAuth(true);
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setAuthStatus(data);
      if (data.authenticated) {
        loadCourses();
      } else if (data.unauthorizedTeacher) {
        setErrorMessage(
          data.email
            ? `${t.unauthorizedTeacherError} (${data.email})`
            : t.unauthorizedTeacherError
        );
      }
    } catch (err) {
      console.error('Failed to load auth:', err);
    } finally {
      setLoadingAuth(false);
    }
  }

  // 3. Fetch courses
  async function loadCourses() {
    setLoadingCourses(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/classroom/courses');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Failed to load courses');
      setCourses(data.courses || []);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoadingCourses(false);
    }
  }

  // Load Template Courses
  async function loadTemplateCourses() {
    setLoadingTemplates(true);
    try {
      const res = await fetch('/api/templates/courses');
      const data = await res.json();
      setTemplateCourses(data.templates || []);
    } catch (err) {
      console.warn('Failed to load templates:', err);
    } finally {
      setLoadingTemplates(false);
    }
  }

  function toggleTopicCollapse(topicId: string) {
    setCollapsedTopics((prev) => ({
      ...prev,
      [topicId]: !prev[topicId],
    }));
  }

  function expandAllTopics() {
    setCollapsedTopics({});
  }

  function collapseAllTopics() {
    const allCollapsed: { [id: string]: boolean } = {};
    topics.forEach((tp) => {
      allCollapsed[tp.id] = true;
    });
    setCollapsedTopics(allCollapsed);
  }

  async function handleDeployTemplate(templateId: string) {
    setDeployingTemplateId(templateId);
    setDeploySuccessMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/templates/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to deploy template');
      setDeploySuccessMessage(t.deploySuccess);
      await loadCourses();
      setCurrentNav('classes');
      if (data.course) {
        selectCourse(data.course);
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setDeployingTemplateId(null);
    }
  }

  async function handleCreateTemplate(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const title = (tmplTitle || tmplTitleRef.current?.value || '').trim();
    if (!title) {
      alert(lang === 'vi' ? 'Vui lòng nhập tên khóa học mẫu' : 'Please enter a template class title');
      return;
    }
    const code = (tmplCode || tmplCodeRef.current?.value || '').trim() || undefined;
    const section = (tmplSection || tmplSectionRef.current?.value || '').trim() || undefined;
    const description = (tmplDescription || tmplDescRef.current?.value || '').trim() || undefined;

    setIsSubmitting(true);
    setTemplateModalError(null);
    try {
      const res = await fetch('/api/templates/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          code,
          section,
          description,
          theme_color: tmplColor || '#ab2124',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create template');
      setShowCreateTemplateModal(false);
      setTmplTitle('');
      setTmplCode('');
      setTmplSection('');
      setTmplDescription('');
      if (tmplTitleRef.current) tmplTitleRef.current.value = '';
      if (tmplCodeRef.current) tmplCodeRef.current.value = '';
      if (tmplSectionRef.current) tmplSectionRef.current.value = '';
      if (tmplDescRef.current) tmplDescRef.current.value = '';
      await loadTemplateCourses();
    } catch (err: any) {
      setTemplateModalError(err.message);
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Calendar Date Navigation & Event Helpers
  function prevCalMonth() {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  }

  function nextCalMonth() {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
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

  // Settings Save Handlers
  async function handleSaveClassDetails(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse) return;
    setIsSavingSettings(true);
    setSettingsSuccessMessage(null);
    setErrorMessage(null);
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

      // Save Level mapping
      const finalLevel = selectedLevelOption === 'CUSTOM' ? customLevelText.trim() : selectedLevelOption;
      const updatedLevels = { ...courseLevels, [selectedCourse.id]: finalLevel };
      setCourseLevels(updatedLevels);
      try {
        localStorage.setItem('vwr_course_levels', JSON.stringify(updatedLevels));
      } catch (_) {}

      setSettingsSuccessMessage(t.classDetailsSaved);
      setSelectedCourse(data.course);
      setCourses((prev) => prev.map((c) => (c.id === data.course.id ? data.course : c)));
      setTimeout(() => setSettingsSuccessMessage(null), 3500);
    } catch (err: any) {
      setErrorMessage(err.message);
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

  // 4. Select a Course
  function selectCourse(course: ClassroomCourse) {
    setSelectedCourse(course);
    setSettingsName(course.name || '');
    setSettingsSection(course.section || '');
    setSettingsSubject(course.descriptionHeading || '');
    setSettingsRoom(course.room || '');
    setSettingsDescription(course.description || '');

    // Initialize course level from saved settings
    const savedLevelsStr = typeof window !== 'undefined' ? localStorage.getItem('vwr_course_levels') : null;
    let currentLevels = courseLevels;
    if (savedLevelsStr) {
      try {
        currentLevels = JSON.parse(savedLevelsStr);
      } catch (_) {}
    }
    const courseLevel = currentLevels[course.id] || '';
    if (LEVEL_OPTIONS.includes(courseLevel as any)) {
      setSelectedLevelOption(courseLevel);
      setCustomLevelText('');
    } else if (courseLevel) {
      setSelectedLevelOption('CUSTOM');
      setCustomLevelText(courseLevel);
    } else {
      setSelectedLevelOption(LEVEL_OPTIONS[0]);
      setCustomLevelText('');
    }

    setSettingsSuccessMessage(null);

    loadStudents(course.id);
    loadTeachers(course.id);
    loadTopics(course.id);
    loadCoursework(course.id);
    loadMaterials(course.id);
    loadAnnouncements(course.id);
    if (course.teacherFolder?.id) {
      loadDriveFiles(course.id, course.teacherFolder.id);
    } else {
      setDriveFiles([]);
    }
    setSelectedWorkForGrading(null);
    setSubmissions([]);
    setLastSyncResult(null);

    // Initialize custom color input with saved color or default
    const existingColor = courseColors[course.id] || (isDark ? '#ffc000' : '#ab2124');
    setCustomColorInput(existingColor);
  }

  // Save per-course custom color
  function saveCourseColor(colorHex: string) {
    if (!selectedCourse) return;
    const updated = { ...courseColors, [selectedCourse.id]: colorHex };
    setCourseColors(updated);
    localStorage.setItem('vwr_course_colors', JSON.stringify(updated));
    setShowColorPickerModal(false);
  }

  function resetCourseColor() {
    if (!selectedCourse) return;
    const updated = { ...courseColors };
    delete updated[selectedCourse.id];
    setCourseColors(updated);
    localStorage.setItem('vwr_course_colors', JSON.stringify(updated));
    setShowColorPickerModal(false);
  }

  // Current active course theme color
  const activeCourseColor = useMemo(() => {
    if (!selectedCourse) return isDark ? '#ffc000' : '#ab2124';
    return courseColors[selectedCourse.id] || (isDark ? '#ffc000' : '#ab2124');
  }, [selectedCourse, courseColors, isDark]);

  // 5. Load Students
  async function loadStudents(courseId: string) {
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/students`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Failed to load students');
      setStudents(data.students || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingStudents(false);
    }
  }

  // Load Teachers
  async function loadTeachers(courseId: string) {
    setLoadingTeachers(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/teachers`);
      const data = await res.json();
      setTeachers(data.teachers || []);
    } catch (err: any) {
      console.warn('Failed to load teachers:', err);
    } finally {
      setLoadingTeachers(false);
    }
  }

  // Load Announcements (Stream)
  async function loadAnnouncements(courseId: string) {
    setLoadingAnnouncements(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/announcements`);
      const data = await res.json();
      setAnnouncements(data.announcements || []);
      if (data.needReauth) setNeedReauth(true);
    } catch (err: any) {
      console.warn('Failed to load announcements:', err);
    } finally {
      setLoadingAnnouncements(false);
    }
  }

  // Post Announcement (Stream)
  async function handlePostAnnouncement(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const textToPost = (announcementText || announcementRef.current?.value || '').trim();
    if (!textToPost) {
      alert(lang === 'vi' ? 'Vui lòng nhập nội dung thông báo' : 'Please enter announcement content');
      return;
    }
    if (!selectedCourse) return;
    setIsPostingAnnouncement(true);
    setStreamPostError(null);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToPost }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Failed to post announcement');
      setAnnouncementText('');
      if (announcementRef.current) {
        announcementRef.current.value = '';
      }
      await loadAnnouncements(selectedCourse.id);
    } catch (err: any) {
      setStreamPostError(err.message);
      setErrorMessage(err.message);
    } finally {
      setIsPostingAnnouncement(false);
    }
  }

  // Load Drive Files
  async function loadDriveFiles(courseId: string, folderId: string) {
    setLoadingDriveFiles(true);
    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/drive?folderId=${encodeURIComponent(folderId)}`
      );
      const data = await res.json();
      setDriveFiles(data.files || []);
      if (data.needReauth) setNeedReauth(true);
    } catch (err: any) {
      console.warn('Failed to load drive files:', err);
    } finally {
      setLoadingDriveFiles(false);
    }
  }

  // Share Drive Folder with Teacher
  async function handleShareDriveFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse?.teacherFolder?.id || !driveShareEmail.trim()) return;
    setIsSharingDrive(true);
    setDriveShareSuccess(null);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/drive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folderId: selectedCourse.teacherFolder.id,
          email: driveShareEmail.trim(),
          role: 'writer',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Failed to share folder');
      setDriveShareSuccess(data.message || t.sharedSuccess);
      setDriveShareEmail('');
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSharingDrive(false);
    }
  }

  // Copy class code to clipboard
  function handleCopyCode(code: string) {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2500);
  }

  // 6. Load Topics
  async function loadTopics(courseId: string) {
    setLoadingTopics(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/topics`);
      const data = await res.json();
      if (data.needReauth) {
        setNeedReauth(true);
      }
      if (res.ok && data.topics) {
        setTopics(data.topics || []);
      }
    } catch (err) {
      console.error('Failed to load topics:', err);
    } finally {
      setLoadingTopics(false);
    }
  }

  // 7. Load Coursework
  async function loadCoursework(courseId: string) {
    setLoadingCoursework(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Failed to load coursework');
      setCoursework(data.coursework || []);
      if (data.coursework?.length > 0 && !selectedWorkForGrading) {
        selectWorkForGrading(courseId, data.coursework[0]);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`${t.tabClasswork}: ${err.message}`);
    } finally {
      setLoadingCoursework(false);
    }
  }

  // 8. Load Materials
  async function loadMaterials(courseId: string) {
    setLoadingMaterials(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/materials`);
      const data = await res.json();
      if (data.needReauth) {
        setNeedReauth(true);
      }
      if (res.ok && data.materials) {
        setMaterials(data.materials || []);
      }
    } catch (err) {
      console.error('Failed to load materials:', err);
    } finally {
      setLoadingMaterials(false);
    }
  }

  // 9. Select Coursework for Grading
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
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingSubmissions(false);
    }
  }

  // 10. Open Create Modal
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
  }

  // 11. Handle Create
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
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to create activity');
        await loadCoursework(selectedCourse.id);
      }

      setCreateModalType(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // 12. Open Edit Modal
  function openEditModal(type: 'coursework' | 'material' | 'topic', item: any) {
    setEditingItem({ type, id: item.id, item });
    if (type === 'topic') {
      setFormTitle(item.name);
    } else {
      setFormTitle(item.title);
      setFormDescription(item.description || '');
      setFormMaxPoints(item.maxPoints && item.maxPoints > 0 ? item.maxPoints : 0);
      setFormTopicId(item.topicId || '');
    }
  }

  // 13. Handle Edit Submit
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
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.details || data.error || 'Failed to update coursework');
        await loadCoursework(selectedCourse.id);
      }

      setEditingItem(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // 14. Handle Delete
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
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  // 15. Grade Sync Runner
  async function handleSyncGrade(submission: ClassroomSubmission) {
    if (!selectedCourse || !selectedWorkForGrading) return;

    const rawGrade = gradeInputs[submission.id];
    if (rawGrade === undefined || rawGrade.trim() === '') {
      alert('Please enter a grade to sync');
      return;
    }

    const gradeNumber = Number(rawGrade);
    if (isNaN(gradeNumber) || gradeNumber < 0) {
      alert('Grade must be a valid number >= 0');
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
      if (!res.ok) {
        throw new Error(data.details || data.error || t.syncFailed);
      }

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

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  }

  // Topic filter & Unified activities logic
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const knownTopicIds = useMemo(() => new Set(topics.map((t) => t.id)), [topics]);

  // Combine coursework and materials into unified activity list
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
    const newOrder = newTopics.map((t) => t.id);
    const updated = { ...customTopicOrders, [selectedCourse.id]: newOrder };
    setCustomTopicOrders(updated);
    try {
      localStorage.setItem('vwr_topic_orders', JSON.stringify(updated));
    } catch (_) {}
  }

  const displayedTopics = useMemo(() => {
    const filtered = selectedTopicFilter === 'ALL'
      ? topics
      : topics.filter((t) => t.id === selectedTopicFilter);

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
    const topicName = item.topicId ? (topicMap.get(item.topicId)?.name || t.topic) : null;

    return (
      <div
        key={item.id}
        className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] hover:border-[var(--md-sys-color-outline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors shadow-xs"
      >
        <div className="flex items-start space-x-3">
          <div className="mt-0.5 p-2 rounded-xl bg-[var(--md-sys-color-surface-container)] flex-shrink-0">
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
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <h4 className="text-sm font-bold">{item.title}</h4>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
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
                <span className="text-[10px] font-semibold text-[var(--app-text-secondary)]">
                  {item.maxPoints && item.maxPoints > 0 ? `${item.maxPoints} pts` : t.ungraded}
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-xs text-[var(--app-text-secondary)] line-clamp-1 mt-1">{item.description}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-1 self-end sm:self-center">
          {onMoveUp && (
            <md-icon-button
              onClick={onMoveUp}
              disabled={index === 0}
              title={t.moveUp}
            >
              <span className="material-symbols-outlined text-base">arrow_upward</span>
            </md-icon-button>
          )}
          {onMoveDown && (
            <md-icon-button
              onClick={onMoveDown}
              disabled={index !== undefined && totalInGroup !== undefined && index === totalInGroup - 1}
              title={t.moveDown}
            >
              <span className="material-symbols-outlined text-base">arrow_downward</span>
            </md-icon-button>
          )}

          {!isMaterial && (
            <md-outlined-button
              onClick={() => {
                selectWorkForGrading(selectedCourse!.id, item);
                setActiveTabIndex(3);
              }}
            >
              <span className="material-symbols-outlined" slot="icon">grade</span>
              {t.syncGradeBtn}
            </md-outlined-button>
          )}

          {item.alternateLink && (
            <md-icon-button href={item.alternateLink} target="_blank">
              <span className="material-symbols-outlined">open_in_new</span>
            </md-icon-button>
          )}

          <md-icon-button onClick={() => openEditModal(type, item)}>
            <span className="material-symbols-outlined">edit</span>
          </md-icon-button>

          <md-icon-button
            onClick={() => handleDelete(type, item.id, item.title)}
            disabled={deletingId === item.id}
          >
            <span className="material-symbols-outlined">delete</span>
          </md-icon-button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--app-bg)] text-[var(--app-text-primary)] transition-colors duration-200">
      {/* Material Design 3 Top App Bar */}
      <header className="sticky top-0 z-40 bg-[var(--app-card-bg)] border-b border-[var(--app-border)] shadow-xs">
        <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Brand Title */}
          <div
            className="flex items-center space-x-3 cursor-pointer select-none"
            onClick={() => {
              setCurrentNav('classes');
              setSelectedCourse(null);
            }}
          >
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm transition-colors flex-shrink-0"
              style={{ backgroundColor: activeCourseColor }}
            >
              <span className="material-symbols-outlined text-2xl">school</span>
            </div>
            <div>
              <span className="text-base sm:text-lg font-bold tracking-tight block leading-tight">
                {t.appTitle}
              </span>
            </div>
          </div>

          {/* Center Top MD3 Navigation */}
          {authStatus.authenticated && (
            <nav className="hidden sm:flex items-center space-x-1">
              <md-text-button
                onClick={() => {
                  setCurrentNav('classes');
                  setSelectedCourse(null);
                }}
                style={{
                  borderBottom: currentNav === 'classes' ? `3px solid ${activeCourseColor}` : '3px solid transparent',
                  borderRadius: '12px 12px 0 0',
                  fontWeight: currentNav === 'classes' ? 'bold' : 'normal',
                }}
              >
                <span className="material-symbols-outlined" slot="icon">school</span>
                {t.navClasses}
              </md-text-button>
              <md-text-button
                onClick={() => {
                  setCurrentNav('templates');
                  if (templateCourses.length === 0) loadTemplateCourses();
                }}
                style={{
                  borderBottom: currentNav === 'templates' ? `3px solid ${activeCourseColor}` : '3px solid transparent',
                  borderRadius: '12px 12px 0 0',
                  fontWeight: currentNav === 'templates' ? 'bold' : 'normal',
                }}
              >
                <span className="material-symbols-outlined" slot="icon">layers</span>
                {t.navTemplates}
              </md-text-button>
              <md-text-button
                onClick={() => setCurrentNav('profile')}
                style={{
                  borderBottom: currentNav === 'profile' ? `3px solid ${activeCourseColor}` : '3px solid transparent',
                  borderRadius: '12px 12px 0 0',
                  fontWeight: currentNav === 'profile' ? 'bold' : 'normal',
                }}
              >
                <span className="material-symbols-outlined" slot="icon">account_circle</span>
                {t.navProfile}
              </md-text-button>
            </nav>
          )}

          {/* Right Controls: Supabase Status, Dark Mode Switch, Language Switch, Profile */}
          <div className="flex items-center space-x-2.5">
            {/* Supabase Status Pill */}
            {supabaseStatus?.connected && (
              <div
                className={`hidden lg:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                  supabaseStatus.allTablesReady
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
                }`}
                title={
                  supabaseStatus.allTablesReady
                    ? t.supabaseActive
                    : `${t.supabaseSchemaPending}: ${supabaseStatus.missingTables.join(', ')}`
                }
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    supabaseStatus.allTablesReady ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                  }`}
                />
                <span className="font-semibold">
                  {supabaseStatus.allTablesReady ? t.supabaseActive : t.supabaseSchemaPending}
                </span>
              </div>
            )}

            {/* Language Switch - MD3 */}
            <div
              className="flex items-center space-x-1.5 cursor-pointer select-none bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] border border-[var(--app-border)] px-2.5 py-1 rounded-full transition-colors"
              onClick={() => changeLanguage(lang === 'en' ? 'vi' : 'en')}
              title={lang === 'vi' ? 'Chuyển sang English' : 'Chuyển sang Tiếng Việt'}
            >
              <span className={`text-xs font-bold transition-colors ${lang === 'en' ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)] opacity-50'}`}>
                EN
              </span>
              <md-switch
                selected={lang === 'vi'}
                onClick={(e: any) => {
                  e.stopPropagation();
                  changeLanguage(lang === 'en' ? 'vi' : 'en');
                }}
              />
              <span className={`text-xs font-bold transition-colors ${lang === 'vi' ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)] opacity-50'}`}>
                VI
              </span>
            </div>

            {/* Dark Mode MD3 Switch */}
            <div className="flex items-center space-x-1.5" title={isDark ? t.darkMode : t.lightMode}>
              <span className="material-symbols-outlined text-lg text-[var(--app-text-secondary)]">
                {isDark ? 'dark_mode' : 'light_mode'}
              </span>
              <md-switch
                selected={isDark}
                icons
                onClick={toggleTheme}
              />
            </div>

            {/* Auth Profile / Sign In */}
            {loadingAuth ? (
              <md-circular-progress indeterminate style={{ width: '28px', height: '28px' }} />
            ) : authStatus.authenticated && authStatus.user ? (
              <div
                onClick={() => setCurrentNav('profile')}
                className="cursor-pointer flex items-center space-x-2 bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] border border-[var(--app-border)] pl-1 pr-1.5 py-0.5 rounded-full transition-colors"
                title={t.teacherProfile}
              >
                {authStatus.user.picture ? (
                  <img
                    src={authStatus.user.picture}
                    alt={authStatus.user.name}
                    className="w-7 h-7 rounded-full object-cover ring-1 ring-white/20"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center text-xs font-bold">
                    {authStatus.user.name.charAt(0)}
                  </div>
                )}
                <span className="text-xs font-medium hidden md:inline truncate max-w-[120px]">
                  {authStatus.user.name}
                </span>
                <md-icon-button
                  onClick={(e: any) => {
                    e.stopPropagation();
                    handleLogout();
                  }}
                  title={t.signOut}
                >
                  <span className="material-symbols-outlined">logout</span>
                </md-icon-button>
              </div>
            ) : (
              <md-filled-button href="/api/auth/google">
                <span className="material-symbols-outlined" slot="icon">login</span>
                {t.signInWithGoogle}
              </md-filled-button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Sub-bar */}
        {authStatus.authenticated && (
          <div className="sm:hidden flex items-center justify-around border-t border-[var(--app-border)] bg-[var(--app-card-bg)] px-2 py-1">
            <md-text-button
              onClick={() => {
                setCurrentNav('classes');
                setSelectedCourse(null);
              }}
              style={{
                fontWeight: currentNav === 'classes' ? 'bold' : 'normal',
                color: currentNav === 'classes' ? activeCourseColor : undefined,
              }}
            >
              <span className="material-symbols-outlined" slot="icon">school</span>
              {t.navClasses}
            </md-text-button>
            <md-text-button
              onClick={() => {
                setCurrentNav('templates');
                if (templateCourses.length === 0) loadTemplateCourses();
              }}
              style={{
                fontWeight: currentNav === 'templates' ? 'bold' : 'normal',
                color: currentNav === 'templates' ? activeCourseColor : undefined,
              }}
            >
              <span className="material-symbols-outlined" slot="icon">layers</span>
              {t.navTemplates}
            </md-text-button>
            <md-text-button
              onClick={() => setCurrentNav('profile')}
              style={{
                fontWeight: currentNav === 'profile' ? 'bold' : 'normal',
                color: currentNav === 'profile' ? activeCourseColor : undefined,
              }}
            >
              <span className="material-symbols-outlined" slot="icon">account_circle</span>
              {t.navProfile}
            </md-text-button>
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-start space-x-3 text-red-600 dark:text-red-400">
            <span className="material-symbols-outlined mt-0.5">error</span>
            <div className="flex-1 text-sm">{errorMessage}</div>
          </div>
        )}

        {/* State 1: Not Authenticated */}
        {!authStatus.authenticated && !loadingAuth && (
          <div className="max-w-2xl mx-auto my-12 p-8 sm:p-12 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center shadow-lg">
            <div
              className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center text-white mb-6 shadow-md"
              style={{ backgroundColor: activeCourseColor }}
            >
              <span className="material-symbols-outlined text-3xl">local_library</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-3">{t.signInWithGoogle}</h1>
            <p className="text-[var(--app-text-secondary)] text-sm sm:text-base mb-8 max-w-md mx-auto">
              {t.signInDesc}
            </p>
            <md-filled-button href="/api/auth/google" style={{ height: '48px', fontSize: '15px' }}>
              <span className="material-symbols-outlined" slot="icon">account_circle</span>
              {t.continueWithGoogle}
            </md-filled-button>
          </div>
        )}

        {/* State 2: Authenticated View */}
        {authStatus.authenticated && (
          <div className="space-y-6">
            {/* VIEW 1: CLASSES */}
            {currentNav === 'classes' && (
              <div className="space-y-6">
                {!selectedCourse ? (
                  <div>
                    <div className="flex items-center justify-between pb-4">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-bold flex items-center space-x-2">
                          <span className="material-symbols-outlined text-2xl" style={{ color: activeCourseColor }}>school</span>
                          <span>{t.coursesTitle}</span>
                        </h2>
                      </div>
                    </div>

                    {loadingCourses ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="h-64 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] animate-pulse" />
                        ))}
                      </div>
                    ) : courses.length === 0 ? (
                      <div className="p-12 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center text-sm text-[var(--app-text-secondary)]">
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-40 block">school</span>
                        {t.noCoursesFound}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {courses.map((course) => {
                          const thisCourseColor = courseColors[course.id] || (isDark ? '#ffc000' : '#ab2124');
                          return (
                            <div
                              key={course.id}
                              onClick={() => selectCourse(course)}
                              className="group cursor-pointer rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between"
                              style={{ minHeight: '270px' }}
                            >
                              {/* Card Top Banner - Google Classroom Signature Header */}
                              <div
                                className="p-5 text-white relative transition-all duration-300"
                                style={{ backgroundColor: thisCourseColor }}
                              >
                                <div className="pr-12">
                                  <h3 className="font-bold text-lg leading-snug line-clamp-2 group-hover:underline">
                                    {course.name}
                                  </h3>
                                  <p className="text-xs text-white/90 truncate mt-1">
                                    {[course.section, courseLevels[course.id], course.descriptionHeading].filter(Boolean).join(' • ')}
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
                              <div className="p-5 pt-8 flex-1 flex flex-col justify-between">
                                <div className="space-y-2 text-xs text-[var(--app-text-secondary)]">
                                  {course.room && (
                                    <div className="flex items-center space-x-1.5">
                                      <span className="material-symbols-outlined text-base">meeting_room</span>
                                      <span>{course.room}</span>
                                    </div>
                                  )}
                                  {course.enrollmentCode && (
                                    <div className="flex items-center space-x-1.5 font-mono text-xs">
                                      <span className="material-symbols-outlined text-base">pin</span>
                                      <span>{t.courseCode}: <strong>{course.enrollmentCode}</strong></span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Card Footer Actions */}
                              <div className="px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                                <span className="text-xs font-semibold text-[var(--app-primary)]">
                                  {t.selectCoursePrompt}
                                </span>
                                <div className="flex items-center space-x-0.5" onClick={(e) => e.stopPropagation()}>
                                  {course.alternateLink && (
                                    <md-icon-button href={course.alternateLink} target="_blank" title={t.openInClassroom}>
                                      <span className="material-symbols-outlined text-base">open_in_new</span>
                                    </md-icon-button>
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
                  /* When a course is selected: Back button + Course View */
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-1">
                      <md-text-button onClick={() => setSelectedCourse(null)}>
                        <span className="material-symbols-outlined" slot="icon">arrow_back</span>
                        {t.allClasses}
                      </md-text-button>
                    </div>
              <div className="bg-[var(--app-card-bg)] rounded-3xl border border-[var(--app-border)] shadow-sm overflow-hidden">
                {/* Course Header Banner with Dynamic Theme Color */}
                <div
                  className="p-6 sm:p-8 text-white relative transition-colors"
                  style={{
                    backgroundColor: activeCourseColor,
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-black/20 text-xs font-semibold backdrop-blur-xs mb-2">
                        <span>{t.selectedCourseLabel}</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{selectedCourse.name}</h2>
                      <p className="text-sm opacity-90 mt-1 max-w-xl">
                        {[selectedCourse.section, courseLevels[selectedCourse.id], selectedCourse.descriptionHeading].filter(Boolean).join(' • ') || t.appSubtitle}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {/* Theme Color Picker Button - MD3 */}
                      <md-outlined-button
                        onClick={() => setShowColorPickerModal(true)}
                        style={{
                          '--md-outlined-button-label-text-color': '#ffffff',
                          '--md-outlined-button-outline-color': 'rgba(255, 255, 255, 0.45)',
                          '--md-outlined-button-hover-label-text-color': '#ffffff',
                          '--md-outlined-button-hover-state-layer-color': 'rgba(255, 255, 255, 0.2)',
                        } as React.CSSProperties}
                        title={t.customizeThemeColor}
                      >
                        <span className="material-symbols-outlined" slot="icon">palette</span>
                        {t.customizeThemeColor}
                      </md-outlined-button>

                      {/* Open Classroom Link - MD3 */}
                      {selectedCourse.alternateLink && (
                        <md-outlined-button
                          href={selectedCourse.alternateLink}
                          target="_blank"
                          style={{
                            '--md-outlined-button-label-text-color': '#ffffff',
                            '--md-outlined-button-outline-color': 'rgba(255, 255, 255, 0.45)',
                            '--md-outlined-button-hover-label-text-color': '#ffffff',
                            '--md-outlined-button-hover-state-layer-color': 'rgba(255, 255, 255, 0.2)',
                          } as React.CSSProperties}
                        >
                          <span className="material-symbols-outlined" slot="icon">open_in_new</span>
                          {t.openInClassroom}
                        </md-outlined-button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Material Design 3 Tabs */}
                <div className="border-b border-[var(--app-border)] px-4 overflow-x-auto">
                  <md-tabs activeTabIndex={activeTabIndex}>
                    <md-primary-tab onClick={() => setActiveTabIndex(0)}>
                      <span className="material-symbols-outlined" slot="icon">chat</span>
                      {t.tabStream}
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(1)}>
                      <span className="material-symbols-outlined" slot="icon">assignment</span>
                      {t.tabClasswork} ({totalActivitiesCount})
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(2)}>
                      <span className="material-symbols-outlined" slot="icon">group</span>
                      {t.tabPeople} ({teachers.length + students.length})
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(3)}>
                      <span className="material-symbols-outlined" slot="icon">grade</span>
                      {t.tabGrades}
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(4)}>
                      <span className="material-symbols-outlined" slot="icon">calendar_today</span>
                      {t.tabCalendar}
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(5)}>
                      <span className="material-symbols-outlined" slot="icon">folder_shared</span>
                      {t.tabDrive}
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(6)}>
                      <span className="material-symbols-outlined" slot="icon">settings</span>
                      {t.tabSettings}
                    </md-primary-tab>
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
                                <md-icon-button
                                  onClick={() => handleCopyCode(selectedCourse.enrollmentCode!)}
                                  title={t.copyCode}
                                >
                                  <span className="material-symbols-outlined text-base">
                                    {codeCopied ? 'check' : 'content_copy'}
                                  </span>
                                </md-icon-button>
                              )}
                            </div>
                            {codeCopied && (
                              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                                {t.codeCopied}
                              </p>
                            )}
                          </div>

                          {/* Meet Link Box - Render ONLY if room field contains a meet link */}
                          {meetUrl && (
                            <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs">
                              <div className="flex items-center space-x-2 text-xs font-medium text-[var(--app-text-secondary)] mb-2">
                                <span className="material-symbols-outlined text-base text-emerald-600">videocam</span>
                                <span>{t.meetTitle}</span>
                              </div>
                              <md-filled-button
                                href={meetUrl}
                                target="_blank"
                                style={{ width: '100%', backgroundColor: '#0f9d58' }}
                              >
                                <span className="material-symbols-outlined" slot="icon">videocam</span>
                                {t.meetLink}
                              </md-filled-button>
                            </div>
                          )}

                          {/* Upcoming Deadlines Widget */}
                          <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs">
                            <div className="flex items-center justify-between text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider mb-2">
                              <span>{t.upcomingDueDates}</span>
                              <md-text-button onClick={() => setActiveTabIndex(4)}>
                                {t.viewFile}
                              </md-text-button>
                            </div>
                            {coursework.filter((w) => w.dueDate).slice(0, 3).length === 0 ? (
                              <p className="text-xs text-[var(--app-text-secondary)] py-2">
                                {t.noUpcomingDueDates}
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {coursework
                                  .filter((w) => w.dueDate)
                                  .slice(0, 3)
                                  .map((work) => (
                                    <div key={work.id} className="text-xs pb-2 border-b border-[var(--app-border)] last:border-b-0">
                                      <p className="font-semibold truncate">{work.title}</p>
                                      <p className="text-[11px] text-[var(--app-text-secondary)] mt-0.5">
                                        {t.due}: {work.dueDate?.year ? `${work.dueDate.day}/${work.dueDate.month}/${work.dueDate.year}` : '—'}
                                      </p>
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right / Main Stream Column: Post Announcement & Stream List */}
                        <div className="md:col-span-3 space-y-4">
                          {/* Announce Input Box */}
                          <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs">
                            <form onSubmit={handlePostAnnouncement} className="space-y-3">
                              <div className="flex items-start space-x-3">
                                {authStatus.user?.picture ? (
                                  <img
                                    src={authStatus.user.picture}
                                    alt={authStatus.user.name}
                                    className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--app-border)] flex-shrink-0 mt-0.5"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                                    {authStatus.user?.name.charAt(0) || 'G'}
                                  </div>
                                )}
                                <div className="flex-1">
                                  <md-outlined-text-field
                                    ref={(el: any) => {
                                      announcementRef.current = el;
                                      if (el && !el._vwrBound) {
                                        el._vwrBound = true;
                                        el.addEventListener('input', (evt: any) => {
                                          setAnnouncementText(el.value || evt.target?.value || '');
                                        });
                                        el.addEventListener('change', (evt: any) => {
                                          setAnnouncementText(el.value || evt.target?.value || '');
                                        });
                                      }
                                    }}
                                    type="textarea"
                                    rows={3}
                                    label={t.announcementPlaceholder}
                                    value={announcementText}
                                    onInput={(e: any) => setAnnouncementText(e.target.value)}
                                    onChange={(e: any) => setAnnouncementText(e.target.value)}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                              </div>

                              {streamPostError && (
                                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center space-x-2">
                                  <span className="material-symbols-outlined text-base">error</span>
                                  <span>{streamPostError}</span>
                                </div>
                              )}

                              <div className="flex items-center justify-end space-x-2 pt-1 border-t border-[var(--app-border)]">
                                <md-filled-button
                                  type="button"
                                  onClick={handlePostAnnouncement}
                                  disabled={isPostingAnnouncement}
                                >
                                  <span className="material-symbols-outlined" slot="icon">send</span>
                                  {isPostingAnnouncement ? t.saving : t.postBtn}
                                </md-filled-button>
                              </div>
                            </form>
                          </div>

                          {/* Announcements List */}
                          <div className="space-y-3">
                            {loadingAnnouncements ? (
                              <div className="py-8 text-center">
                                <md-circular-progress indeterminate />
                              </div>
                            ) : announcements.length === 0 ? (
                              <div className="py-12 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                                <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">chat_bubble_outline</span>
                                {t.noAnnouncements}
                              </div>
                            ) : (
                              announcements.map((ann) => (
                                <div
                                  key={ann.id}
                                  className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3 hover:border-[var(--app-primary)]/40 transition-colors"
                                >
                                  <div className="flex items-center space-x-3">
                                    <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] flex items-center justify-center font-bold text-xs flex-shrink-0">
                                      <span className="material-symbols-outlined text-lg">campaign</span>
                                    </div>
                                    <div>
                                      <p className="text-xs font-semibold">{t.teachersTitle}</p>
                                      <p className="text-[11px] text-[var(--app-text-secondary)]">
                                        {ann.creationTime ? new Date(ann.creationTime).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US') : ''}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--app-text-primary)]">
                                    {ann.text}
                                  </div>
                                  {ann.alternateLink && (
                                    <div className="pt-2 border-t border-[var(--app-border)]">
                                      <a
                                        href={ann.alternateLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center space-x-1 text-xs text-[var(--app-primary)] font-semibold hover:underline"
                                      >
                                        <span>{t.openInClassroom}</span>
                                        <span className="material-symbols-outlined text-sm">open_in_new</span>
                                      </a>
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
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
                          <md-filled-button href="/api/auth/google">
                            {t.reauthButton}
                          </md-filled-button>
                        </div>
                      )}

                      {/* Action Bar: Create Menu & Topic Filter (MD3 Dropdown) */}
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
                            {topics.map((topic) => (
                              <md-select-option key={topic.id} value={topic.id}>
                                <div slot="headline">{topic.name}</div>
                              </md-select-option>
                            ))}
                          </md-outlined-select>

                          <md-outlined-select
                            label={t.sortActivitiesLabel}
                            value={activitySortMode}
                            onChange={(e: any) => handleSortModeChange(e.target.value)}
                            style={{ minWidth: '220px' }}
                          >
                            <md-select-option value="CHRONO_ASC" selected={activitySortMode === 'CHRONO_ASC'}>
                              <div slot="headline">{t.sortChronoAsc}</div>
                            </md-select-option>
                            <md-select-option value="CHRONO_DESC" selected={activitySortMode === 'CHRONO_DESC'}>
                              <div slot="headline">{t.sortChronoDesc}</div>
                            </md-select-option>
                            <md-select-option value="TITLE_ASC" selected={activitySortMode === 'TITLE_ASC'}>
                              <div slot="headline">{t.sortTitleAsc}</div>
                            </md-select-option>
                          </md-outlined-select>
                        </div>

                        {/* + Create Button & Refresh */}
                        <div className="flex items-center space-x-2 relative self-end sm:self-center">
                          <md-icon-button
                            onClick={() => {
                              loadTopics(selectedCourse.id);
                              loadCoursework(selectedCourse.id);
                              loadMaterials(selectedCourse.id);
                            }}
                            disabled={loadingCoursework || loadingMaterials}
                          >
                            <span className="material-symbols-outlined">refresh</span>
                          </md-icon-button>

                          <div className="relative">
                            <md-filled-button
                              onClick={() => setShowCreateMenu(!showCreateMenu)}
                              style={{ backgroundColor: activeCourseColor }}
                            >
                              <span className="material-symbols-outlined" slot="icon">add</span>
                              {t.createActivityBtn}
                              <span className="material-symbols-outlined text-sm ml-1">expand_more</span>
                            </md-filled-button>

                            {/* MD3-style Popup Menu */}
                            {showCreateMenu && (
                              <div className="absolute right-0 mt-2 w-72 bg-[var(--app-card-bg)] rounded-2xl shadow-xl border border-[var(--app-border)] py-2 z-50 overflow-hidden">
                                <md-menu-item onClick={() => { setShowCreateMenu(false); openCreateModal('ASSIGNMENT'); }}>
                                  <span className="material-symbols-outlined text-blue-500" slot="start">assignment</span>
                                  <div slot="headline">{t.assignment}</div>
                                </md-menu-item>
                                <md-menu-item onClick={() => { setShowCreateMenu(false); openCreateModal('QUIZ'); }}>
                                  <span className="material-symbols-outlined text-emerald-500" slot="start">quiz</span>
                                  <div slot="headline">{t.quizAssignment}</div>
                                </md-menu-item>
                                <md-menu-item onClick={() => { setShowCreateMenu(false); openCreateModal('QUESTION'); }}>
                                  <span className="material-symbols-outlined text-amber-500" slot="start">help</span>
                                  <div slot="headline">{t.question}</div>
                                </md-menu-item>
                                <md-menu-item onClick={() => { setShowCreateMenu(false); openCreateModal('MATERIAL'); }}>
                                  <span className="material-symbols-outlined text-violet-500" slot="start">bookmark</span>
                                  <div slot="headline">{t.material}</div>
                                </md-menu-item>
                                <md-menu-item onClick={() => { setShowCreateMenu(false); openCreateModal('REUSE'); }}>
                                  <span className="material-symbols-outlined text-slate-500" slot="start">repeat</span>
                                  <div slot="headline">{t.reusePost}</div>
                                </md-menu-item>
                                <md-divider />
                                <md-menu-item onClick={() => { setShowCreateMenu(false); openCreateModal('TOPIC'); }}>
                                  <span className="material-symbols-outlined" slot="start" style={{ color: activeCourseColor }}>topic</span>
                                  <div slot="headline" style={{ color: activeCourseColor, fontWeight: 'bold' }}>{t.topic}</div>
                                </md-menu-item>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Activities Grouped by Topic */}
                      {loadingCoursework || loadingMaterials || loadingTopics ? (
                        <div className="py-12 text-center text-xs text-[var(--app-text-secondary)]">
                          <md-circular-progress indeterminate />
                          <div className="mt-2">{t.loadingData}</div>
                        </div>
                      ) : (
                        <div className="space-y-8">
                          {/* 1. Unassigned Activities Section */}
                          {hasUnassignedItems && (
                            <div className="space-y-3">
                              <div className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)] pb-1 border-b border-[var(--app-border)]">
                                {topics.length > 0 ? `${t.noTopic} (${unassignedActivities.length})` : `${t.tabClasswork} (${unassignedActivities.length})`}
                              </div>
                              <div className="space-y-2">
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
                              </div>
                            </div>
                          )}

                          {/* 2. Topics List */}
                          {displayedTopics.map((topic, topicIndex) => {
                            const groupKey = selectedCourse ? `${selectedCourse.id}_${topic.id}` : topic.id;
                            const rawActs = allActivities.filter((act) => act.topicId === topic.id);
                            const topicActs = sortGroupActivities(rawActs, groupKey);
                            const count = topicActs.length;
                            const isCollapsed = Boolean(collapsedTopics[topic.id]);

                            return (
                              <div key={topic.id} className="space-y-3">
                                <div
                                  className="flex items-center justify-between pb-2 border-b-2"
                                  style={{ borderColor: activeCourseColor }}
                                >
                                  <div className="flex items-center space-x-1">
                                    <md-icon-button onClick={() => toggleTopicCollapse(topic.id)}>
                                      <span className="material-symbols-outlined">
                                        {isCollapsed ? 'expand_more' : 'expand_less'}
                                      </span>
                                    </md-icon-button>
                                    <h3
                                      className="text-lg font-bold cursor-pointer select-none"
                                      onClick={() => toggleTopicCollapse(topic.id)}
                                    >
                                      {topic.name}
                                    </h3>
                                    <span className="text-xs text-[var(--app-text-secondary)]">({count} {t.activitiesCount})</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    {selectedTopicFilter === 'ALL' && (
                                      <>
                                        <md-icon-button
                                          onClick={() => moveTopic(topicIndex, topicIndex - 1)}
                                          disabled={topicIndex === 0}
                                          title={t.moveTopicUp}
                                        >
                                          <span className="material-symbols-outlined">arrow_upward</span>
                                        </md-icon-button>
                                        <md-icon-button
                                          onClick={() => moveTopic(topicIndex, topicIndex + 1)}
                                          disabled={topicIndex === displayedTopics.length - 1}
                                          title={t.moveTopicDown}
                                        >
                                          <span className="material-symbols-outlined">arrow_downward</span>
                                        </md-icon-button>
                                      </>
                                    )}
                                    <md-icon-button onClick={() => openEditModal('topic', topic)}>
                                      <span className="material-symbols-outlined">edit</span>
                                    </md-icon-button>
                                    <md-icon-button
                                      onClick={() => handleDelete('topic', topic.id, topic.name)}
                                      disabled={deletingId === topic.id}
                                    >
                                      <span className="material-symbols-outlined">delete</span>
                                    </md-icon-button>
                                  </div>
                                </div>

                                {!isCollapsed && (
                                  count === 0 ? (
                                    <div className="py-6 text-center text-xs text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-dashed border-[var(--app-border)]">
                                      {t.noGradableWorkNotice}
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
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
                                    </div>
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
                                <md-filled-button
                                  onClick={() => openCreateModal('ASSIGNMENT')}
                                  style={{ backgroundColor: activeCourseColor }}
                                >
                                  <span className="material-symbols-outlined" slot="icon">add</span>
                                  {t.createNow}
                                </md-filled-button>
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
                          <div className="py-6 text-center"><md-circular-progress indeterminate /></div>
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
                          <div className="py-6 text-center"><md-circular-progress indeterminate /></div>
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
                            <md-outlined-button
                              onClick={() => selectWorkForGrading(selectedCourse.id, selectedWorkForGrading)}
                              disabled={loadingSubmissions}
                            >
                              <span className="material-symbols-outlined" slot="icon">refresh</span>
                              {t.refreshGrades}
                            </md-outlined-button>
                          </div>

                          {loadingSubmissions ? (
                            <div className="py-8 text-center text-xs text-[var(--app-text-secondary)]">
                              <md-circular-progress indeterminate />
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
                                                : 'bg-slate-500/10 text-[var(--app-text-secondary)]'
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
                                                  : `${sub.assignedGrade} (${t.ungraded})`}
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

                                        {/* Input Grade with Return checkbox - MD3 */}
                                        <td className="px-4 py-3">
                                          <div className="space-y-1.5">
                                            <md-outlined-text-field
                                              type="number"
                                              min="0"
                                              max={selectedWorkForGrading.maxPoints && selectedWorkForGrading.maxPoints > 0 ? selectedWorkForGrading.maxPoints : 100}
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
                                              <md-checkbox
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
                                          <md-filled-button
                                            onClick={() => handleSyncGrade(sub)}
                                            disabled={isSyncing}
                                            style={{ backgroundColor: activeCourseColor }}
                                          >
                                            <span className="material-symbols-outlined" slot="icon">
                                              {isSyncing ? 'sync' : 'send'}
                                            </span>
                                            {isSyncing ? t.syncingBtn : t.syncGradeBtn}
                                          </md-filled-button>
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
                          <md-icon-button onClick={prevCalMonth} title={t.calendarPrevMonth}>
                            <span className="material-symbols-outlined">chevron_left</span>
                          </md-icon-button>
                          <md-text-button onClick={goToCalToday}>
                            {t.calendarToday}
                          </md-text-button>
                          <md-icon-button onClick={nextCalMonth} title={t.calendarNextMonth}>
                            <span className="material-symbols-outlined">chevron_right</span>
                          </md-icon-button>

                          <md-filled-button
                            href={selectedCourse.calendarId ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(selectedCourse.calendarId)}` : 'https://calendar.google.com'}
                            target="_blank"
                            style={{ backgroundColor: activeCourseColor }}
                          >
                            <span className="material-symbols-outlined" slot="icon">event</span>
                            {t.openGoogleCalendar}
                          </md-filled-button>
                        </div>
                      </div>

                      {/* Monthly Calendar Grid */}
                      <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs overflow-hidden">
                        {/* Day of Week Headers */}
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

                        {/* Calendar Day Cells */}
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
                                        ? 'bg-[var(--app-primary)] text-white shadow-xs'
                                        : 'text-[var(--app-text-primary)]'
                                    }`}
                                  >
                                    {d.day}
                                  </span>
                                  {dayEvents.length > 0 && (
                                    <span
                                      className="px-1.5 py-0.2 rounded-full text-[10px] font-bold text-white"
                                      style={{ backgroundColor: activeCourseColor }}
                                    >
                                      {dayEvents.length}
                                    </span>
                                  )}
                                </div>

                                {/* Event Badges on Calendar Day */}
                                <div className="space-y-1 mt-1 overflow-hidden">
                                  {dayEvents.slice(0, 2).map((ev) => (
                                    <div
                                      key={ev.id}
                                      className="text-[10px] truncate px-1.5 py-0.5 rounded font-medium text-white shadow-2xs"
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
                            <md-text-button onClick={() => setSelectedCalDay(null)}>
                              {t.allClasses}
                            </md-text-button>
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
                                  className="p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between hover:border-[var(--app-primary)]/40 transition-colors"
                                >
                                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                                    <div
                                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                                      style={{ backgroundColor: activeCourseColor }}
                                    >
                                      <span className="material-symbols-outlined text-base">assignment</span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs sm:text-sm font-semibold truncate">{work.title}</p>
                                      <p className="text-[11px] text-[var(--app-text-secondary)] mt-0.5">
                                        {work.dueDate?.year
                                          ? `${t.due}: ${work.dueDate.day}/${work.dueDate.month}/${work.dueDate.year}${work.dueTime ? ` ${lang === 'vi' ? 'lúc' : 'at'} ${work.dueTime.hours}:${String(work.dueTime.minutes || 0).padStart(2, '0')}` : ''}`
                                          : t.noTopic}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center space-x-2 ml-3">
                                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--app-card-bg)] border border-[var(--app-border)]">
                                      {work.maxPoints && work.maxPoints > 0 ? `${work.maxPoints} pts` : t.ungraded}
                                    </span>
                                    {work.alternateLink && (
                                      <md-icon-button href={work.alternateLink} target="_blank" title={t.openInClassroom}>
                                        <span className="material-symbols-outlined text-base">open_in_new</span>
                                      </md-icon-button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* TAB 5: DRIVE (Folders & Files ONLY) */}
                  {activeTabIndex === 5 && (
                    <div className="space-y-6 max-w-4xl mx-auto">
                      {/* Drive Header Card */}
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
                          <md-filled-button
                            href={selectedCourse.teacherFolder.alternateLink}
                            target="_blank"
                            style={{ backgroundColor: activeCourseColor }}
                          >
                            <span className="material-symbols-outlined" slot="icon">cloud_download</span>
                            {t.openInGoogleDrive}
                          </md-filled-button>
                        )}
                      </div>

                      {/* Drive Files & Folders List */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-[var(--app-text-secondary)] uppercase tracking-wider">
                            {t.driveFoldersHeading} ({driveFiles.length})
                          </h4>
                          {selectedCourse.teacherFolder?.id && (
                            <md-outlined-button
                              onClick={() => loadDriveFiles(selectedCourse.id, selectedCourse.teacherFolder!.id!)}
                              disabled={loadingDriveFiles}
                            >
                              <span className="material-symbols-outlined" slot="icon">refresh</span>
                              {t.refreshCourses}
                            </md-outlined-button>
                          )}
                        </div>

                        {loadingDriveFiles ? (
                          <div className="py-8 text-center"><md-circular-progress indeterminate /></div>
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
                                    <md-icon-button href={file.webViewLink} target="_blank" title={t.viewFile}>
                                      <span className="material-symbols-outlined text-lg">open_in_new</span>
                                    </md-icon-button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 6: SETTINGS (3 Groups: Class Details, General, Grading) */}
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
                          <md-filled-button
                            onClick={handleSaveClassDetails}
                            disabled={isSavingSettings}
                            style={{ backgroundColor: activeCourseColor }}
                          >
                            <span className="material-symbols-outlined" slot="icon">
                              {isSavingSettings ? 'sync' : 'save'}
                            </span>
                            {isSavingSettings ? t.savingClassDetails : t.saveClassDetails}
                          </md-filled-button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="sm:col-span-2">
                            <md-outlined-text-field
                              label={t.className}
                              value={settingsName}
                              onInput={(e: any) => setSettingsName(e.target.value)}
                              required
                              style={{ width: '100%' }}
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <md-outlined-text-field
                              type="textarea"
                              rows={3}
                              label={t.classDescription}
                              value={settingsDescription}
                              onInput={(e: any) => setSettingsDescription(e.target.value)}
                              style={{ width: '100%' }}
                            />
                          </div>

                          <div>
                            <md-outlined-text-field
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
                                <md-select-option key={lvl} value={lvl} selected={selectedLevelOption === lvl}>
                                  <div slot="headline">{lvl}</div>
                                </md-select-option>
                              ))}
                              <md-select-option value="CUSTOM" selected={selectedLevelOption === 'CUSTOM'}>
                                <div slot="headline">{t.customLevelOption}</div>
                              </md-select-option>
                            </md-outlined-select>

                            {selectedLevelOption === 'CUSTOM' && (
                              <md-outlined-text-field
                                label={t.customLevelLabel}
                                value={customLevelText}
                                onInput={(e: any) => setCustomLevelText(e.target.value)}
                                style={{ width: '100%' }}
                              />
                            )}
                          </div>

                          <div>
                            <md-outlined-text-field
                              label={t.classSubject}
                              value={settingsSubject}
                              onInput={(e: any) => setSettingsSubject(e.target.value)}
                              style={{ width: '100%' }}
                            />
                          </div>

                          <div>
                            <md-outlined-text-field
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
                                <md-outlined-button onClick={() => handleCopyCode(selectedCourse.enrollmentCode!)}>
                                  <span className="material-symbols-outlined" slot="icon">{codeCopied ? 'check' : 'content_copy'}</span>
                                  {codeCopied ? 'Copied' : 'Copy'}
                                </md-outlined-button>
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
                                <md-outlined-button onClick={() => handleCopyInviteLink(`https://classroom.google.com/c/${selectedCourse.id}?cjc=${selectedCourse.enrollmentCode}`)}>
                                  <span className="material-symbols-outlined" slot="icon">{linkCopied ? 'check' : 'link'}</span>
                                  {linkCopied ? 'Copied' : 'Copy'}
                                </md-outlined-button>
                              )}
                            </div>
                          </div>
                        </div>

                        <md-divider />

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

                        <md-divider />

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
                          <md-filled-button
                            onClick={handleSaveGradingSettings}
                            style={{ backgroundColor: activeCourseColor }}
                          >
                            <span className="material-symbols-outlined" slot="icon">save</span>
                            {t.saveSettings}
                          </md-filled-button>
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
                          <md-switch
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
                              <md-switch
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
                                  <md-outlined-text-field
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
                                  <md-outlined-text-field
                                    type="number"
                                    min="0"
                                    max="100"
                                    label={t.gradeCategoryWeight}
                                    value={cat.weight}
                                    onInput={(e: any) => {
                                      const updated = [...gradeCategories];
                                      updated[idx].weight = Number(e.target.value);
                                      setGradeCategories(updated);
                                    }}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                {gradeCategories.length > 1 && (
                                  <md-icon-button
                                    onClick={() => setGradeCategories(gradeCategories.filter((_, i) => i !== idx))}
                                    title="Delete category"
                                  >
                                    <span className="material-symbols-outlined text-red-500">close</span>
                                  </md-icon-button>
                                )}
                              </div>
                            ))}
                          </div>

                          <md-text-button
                            onClick={() => setGradeCategories([...gradeCategories, { name: 'New Category', weight: 10 }])}
                          >
                            <span className="material-symbols-outlined" slot="icon">add</span>
                            {t.addGradeCategory}
                          </md-text-button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}
            </div>
            )}

            {/* VIEW 2: TEMPLATE CLASSES */}
            {currentNav === 'templates' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold flex items-center space-x-2">
                      <span className="material-symbols-outlined text-2xl text-[var(--app-primary)]">layers</span>
                      <span>{t.templateClassesTitle}</span>
                    </h2>
                    <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">{t.templateClassesSubtitle}</p>
                  </div>
                  <md-filled-button onClick={() => setShowCreateTemplateModal(true)}>
                    <span className="material-symbols-outlined" slot="icon">add</span>
                    {t.createTemplateCourse}
                  </md-filled-button>
                </div>

                {deploySuccessMessage && (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center space-x-3 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                    <span className="material-symbols-outlined">check_circle</span>
                    <span>{deploySuccessMessage}</span>
                  </div>
                )}

                {loadingTemplates ? (
                  <div className="py-12 text-center">
                    <md-circular-progress indeterminate />
                  </div>
                ) : templateCourses.length === 0 ? (
                  <div className="py-16 text-center bg-[var(--app-card-bg)] rounded-3xl border border-[var(--app-border)] p-8 max-w-lg mx-auto space-y-4">
                    <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] opacity-40 block">dashboard_customize</span>
                    <h3 className="font-bold text-lg">{t.noTemplatesFound}</h3>
                    <p className="text-xs text-[var(--app-text-secondary)]">
                      {t.templateClassesSubtitle}
                    </p>
                    <md-filled-button onClick={() => setShowCreateTemplateModal(true)}>
                      <span className="material-symbols-outlined" slot="icon">add</span>
                      {t.createTemplateCourse}
                    </md-filled-button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {templateCourses.map((tmpl) => {
                      const isDeploying = deployingTemplateId === tmpl.id;
                      const topicCount = tmpl.template_topics?.length || 0;
                      let actCount = 0;
                      if (tmpl.template_topics) {
                        for (const tp of tmpl.template_topics) {
                          actCount += (tp.template_activities?.length || 0);
                        }
                      }
                      return (
                        <div
                          key={tmpl.id}
                          className="rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                        >
                          <div
                            className="p-5 text-white"
                            style={{ backgroundColor: tmpl.theme_color || '#ab2124' }}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-black/20 uppercase font-bold">
                                {tmpl.code || 'TEMPLATE'}
                              </span>
                              <span className="text-xs font-semibold">
                                {topicCount} topics • {actCount} activities
                              </span>
                            </div>
                            <h3 className="font-bold text-lg">{tmpl.title}</h3>
                            {tmpl.section && (
                              <p className="text-xs text-white/90 mt-0.5">{tmpl.section}</p>
                            )}
                          </div>

                          <div className="p-5 flex-1 space-y-3">
                            {tmpl.description ? (
                              <p className="text-xs text-[var(--app-text-secondary)] line-clamp-3">
                                {tmpl.description}
                              </p>
                            ) : (
                              <p className="text-xs text-[var(--app-text-secondary)] italic">
                                Chưa có mô tả chi tiết.
                              </p>
                            )}
                          </div>

                          <div className="p-4 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                            <md-filled-button
                              onClick={() => handleDeployTemplate(tmpl.id)}
                              disabled={isDeploying}
                              style={{ backgroundColor: tmpl.theme_color || '#ab2124' }}
                            >
                              <span className="material-symbols-outlined" slot="icon">
                                {isDeploying ? 'sync' : 'rocket_launch'}
                              </span>
                              {isDeploying ? t.deploying : t.deployToClassroom}
                            </md-filled-button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* VIEW 3: PROFILE */}
            {currentNav === 'profile' && (
              <div className="max-w-2xl mx-auto space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-sm space-y-6">
                  {/* Header Profile Info */}
                  <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-5 text-center sm:text-left">
                    {authStatus.user?.picture ? (
                      <img
                        src={authStatus.user.picture}
                        alt={authStatus.user.name}
                        className="w-20 h-20 rounded-full object-cover ring-4 ring-[var(--app-primary)]/20 shadow-md"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-2xl shadow-md">
                        {authStatus.user?.name.charAt(0) || 'G'}
                      </div>
                    )}
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold">{authStatus.user?.name}</h2>
                      <p className="text-sm text-[var(--app-text-secondary)]">{authStatus.user?.email}</p>
                      <div className="mt-3 flex flex-wrap gap-2 justify-center sm:justify-start">
                        <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          <span className="material-symbols-outlined text-sm">verified</span>
                          <span>{t.authorizedTeacher}</span>
                        </span>
                        <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/30">
                          <span className="material-symbols-outlined text-sm">badge</span>
                          <span>{lang === 'vi' ? 'Giáo viên nội bộ' : 'Internal Teacher'}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <md-divider />

                  {/* Account Details */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                      {t.teacherProfile}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]">
                        <span className="text-[var(--app-text-secondary)] block font-medium">{t.accountEmail}</span>
                        <span className="font-semibold text-sm break-all">{authStatus.user?.email}</span>
                      </div>
                      <div className="p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]">
                        <span className="text-[var(--app-text-secondary)] block font-medium">Google User ID</span>
                        <span className="font-mono font-semibold text-sm break-all">{authStatus.user?.userId}</span>
                      </div>
                    </div>
                  </div>

                  <md-divider />

                  {/* Connected Google Classroom Permissions */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                      {t.connectedScopes}
                    </h4>
                    <div className="space-y-2 text-xs">
                      {(lang === 'vi'
                        ? [
                            'classroom.courses - Xem & quản lý khóa học',
                            'classroom.coursework.students - Quản lý bài tập & đồng bộ điểm',
                            'classroom.topics - Quản lý chủ đề',
                            'classroom.materials - Quản lý tài liệu học tập',
                            'classroom.rosters - Danh sách giáo viên & học sinh',
                            'classroom.announcements - Bảng tin thông báo',
                            'drive.file - Quản lý và chia sẻ thư mục Google Drive',
                          ]
                        : [
                            'classroom.courses - View & manage courses',
                            'classroom.coursework.students - Manage coursework & sync grades',
                            'classroom.topics - Manage topics',
                            'classroom.materials - Manage course materials',
                            'classroom.rosters - Teacher & student rosters',
                            'classroom.announcements - Stream announcements',
                            'drive.file - Google Drive folder integration',
                          ]
                      ).map((scope, idx) => (
                        <div key={idx} className="flex items-center space-x-2 text-[var(--app-text-primary)]">
                          <span className="material-symbols-outlined text-emerald-500 text-base">check_circle</span>
                          <span className="font-medium">{scope}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <md-divider />

                  {/* Logout Action */}
                  <div className="flex justify-end pt-2">
                    <md-outlined-button onClick={handleLogout}>
                      <span className="material-symbols-outlined" slot="icon">logout</span>
                      {t.signOut}
                    </md-outlined-button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--app-border)] bg-[var(--app-card-bg)] py-6 mt-auto">
        <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--app-text-secondary)] gap-4">
          <div>© {new Date().getFullYear()} Vietnamese with Ryan</div>
          <div className="flex items-center space-x-6 font-semibold">
            <a href="/terms" className="hover:underline">{t.terms}</a>
            <a href="/privacy" className="hover:underline">{t.privacy}</a>
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noreferrer"
              className="hover:underline hidden md:inline"
            >
              {t.googlePolicy}
            </a>
          </div>
        </div>
      </footer>

      {/* MODAL 1: CREATE ACTIVITY (All types - MD3 Only) */}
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
              <md-icon-button onClick={() => setCreateModalType(null)}>
                <span className="material-symbols-outlined">close</span>
              </md-icon-button>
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
                <md-outlined-text-field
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
                  <md-outlined-text-field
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
                      <md-outlined-text-field
                        type="number"
                        min="0"
                        max="1000"
                        label={t.pointsLabel}
                        value={formMaxPoints}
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
                        <md-radio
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
                        <md-radio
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
                            <md-outlined-text-field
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
                            <md-icon-button
                              onClick={() => setFormChoices(formChoices.filter((_, i) => i !== idx))}
                              title="Delete choice"
                            >
                              <span className="material-symbols-outlined text-red-500">close</span>
                            </md-icon-button>
                          )}
                        </div>
                      ))}
                      <md-text-button
                        onClick={() => setFormChoices([...formChoices, `Option ${formChoices.length + 1}`])}
                      >
                        <span className="material-symbols-outlined" slot="icon">add</span>
                        {t.addChoice}
                      </md-text-button>
                    </div>
                  )}
                </div>
              )}

              {/* Link Attachment for Quiz & Material */}
              {(createModalType === 'QUIZ' || createModalType === 'MATERIAL') && (
                <div>
                  <md-outlined-text-field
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
                <md-text-button type="button" onClick={() => setCreateModalType(null)}>
                  {t.cancel}
                </md-text-button>
                <md-filled-button
                  type="submit"
                  onClick={handleCreateSubmit}
                  disabled={isSubmitting}
                  style={{ backgroundColor: activeCourseColor }}
                >
                  {isSubmitting ? t.creating : t.createNow}
                </md-filled-button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT ACTIVITY (MD3 Only) */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>edit</span>
                <span>{t.editTitle}</span>
              </h3>
              <md-icon-button onClick={() => setEditingItem(null)}>
                <span className="material-symbols-outlined">close</span>
              </md-icon-button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <md-outlined-text-field
                  label={t.titleLabel}
                  required
                  value={formTitle}
                  onInput={(e: any) => setFormTitle(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              {editingItem.type !== 'topic' && (
                <div>
                  <md-outlined-text-field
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
                      <md-outlined-text-field
                        type="number"
                        min="0"
                        max="1000"
                        label={t.pointsLabel}
                        value={formMaxPoints}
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
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <md-text-button type="button" onClick={() => setEditingItem(null)}>
                  {t.cancel}
                </md-text-button>
                <md-filled-button
                  type="submit"
                  onClick={handleEditSubmit}
                  disabled={isSubmitting}
                  style={{ backgroundColor: activeCourseColor }}
                >
                  {isSubmitting ? t.saving : t.saveChanges}
                </md-filled-button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: COURSE THEME COLOR PICKER (MD3 Only) */}
      {showColorPickerModal && selectedCourse && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>palette</span>
                <span>{t.chooseThemeColorTitle}</span>
              </h3>
              <md-icon-button onClick={() => setShowColorPickerModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </md-icon-button>
            </div>

            <p className="text-xs text-[var(--app-text-secondary)] mb-4">
              {selectedCourse.name}
            </p>

            <div className="space-y-4">
              {/* Presets from Google Classroom */}
              <div>
                <label className="block text-xs font-bold mb-2 text-[var(--app-text-secondary)]">
                  {t.presetColors}
                </label>
                <div className="grid grid-cols-5 gap-2.5">
                  {PRESET_COURSE_COLORS.map((preset) => (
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
                <md-outlined-text-field
                  label={t.customHexColor}
                  value={customColorInput}
                  onInput={(e: any) => setCustomColorInput(e.target.value)}
                  placeholder="#1967d2"
                  style={{ width: '100%' }}
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-[var(--app-border)]">
                <md-text-button onClick={resetCourseColor}>
                  {t.resetColor}
                </md-text-button>
                <div className="flex items-center space-x-2">
                  <md-text-button onClick={() => setShowColorPickerModal(false)}>
                    {t.cancel}
                  </md-text-button>
                  <md-filled-button
                    onClick={() => saveCourseColor(customColorInput)}
                    style={{ backgroundColor: customColorInput }}
                  >
                    {t.applyColor}
                  </md-filled-button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CREATE TEMPLATE COURSE (MD3 Only) */}
      {showCreateTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined text-xl" style={{ color: activeCourseColor }}>layers</span>
                <span>{t.createTemplateCourse}</span>
              </h3>
              <md-icon-button onClick={() => setShowCreateTemplateModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </md-icon-button>
            </div>

            <form onSubmit={handleCreateTemplate} className="space-y-4">
              {templateModalError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center space-x-2">
                  <span className="material-symbols-outlined text-base">error</span>
                  <span>{templateModalError}</span>
                </div>
              )}

              <div>
                <md-outlined-text-field
                  ref={(el: any) => {
                    tmplTitleRef.current = el;
                    if (el && !el._vwrBound) {
                      el._vwrBound = true;
                      el.addEventListener('input', (evt: any) => {
                        setTmplTitle(el.value || evt.target?.value || '');
                      });
                      el.addEventListener('change', (evt: any) => {
                        setTmplTitle(el.value || evt.target?.value || '');
                      });
                    }
                  }}
                  label={`${t.className} *`}
                  required
                  value={tmplTitle}
                  onInput={(e: any) => setTmplTitle(e.target.value)}
                  onChange={(e: any) => setTmplTitle(e.target.value)}
                  placeholder="Ví dụ: Tiếng Việt Sơ Cấp 1"
                  style={{ width: '100%' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <md-outlined-text-field
                    ref={(el: any) => {
                      tmplCodeRef.current = el;
                      if (el && !el._vwrBound) {
                        el._vwrBound = true;
                        el.addEventListener('input', (evt: any) => {
                          setTmplCode(el.value || evt.target?.value || '');
                        });
                        el.addEventListener('change', (evt: any) => {
                          setTmplCode(el.value || evt.target?.value || '');
                        });
                      }
                    }}
                    label="Mã khóa học (Code)"
                    value={tmplCode}
                    onInput={(e: any) => setTmplCode(e.target.value)}
                    onChange={(e: any) => setTmplCode(e.target.value)}
                    placeholder="VWR-BEG-01"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <md-outlined-text-field
                    ref={(el: any) => {
                      tmplSectionRef.current = el;
                      if (el && !el._vwrBound) {
                        el._vwrBound = true;
                        el.addEventListener('input', (evt: any) => {
                          setTmplSection(el.value || evt.target?.value || '');
                        });
                        el.addEventListener('change', (evt: any) => {
                          setTmplSection(el.value || evt.target?.value || '');
                        });
                      }
                    }}
                    label={t.classSection}
                    value={tmplSection}
                    onInput={(e: any) => setTmplSection(e.target.value)}
                    onChange={(e: any) => setTmplSection(e.target.value)}
                    placeholder="Học kỳ 1"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <md-outlined-text-field
                  ref={(el: any) => {
                    tmplDescRef.current = el;
                    if (el && !el._vwrBound) {
                      el._vwrBound = true;
                      el.addEventListener('input', (evt: any) => {
                        setTmplDescription(el.value || evt.target?.value || '');
                      });
                      el.addEventListener('change', (evt: any) => {
                        setTmplDescription(el.value || evt.target?.value || '');
                      });
                    }
                  }}
                  type="textarea"
                  rows={3}
                  label={t.descLabel}
                  value={tmplDescription}
                  onInput={(e: any) => setTmplDescription(e.target.value)}
                  onChange={(e: any) => setTmplDescription(e.target.value)}
                  placeholder="Mô tả giáo trình và nội dung khóa học..."
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-2 text-[var(--app-text-secondary)]">
                  {t.courseColorTheme}
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COURSE_COLORS.map((preset) => (
                    <div
                      key={preset.hex}
                      onClick={() => setTmplColor(preset.hex)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                        tmplColor.toLowerCase() === preset.hex.toLowerCase()
                          ? 'ring-2 ring-offset-2 ring-black dark:ring-white scale-110'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    >
                      {tmplColor.toLowerCase() === preset.hex.toLowerCase() && (
                        <span className="material-symbols-outlined text-white text-sm">check</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <md-text-button type="button" onClick={() => setShowCreateTemplateModal(false)}>
                  {t.cancel}
                </md-text-button>
                <md-filled-button
                  type="button"
                  onClick={handleCreateTemplate}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t.creating : t.createNow}
                </md-filled-button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
