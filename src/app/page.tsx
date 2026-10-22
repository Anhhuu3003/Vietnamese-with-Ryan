'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  ClassroomCourse,
  ClassroomStudent,
  ClassroomCourseWork,
  ClassroomSubmission,
  ClassroomTopic,
  ClassroomMaterial,
} from '@/lib/google-classroom';
import { translations, Language, PRESET_COURSE_COLORS } from '@/lib/i18n';

type ActivityType = 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL' | 'TOPIC' | 'REUSE';

export default function HomePage() {
  // Theme & Language State
  const [lang, setLang] = useState<Language>('en');
  const [isDark, setIsDark] = useState(false);
  const t = useMemo(() => translations[lang], [lang]);

  // Auth State
  const [authStatus, setAuthStatus] = useState<{
    authenticated: boolean;
    user: { userId: string; email: string; name: string; picture?: string } | null;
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

  // Active Tab: 0 = Classwork, 1 = Grade Sync, 2 = Students
  const [activeTabIndex, setActiveTabIndex] = useState(0);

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
      if (err === 'unauthorized_teacher') {
        setErrorMessage(
          email
            ? `${t.unauthorizedTeacherError} (${email})`
            : t.unauthorizedTeacherError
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
      if (data.courses?.length > 0 && !selectedCourse) {
        selectCourse(data.courses[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoadingCourses(false);
    }
  }

  // 4. Select a Course
  function selectCourse(course: ClassroomCourse) {
    setSelectedCourse(course);
    loadStudents(course.id);
    loadTopics(course.id);
    loadCoursework(course.id);
    loadMaterials(course.id);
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
  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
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
      setFormMaxPoints(item.maxPoints ?? 100);
      setFormTopicId(item.topicId || '');
    }
  }

  // 13. Handle Edit Submit
  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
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
        message: `${t.syncSuccess} (${gradeNumber}/${selectedWorkForGrading.maxPoints || 100})`,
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

  // Topic filter logic
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const knownTopicIds = useMemo(() => new Set(topics.map((t) => t.id)), [topics]);

  const displayedTopics = useMemo(() => {
    return selectedTopicFilter === 'ALL'
      ? topics
      : topics.filter((t) => t.id === selectedTopicFilter);
  }, [topics, selectedTopicFilter]);

  const unassignedWorks = useMemo(() => {
    return coursework.filter((w) => !w.topicId || !knownTopicIds.has(w.topicId));
  }, [coursework, knownTopicIds]);

  const unassignedMaterials = useMemo(() => {
    return materials.filter((m) => !m.topicId || !knownTopicIds.has(m.topicId));
  }, [materials, knownTopicIds]);

  const hasUnassignedItems = (selectedTopicFilter === 'ALL' || selectedTopicFilter === 'NO_TOPIC') &&
    (unassignedWorks.length > 0 || unassignedMaterials.length > 0);

  const totalActivitiesCount = coursework.length + materials.length;

  function renderActivityCard(item: any, type: 'coursework' | 'material') {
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
                  {item.maxPoints ?? 100} pts
                </span>
              )}
              {topicName && (
                <span className="text-[10px] font-semibold bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] px-2 py-0.5 rounded-full">
                  {topicName}
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-xs text-[var(--app-text-secondary)] line-clamp-1 mt-1">{item.description}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-1.5 self-end sm:self-center">
          {!isMaterial && (
            <md-outlined-button
              onClick={() => {
                selectWorkForGrading(selectedCourse!.id, item);
                setActiveTabIndex(1);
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand Title */}
          <div className="flex items-center space-x-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm transition-colors"
              style={{ backgroundColor: activeCourseColor }}
            >
              <span className="material-symbols-outlined text-2xl">school</span>
            </div>
            <div>
              <span className="text-base sm:text-lg font-bold tracking-tight block leading-tight">
                {t.appTitle}
              </span>
              <span className="text-xs text-[var(--app-text-secondary)] hidden sm:block">
                {t.appSubtitle}
              </span>
            </div>
          </div>

          {/* Right Controls: Supabase Status, Dark Mode Switch, Language Switch, Profile */}
          <div className="flex items-center space-x-3">
            {/* Supabase Status Pill */}
            {supabaseStatus?.connected && (
              <div
                className={`hidden md:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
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

            {/* Language Toggle Chip */}
            <div className="flex items-center bg-[var(--md-sys-color-surface-container)] rounded-full p-0.5 border border-[var(--app-border)] text-xs">
              <button
                onClick={() => changeLanguage('en')}
                className={`px-2.5 py-1 rounded-full font-bold transition-all ${
                  lang === 'en'
                    ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-xs'
                    : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => changeLanguage('vi')}
                className={`px-2.5 py-1 rounded-full font-bold transition-all ${
                  lang === 'vi'
                    ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-xs'
                    : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
                }`}
              >
                VI
              </button>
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
              <div className="flex items-center space-x-2.5 bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] pl-1.5 pr-2 py-1 rounded-full">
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
                <button
                  onClick={handleLogout}
                  className="p-1 text-[var(--app-text-secondary)] hover:text-red-500 rounded-full transition-colors"
                  title={t.signOut}
                >
                  <span className="material-symbols-outlined text-lg">logout</span>
                </button>
              </div>
            ) : (
              <md-filled-button href="/api/auth/google">
                <span className="material-symbols-outlined" slot="icon">login</span>
                {t.signInWithGoogle}
              </md-filled-button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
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
            {/* Courses Section */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-2">
                <div>
                  <h2 className="text-lg font-bold flex items-center space-x-2">
                    <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>school</span>
                    <span>{t.coursesTitle}</span>
                  </h2>
                  <p className="text-xs text-[var(--app-text-secondary)]">{t.coursesSubtitle}</p>
                </div>
                <md-outlined-button onClick={loadCourses} disabled={loadingCourses}>
                  <span className="material-symbols-outlined" slot="icon">sync</span>
                  {t.refreshCourses}
                </md-outlined-button>
              </div>

              {loadingCourses ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] animate-pulse" />
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center text-sm text-[var(--app-text-secondary)]">
                  {t.noCoursesFound}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {courses.map((course) => {
                    const isSelected = selectedCourse?.id === course.id;
                    const thisCourseColor = courseColors[course.id] || (isDark ? '#ffc000' : '#ab2124');

                    return (
                      <div
                        key={course.id}
                        onClick={() => selectCourse(course)}
                        style={{
                          borderColor: isSelected ? thisCourseColor : undefined,
                        }}
                        className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                          isSelected
                            ? 'bg-[var(--md-sys-color-surface-container)] ring-2 shadow-sm'
                            : 'bg-[var(--app-card-bg)] border-[var(--app-border)] hover:border-[var(--md-sys-color-outline)]'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-2 min-w-0">
                            <span
                              className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: thisCourseColor }}
                            />
                            <h3 className="font-bold text-sm truncate">{course.name}</h3>
                          </div>
                          {course.alternateLink && (
                            <a
                              href={course.alternateLink}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)] p-0.5"
                              title={t.openInClassroom}
                            >
                              <span className="material-symbols-outlined text-base">open_in_new</span>
                            </a>
                          )}
                        </div>

                        <div className="text-xs text-[var(--app-text-secondary)] mt-1 truncate">
                          {course.section || course.descriptionHeading || '—'}
                        </div>

                        <div className="flex items-center justify-between mt-3 text-[11px] text-[var(--app-text-secondary)] pt-2 border-t border-[var(--app-border)]">
                          <span>{t.courseCode}: {course.enrollmentCode || '—'}</span>
                          <span
                            style={{ color: isSelected ? thisCourseColor : undefined }}
                            className="font-semibold"
                          >
                            {isSelected ? `✓ ${t.selectedCourseBadge}` : t.selectCoursePrompt}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Course Main Work Area */}
            {selectedCourse && (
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
                        {selectedCourse.section || selectedCourse.descriptionHeading || t.appSubtitle}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {/* Theme Color Picker Button */}
                      <button
                        onClick={() => setShowColorPickerModal(true)}
                        className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold rounded-full border border-white/30 backdrop-blur-xs transition-all"
                        title={t.customizeThemeColor}
                      >
                        <span className="material-symbols-outlined text-base">palette</span>
                        <span>{t.customizeThemeColor}</span>
                      </button>

                      {/* Open Classroom Link */}
                      {selectedCourse.alternateLink && (
                        <a
                          href={selectedCourse.alternateLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold rounded-full border border-white/30 backdrop-blur-xs transition-all"
                        >
                          <span>{t.openInClassroom}</span>
                          <span className="material-symbols-outlined text-base">open_in_new</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Material Design 3 Tabs */}
                <div className="border-b border-[var(--app-border)] px-4">
                  <md-tabs activeTabIndex={activeTabIndex}>
                    <md-primary-tab onClick={() => setActiveTabIndex(0)}>
                      <span className="material-symbols-outlined" slot="icon">assignment</span>
                      {t.tabClasswork} ({totalActivitiesCount})
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(1)}>
                      <span className="material-symbols-outlined" slot="icon">grade</span>
                      {t.tabGradeSync}
                    </md-primary-tab>
                    <md-primary-tab onClick={() => setActiveTabIndex(2)}>
                      <span className="material-symbols-outlined" slot="icon">group</span>
                      {t.tabStudents} ({students.length})
                    </md-primary-tab>
                  </md-tabs>
                </div>

                {/* Tab Contents */}
                <div className="p-6">
                  {/* TAB 0: CLASSWORK & TOPICS */}
                  {activeTabIndex === 0 && (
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

                      {/* Action Bar: Create Menu & Topic Filter */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[var(--app-border)]">
                        {/* Topic Filter Chips */}
                        <div className="flex items-center space-x-2 overflow-x-auto pb-1 max-w-2xl">
                          <md-filter-chip
                            label={t.allTopics}
                            selected={selectedTopicFilter === 'ALL'}
                            onClick={() => setSelectedTopicFilter('ALL')}
                          />
                          {topics.map((topic) => (
                            <md-filter-chip
                              key={topic.id}
                              label={topic.name}
                              selected={selectedTopicFilter === topic.id}
                              onClick={() => setSelectedTopicFilter(topic.id)}
                            />
                          ))}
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
                              <div className="absolute right-0 mt-2 w-72 bg-[var(--app-card-bg)] rounded-2xl shadow-xl border border-[var(--app-border)] py-2 z-50">
                                <button
                                  onClick={() => openCreateModal('ASSIGNMENT')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[var(--md-sys-color-surface-container)] flex items-center space-x-3 transition-colors"
                                >
                                  <span className="material-symbols-outlined text-blue-500">assignment</span>
                                  <span>{t.assignment}</span>
                                </button>
                                <button
                                  onClick={() => openCreateModal('QUIZ')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[var(--md-sys-color-surface-container)] flex items-center space-x-3 transition-colors"
                                >
                                  <span className="material-symbols-outlined text-emerald-500">quiz</span>
                                  <span>{t.quizAssignment}</span>
                                </button>
                                <button
                                  onClick={() => openCreateModal('QUESTION')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[var(--md-sys-color-surface-container)] flex items-center space-x-3 transition-colors"
                                >
                                  <span className="material-symbols-outlined text-amber-500">help</span>
                                  <span>{t.question}</span>
                                </button>
                                <button
                                  onClick={() => openCreateModal('MATERIAL')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[var(--md-sys-color-surface-container)] flex items-center space-x-3 transition-colors"
                                >
                                  <span className="material-symbols-outlined text-violet-500">bookmark</span>
                                  <span>{t.material}</span>
                                </button>
                                <button
                                  onClick={() => openCreateModal('REUSE')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[var(--md-sys-color-surface-container)] flex items-center space-x-3 transition-colors"
                                >
                                  <span className="material-symbols-outlined text-slate-500">repeat</span>
                                  <span>{t.reusePost}</span>
                                </button>
                                <md-divider />
                                <button
                                  onClick={() => openCreateModal('TOPIC')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[var(--md-sys-color-surface-container)] flex items-center space-x-3 transition-colors"
                                  style={{ color: activeCourseColor }}
                                >
                                  <span className="material-symbols-outlined" style={{ color: activeCourseColor }}>topic</span>
                                  <span>{t.topic}</span>
                                </button>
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
                                {topics.length > 0 ? `${t.noTopic} (${unassignedWorks.length + unassignedMaterials.length})` : `${t.tabClasswork} (${unassignedWorks.length + unassignedMaterials.length})`}
                              </div>
                              <div className="space-y-2">
                                {unassignedWorks.map((work) => renderActivityCard(work, 'coursework'))}
                                {unassignedMaterials.map((mat) => renderActivityCard(mat, 'material'))}
                              </div>
                            </div>
                          )}

                          {/* 2. Topics List */}
                          {displayedTopics.map((topic) => {
                            const topicWorks = coursework.filter((w) => w.topicId === topic.id);
                            const topicMaterials = materials.filter((m) => m.topicId === topic.id);
                            const count = topicWorks.length + topicMaterials.length;

                            return (
                              <div key={topic.id} className="space-y-3">
                                <div
                                  className="flex items-center justify-between pb-2 border-b-2"
                                  style={{ borderColor: activeCourseColor }}
                                >
                                  <div className="flex items-center space-x-2">
                                    <h3 className="text-lg font-bold">{topic.name}</h3>
                                    <span className="text-xs text-[var(--app-text-secondary)]">({count} {t.activitiesCount})</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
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

                                {count === 0 ? (
                                  <div className="py-6 text-center text-xs text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-dashed border-[var(--app-border)]">
                                    {t.noGradableWorkNotice}
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    {topicWorks.map((work) => renderActivityCard(work, 'coursework'))}
                                    {topicMaterials.map((mat) => renderActivityCard(mat, 'material'))}
                                  </div>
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

                  {/* TAB 1: GRADE SYNC TEST RUNNER */}
                  {activeTabIndex === 1 && (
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
                        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)] mb-2">
                          {t.selectWorkToGradeLabel}
                        </label>
                        {coursework.length === 0 ? (
                          <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-600 dark:text-amber-400">
                            {t.noGradableWorkNotice}
                          </div>
                        ) : (
                          <select
                            value={selectedWorkForGrading?.id || ''}
                            onChange={(e) => {
                              const found = coursework.find((w) => w.id === e.target.value);
                              if (found) selectWorkForGrading(selectedCourse.id, found);
                            }}
                            className="w-full sm:w-auto min-w-[320px] bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
                          >
                            {coursework.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.title} ({w.maxPoints ?? 100} pts)
                              </option>
                            ))}
                          </select>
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
                                {t.pointsLabel}: {selectedWorkForGrading.maxPoints ?? 100}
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
                                    <th className="px-4 py-3 w-44">{t.inputGradeHeader}</th>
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
                                                {sub.assignedGrade} / {selectedWorkForGrading.maxPoints ?? 100}
                                              </span>
                                            ) : sub.draftGrade !== null && sub.draftGrade !== undefined ? (
                                              <span className="font-medium text-amber-600 dark:text-amber-400">
                                                {sub.draftGrade} / {selectedWorkForGrading.maxPoints ?? 100}{' '}
                                                <span className="text-[10px] opacity-75">{t.draftGradeSuffix}</span>
                                              </span>
                                            ) : (
                                              <span className="text-[var(--app-text-secondary)] italic">{t.noGradeYet}</span>
                                            )}
                                          </div>
                                        </td>

                                        {/* Input Grade with Return checkbox */}
                                        <td className="px-4 py-3">
                                          <input
                                            type="number"
                                            min="0"
                                            max={selectedWorkForGrading.maxPoints ?? 100}
                                            step="0.5"
                                            value={gradeInputs[sub.id] || ''}
                                            onChange={(e) =>
                                              setGradeInputs((prev) => ({ ...prev, [sub.id]: e.target.value }))
                                            }
                                            placeholder={`0 - ${selectedWorkForGrading.maxPoints ?? 100}`}
                                            className="w-24 px-2.5 py-1 text-xs font-bold border border-[var(--app-border)] rounded-lg bg-[var(--app-card-bg)] text-[var(--app-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--md-sys-color-primary)]"
                                          />
                                          <label className="flex items-center space-x-1.5 mt-1 cursor-pointer">
                                            <input
                                              type="checkbox"
                                              checked={returnToStudent[sub.id] || false}
                                              onChange={(e) =>
                                                setReturnToStudent((prev) => ({ ...prev, [sub.id]: e.target.checked }))
                                              }
                                              className="w-3.5 h-3.5 rounded text-[var(--md-sys-color-primary)]"
                                            />
                                            <span className="text-[10px] text-[var(--app-text-secondary)]">{t.returnCheckbox}</span>
                                          </label>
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

                  {/* TAB 2: STUDENTS ROSTER */}
                  {activeTabIndex === 2 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-[var(--app-text-secondary)]">{t.studentRosterTitle}</div>
                        <md-outlined-button onClick={() => loadStudents(selectedCourse.id)} disabled={loadingStudents}>
                          <span className="material-symbols-outlined" slot="icon">refresh</span>
                          {t.refreshRoster}
                        </md-outlined-button>
                      </div>

                      {loadingStudents ? (
                        <div className="py-8 text-center text-xs text-[var(--app-text-secondary)]">
                          <md-circular-progress indeterminate />
                        </div>
                      ) : students.length === 0 ? (
                        <div className="py-12 text-center text-[var(--app-text-secondary)] text-sm bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                          {t.noStudentsInClass}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {students.map((student) => (
                            <div
                              key={student.id}
                              className="flex items-center space-x-3 p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
                            >
                              {student.photoUrl ? (
                                <img
                                  src={student.photoUrl}
                                  alt={student.fullName}
                                  className="w-10 h-10 rounded-full object-cover ring-1 ring-[var(--app-border)] flex-shrink-0"
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] flex items-center justify-center font-bold text-sm flex-shrink-0">
                                  {student.fullName.charAt(0)}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold truncate">{student.fullName}</div>
                                <div className="text-xs text-[var(--app-text-secondary)] truncate">
                                  {student.email || student.id}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--app-border)] bg-[var(--app-card-bg)] py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--app-text-secondary)] gap-4">
          <div>{t.footerRights}</div>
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

      {/* MODAL 1: CREATE ACTIVITY (All types) */}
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
                  <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                    {t.reusePost}
                  </label>
                  <select
                    onChange={(e) => {
                      const found = coursework.find((w) => w.id === e.target.value);
                      if (found) {
                        setFormTitle(`${found.title} (Copy)`);
                        setFormDescription(found.description || '');
                        setFormMaxPoints(found.maxPoints ?? 100);
                        setFormTopicId(found.topicId || '');
                      }
                    }}
                    className="w-full px-3 py-2 text-xs border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)]"
                  >
                    <option value="">-- Choose item to duplicate --</option>
                    {coursework.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Title Input */}
              <div>
                <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                  {t.titleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={t.titlePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)] text-[var(--app-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
                />
              </div>

              {/* Description */}
              {createModalType !== 'TOPIC' && (
                <div>
                  <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                    {t.descLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={t.descPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)] text-[var(--app-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
                  />
                </div>
              )}

              {/* Points & Topic */}
              {createModalType !== 'TOPIC' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {createModalType !== 'MATERIAL' && (
                    <div>
                      <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                        {t.pointsLabel}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={formMaxPoints}
                        onChange={(e) => setFormMaxPoints(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)] text-[var(--app-text-primary)]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                      {t.topicLabel}
                    </label>
                    <select
                      value={formTopicId}
                      onChange={(e) => setFormTopicId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)] text-[var(--app-text-primary)]"
                    >
                      <option value="">{t.chooseTopicPlaceholder}</option>
                      {topics.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Question Specific Formats */}
              {createModalType === 'QUESTION' && (
                <div className="space-y-3 pt-2 border-t border-[var(--app-border)]">
                  <div>
                    <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                      {t.questionTypeLabel}
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="flex items-center space-x-2 text-xs cursor-pointer">
                        <input
                          type="radio"
                          name="qType"
                          checked={formQuestionType === 'SHORT_ANSWER_QUESTION'}
                          onChange={() => setFormQuestionType('SHORT_ANSWER_QUESTION')}
                        />
                        <span>{t.shortAnswer}</span>
                      </label>
                      <label className="flex items-center space-x-2 text-xs cursor-pointer">
                        <input
                          type="radio"
                          name="qType"
                          checked={formQuestionType === 'MULTIPLE_CHOICE_QUESTION'}
                          onChange={() => setFormQuestionType('MULTIPLE_CHOICE_QUESTION')}
                        />
                        <span>{t.multipleChoice}</span>
                      </label>
                    </div>
                  </div>

                  {formQuestionType === 'MULTIPLE_CHOICE_QUESTION' && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-[var(--app-text-secondary)]">
                        {t.answerChoices}
                      </label>
                      {formChoices.map((choice, idx) => (
                        <div key={idx} className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={choice}
                            onChange={(e) => {
                              const updated = [...formChoices];
                              updated[idx] = e.target.value;
                              setFormChoices(updated);
                            }}
                            className="flex-1 px-3 py-1.5 text-xs border border-[var(--app-border)] rounded-lg bg-[var(--app-card-bg)]"
                          />
                          {formChoices.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setFormChoices(formChoices.filter((_, i) => i !== idx))}
                              className="text-red-500 p-1"
                            >
                              <span className="material-symbols-outlined text-base">close</span>
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormChoices([...formChoices, `Option ${formChoices.length + 1}`])}
                        className="text-xs font-bold text-[var(--md-sys-color-primary)] hover:underline"
                      >
                        {t.addChoice}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Link Attachment for Quiz & Material */}
              {(createModalType === 'QUIZ' || createModalType === 'MATERIAL') && (
                <div>
                  <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                    {t.linkAttachmentLabel}
                  </label>
                  <input
                    type="url"
                    value={formLink}
                    onChange={(e) => setFormLink(e.target.value)}
                    placeholder="https://docs.google.com/forms/..."
                    className="w-full px-3.5 py-2.5 text-xs border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)] text-[var(--app-text-primary)]"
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

      {/* MODAL 2: EDIT ACTIVITY */}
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
                <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                  {t.titleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)]"
                />
              </div>

              {editingItem.type !== 'topic' && (
                <div>
                  <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                    {t.descLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)]"
                  />
                </div>
              )}

              {editingItem.type !== 'topic' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {editingItem.type !== 'material' && (
                    <div>
                      <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                        {t.pointsLabel}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={formMaxPoints}
                        onChange={(e) => setFormMaxPoints(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                      {t.topicLabel}
                    </label>
                    <select
                      value={formTopicId}
                      onChange={(e) => setFormTopicId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)]"
                    >
                      <option value="">{t.chooseTopicPlaceholder}</option>
                      {topics.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <md-text-button type="button" onClick={() => setEditingItem(null)}>
                  {t.cancel}
                </md-text-button>
                <md-filled-button
                  type="submit"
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

      {/* MODAL 3: COURSE THEME COLOR PICKER */}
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
                    <button
                      key={preset.hex}
                      onClick={() => setCustomColorInput(preset.hex)}
                      className={`h-9 rounded-xl flex items-center justify-center transition-transform hover:scale-105 ${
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
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom HEX Input */}
              <div>
                <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                  {t.customHexColor}
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={customColorInput}
                    onChange={(e) => setCustomColorInput(e.target.value)}
                    className="w-10 h-10 rounded-xl cursor-pointer border border-[var(--app-border)] p-0.5 bg-transparent"
                  />
                  <input
                    type="text"
                    value={customColorInput}
                    onChange={(e) => setCustomColorInput(e.target.value)}
                    placeholder="#1967d2"
                    className="flex-1 px-3.5 py-2 text-sm border border-[var(--app-border)] rounded-xl bg-[var(--app-card-bg)] font-mono uppercase"
                  />
                </div>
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
    </div>
  );
}
