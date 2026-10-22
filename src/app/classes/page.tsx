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
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdOutlinedTextField,
  MdSwitch,
  MdCheckbox,
  MdCircularProgress,
  MdDivider,
  MdTabs,
  MdPrimaryTab,
} from '@/components/md3';

type ActivityType = 'ASSIGNMENT' | 'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION' | 'MATERIAL' | 'TOPIC';

const LEVEL_OPTIONS = [
  'Tiền Bậc 1 | Pre A1',
  'Bậc 1 | A1',
  'Bậc 2 | A2',
  'Bậc 3 | B1',
  'Bậc 4 | B2',
  'Custom',
];

export default function ClassesPage() {
  const {
    authStatus,
    loadingAuth,
    lang,
    t,
    courses,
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
    errorMessage,
    setErrorMessage,
  } = useApp();

  // Selected Course details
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

  const formTitleRef = useRef<any>(null);
  const formDescRef = useRef<any>(null);
  const formLinkRef = useRef<any>(null);

  // Edit Modal
  const [editingItem, setEditingItem] = useState<{
    type: 'coursework' | 'material' | 'topic';
    id: string;
    item: any;
  } | null>(null);
  const editTitleRef = useRef<any>(null);
  const editDescRef = useRef<any>(null);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Grade Sync State
  const [selectedWorkForGrading, setSelectedWorkForGrading] = useState<ClassroomCourseWork | null>(null);
  const [submissions, setSubmissions] = useState<ClassroomSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradeInputs, setGradeInputs] = useState<{ [submissionId: string]: string }>({});
  const [returnToStudent, setReturnToStudent] = useState<{ [submissionId: string]: boolean }>({});
  const [syncingSubmissionId, setSyncingSubmissionId] = useState<string | null>(null);
  const [syncSuccessId, setSyncSuccessId] = useState<string | null>(null);

  // Settings State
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

  // Collapsed topics state
  const [collapsedTopics, setCollapsedTopics] = useState<{ [topicId: string]: boolean }>({});

  // Color picker modal
  const [showColorPickerModal, setShowColorPickerModal] = useState(false);
  const [customColorInput, setCustomColorInput] = useState('#ab2124');

  // Sorting
  const [activitySortMode, setActivitySortMode] = useState<'CHRONO_ASC' | 'CHRONO_DESC' | 'TITLE_ASC'>('CHRONO_ASC');
  const [customActivityOrders, setCustomActivityOrders] = useState<{ [groupKey: string]: string[] }>({});
  const [customTopicOrders, setCustomTopicOrders] = useState<{ [courseId: string]: string[] }>({});

  // Calendar State
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [selectedCalDay, setSelectedCalDay] = useState<{ year: number; month: number; day: number } | null>(null);

  // Google Meet URL derived strictly from room field if it contains a meet link
  const meetUrl = useMemo(() => {
    if (!selectedCourse?.room) return null;
    const roomText = selectedCourse.room.trim();
    if (roomText.toLowerCase().includes('meet.google.com')) {
      return roomText.startsWith('http') ? roomText : `https://${roomText}`;
    }
    return null;
  }, [selectedCourse]);

  // Load course data when selectedCourse changes
  useEffect(() => {
    if (selectedCourse) {
      setSettingsName(selectedCourse.name || '');
      setSettingsSection(selectedCourse.section || '');
      setSettingsDescription(selectedCourse.descriptionHeading || selectedCourse.description || '');
      setSettingsRoom(selectedCourse.room || '');

      const currentLvl = courseLevels[selectedCourse.id] || '';
      if (LEVEL_OPTIONS.slice(0, 5).includes(currentLvl)) {
        setSelectedLevelOption(currentLvl);
        setCustomLevelText('');
      } else if (currentLvl) {
        setSelectedLevelOption('Custom');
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
      }
    }
  }, [selectedCourse]);

  async function loadTopics(courseId: string) {
    setLoadingTopics(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/topics`);
      const data = await res.json();
      setTopics(data.topics || []);
    } catch (err) {
      console.warn('Failed to load topics:', err);
    } finally {
      setLoadingTopics(false);
    }
  }

  async function loadCoursework(courseId: string) {
    setLoadingCoursework(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework`);
      const data = await res.json();
      setCoursework(data.courseWork || []);
    } catch (err) {
      console.warn('Failed to load coursework:', err);
    } finally {
      setLoadingCoursework(false);
    }
  }

  async function loadMaterials(courseId: string) {
    setLoadingMaterials(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/materials`);
      const data = await res.json();
      setMaterials(data.courseWorkMaterial || []);
    } catch (err) {
      console.warn('Failed to load materials:', err);
    } finally {
      setLoadingMaterials(false);
    }
  }

  async function loadStudents(courseId: string) {
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/students`);
      const data = await res.json();
      setStudents(data.students || []);
    } catch (err) {
      console.warn('Failed to load students:', err);
    } finally {
      setLoadingStudents(false);
    }
  }

  async function loadTeachers(courseId: string) {
    setLoadingTeachers(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/teachers`);
      const data = await res.json();
      setTeachers(data.teachers || []);
    } catch (err) {
      console.warn('Failed to load teachers:', err);
    } finally {
      setLoadingTeachers(false);
    }
  }

  async function loadAnnouncements(courseId: string) {
    setLoadingAnnouncements(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/announcements`);
      const data = await res.json();
      setAnnouncements(data.announcements || []);
    } catch (err) {
      console.warn('Failed to load announcements:', err);
    } finally {
      setLoadingAnnouncements(false);
    }
  }

  async function loadDriveFiles(courseId: string, folderId: string) {
    setLoadingDriveFiles(true);
    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/drive?folderId=${encodeURIComponent(folderId)}`
      );
      const data = await res.json();
      setDriveFiles(data.files || []);
    } catch (err) {
      console.warn('Failed to load drive files:', err);
    } finally {
      setLoadingDriveFiles(false);
    }
  }

  async function handlePostAnnouncement(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const text = (announcementText || announcementRef.current?.value || '').trim();
    if (!text) {
      alert(lang === 'vi' ? 'Vui lòng nhập nội dung thông báo' : 'Please enter announcement text');
      return;
    }
    if (!selectedCourse) return;
    setIsPostingAnnouncement(true);
    setStreamPostError(null);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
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
      if (!res.ok) throw new Error(data.error || 'Failed to share folder');
      setDriveShareSuccess(t.sharedSuccess);
      setDriveShareEmail('');
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSharingDrive(false);
    }
  }

  async function handleSaveSettings(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse) return;
    setIsSavingSettings(true);
    setSettingsSuccessMessage(null);
    setErrorMessage(null);
    try {
      const finalLevel = selectedLevelOption === 'Custom' ? customLevelText.trim() : selectedLevelOption;
      if (finalLevel) {
        setCourseLevel(selectedCourse.id, finalLevel);
      }

      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: settingsName.trim() || undefined,
          section: settingsSection.trim() || undefined,
          descriptionHeading: settingsDescription.trim() || undefined,
          room: settingsRoom.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update course');

      setSettingsSuccessMessage(t.settingsSaved);
      await loadCourses();
      if (data.course) {
        setSelectedCourse(data.course);
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSavingSettings(false);
    }
  }

  // Create submission / activity
  async function handleCreateSubmit(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const title = (formTitle || formTitleRef.current?.value || '').trim();
    if (!title) {
      alert(lang === 'vi' ? 'Vui lòng nhập tiêu đề' : 'Please enter a title');
      return;
    }
    if (!selectedCourse || !createModalType) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      let endpoint = '';
      let bodyData: any = {};
      const desc = (formDescription || formDescRef.current?.value || '').trim();

      if (createModalType === 'TOPIC') {
        endpoint = `/api/classroom/courses/${selectedCourse.id}/topics`;
        bodyData = { name: title };
      } else if (createModalType === 'MATERIAL') {
        endpoint = `/api/classroom/courses/${selectedCourse.id}/materials`;
        bodyData = {
          title,
          description: desc,
          topicId: formTopicId || undefined,
          link: formLink.trim() || undefined,
        };
      } else {
        endpoint = `/api/classroom/courses/${selectedCourse.id}/coursework`;
        bodyData = {
          title,
          description: desc,
          workType: createModalType === 'MULTIPLE_CHOICE_QUESTION' || createModalType === 'SHORT_ANSWER_QUESTION' ? 'QUESTION' : 'ASSIGNMENT',
          maxPoints: formMaxPoints,
          topicId: formTopicId || undefined,
          questionType: createModalType === 'MULTIPLE_CHOICE_QUESTION' || createModalType === 'SHORT_ANSWER_QUESTION' ? formQuestionType : undefined,
          choices: formQuestionType === 'MULTIPLE_CHOICE_QUESTION' ? formChoices : undefined,
          link: formLink.trim() || undefined,
        };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create item');

      setCreateModalType(null);
      setFormTitle('');
      setFormDescription('');
      setFormLink('');
      if (formTitleRef.current) formTitleRef.current.value = '';
      if (formDescRef.current) formDescRef.current.value = '';

      if (createModalType === 'TOPIC') await loadTopics(selectedCourse.id);
      else if (createModalType === 'MATERIAL') await loadMaterials(selectedCourse.id);
      else await loadCoursework(selectedCourse.id);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEditSubmit(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    if (!selectedCourse || !editingItem) return;
    const title = (formTitle || editTitleRef.current?.value || '').trim();
    if (!title) {
      alert(lang === 'vi' ? 'Tiêu đề không được để trống' : 'Title cannot be empty');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      let endpoint = '';
      let bodyData: any = {};
      const desc = (formDescription || editDescRef.current?.value || '').trim();

      if (editingItem.type === 'topic') {
        endpoint = `/api/classroom/courses/${selectedCourse.id}/topics/${editingItem.id}`;
        bodyData = { name: title };
      } else if (editingItem.type === 'material') {
        endpoint = `/api/classroom/courses/${selectedCourse.id}/materials/${editingItem.id}`;
        bodyData = {
          title,
          description: desc,
          topicId: formTopicId || undefined,
        };
      } else {
        endpoint = `/api/classroom/courses/${selectedCourse.id}/coursework/${editingItem.id}`;
        bodyData = {
          title,
          description: desc,
          maxPoints: formMaxPoints,
          topicId: formTopicId || undefined,
        };
      }

      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update item');

      setEditingItem(null);
      if (editingItem.type === 'topic') await loadTopics(selectedCourse.id);
      else if (editingItem.type === 'material') await loadMaterials(selectedCourse.id);
      else await loadCoursework(selectedCourse.id);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteItem(type: 'coursework' | 'material' | 'topic', id: string) {
    if (!confirm(t.confirmDelete)) return;
    if (!selectedCourse) return;
    setDeletingId(id);
    try {
      const endpoint =
        type === 'topic'
          ? `/api/classroom/courses/${selectedCourse.id}/topics/${id}`
          : type === 'material'
          ? `/api/classroom/courses/${selectedCourse.id}/materials/${id}`
          : `/api/classroom/courses/${selectedCourse.id}/coursework/${id}`;

      const res = await fetch(endpoint, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');

      if (type === 'topic') await loadTopics(selectedCourse.id);
      else if (type === 'material') await loadMaterials(selectedCourse.id);
      else await loadCoursework(selectedCourse.id);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function loadSubmissions(workId: string) {
    if (!selectedCourse) return;
    setLoadingSubmissions(true);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework/${workId}/submissions`);
      const data = await res.json();
      const subs = data.submissions || [];
      setSubmissions(subs);
      const inputs: { [id: string]: string } = {};
      subs.forEach((sub: ClassroomSubmission) => {
        inputs[sub.id] = sub.assignedGrade !== null && sub.assignedGrade !== undefined ? String(sub.assignedGrade) : '';
      });
      setGradeInputs(inputs);
    } catch (err) {
      console.warn('Failed to load submissions:', err);
    } finally {
      setLoadingSubmissions(false);
    }
  }

  async function handleSyncGrade(submissionId: string) {
    if (!selectedCourse || !selectedWorkForGrading) return;
    const grade = gradeInputs[submissionId];
    if (grade === undefined || grade === '') {
      alert(lang === 'vi' ? 'Vui lòng nhập điểm trước khi đồng bộ' : 'Please enter a grade first');
      return;
    }
    setSyncingSubmissionId(submissionId);
    setSyncSuccessId(null);
    try {
      const res = await fetch(
        `/api/classroom/courses/${selectedCourse.id}/coursework/${selectedWorkForGrading.id}/sync-grade`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submissionId,
            assignedGrade: Number(grade),
            draftGrade: Number(grade),
            returnSubmission: Boolean(returnToStudent[submissionId]),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sync grade');
      setSyncSuccessId(submissionId);
      await loadSubmissions(selectedWorkForGrading.id);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setSyncingSubmissionId(null);
    }
  }

  // Calendar Helpers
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
    const today = new Date();
    setCalYear(today.getFullYear());
    setCalMonth(today.getMonth());
    setSelectedCalDay({ year: today.getFullYear(), month: today.getMonth(), day: today.getDate() });
  }

  // Auth Loading
  if (loadingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <MdCircularProgress indeterminate />
      </div>
    );
  }

  // Not Authenticated
  if (!authStatus.authenticated) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-lg mx-auto py-20 space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] shadow-sm">
          <span className="material-symbols-outlined text-4xl">school</span>
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold">{t.appTitle}</h2>
          <p className="text-sm text-[var(--app-text-secondary)]">{t.signInDesc}</p>
        </div>
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs sm:text-sm font-medium flex items-center space-x-2">
            <span className="material-symbols-outlined text-lg">error</span>
            <span>{errorMessage}</span>
          </div>
        )}
        <Link href="/api/auth/google" className="no-underline">
          <MdFilledButton style={{ height: '48px', fontSize: '15px' }}>
            <span className="material-symbols-outlined" slot="icon">login</span>
            <span>{t.continueWithGoogle}</span>
          </MdFilledButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs sm:text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <span className="material-symbols-outlined text-lg">error</span>
            <span>{errorMessage}</span>
          </div>
          <MdIconButton onClick={() => setErrorMessage(null)}>
            <span className="material-symbols-outlined">close</span>
          </MdIconButton>
        </div>
      )}

      {/* VIEW 1: ALL CLASSES GRID (When no course is selected) */}
      {!selectedCourse ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2">
            <h2 className="text-xl sm:text-2xl font-bold flex items-center space-x-2">
              <span className="material-symbols-outlined text-2xl text-[var(--app-primary)]">school</span>
              <span>{t.coursesTitle}</span>
            </h2>
            <MdTextButton onClick={loadCourses} disabled={loadingCourses}>
              <span className="material-symbols-outlined" slot="icon">refresh</span>
              <span>{t.refreshCourses}</span>
            </MdTextButton>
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
              <span>{t.noCoursesFound}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {courses.map((course) => {
                const thisColor = courseColors[course.id] || (isDark ? '#ffc000' : '#ab2124');
                return (
                  <div
                    key={course.id}
                    onClick={() => setSelectedCourse(course)}
                    className="group cursor-pointer rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between"
                    style={{ minHeight: '270px' }}
                  >
                    {/* Top Banner */}
                    <div
                      className="p-5 text-white relative transition-all duration-300"
                      style={{ backgroundColor: thisColor }}
                    >
                      <div className="pr-12">
                        <h3 className="font-bold text-lg leading-snug line-clamp-2 group-hover:underline">
                          {course.name}
                        </h3>
                        <p className="text-xs text-white/90 truncate mt-1">
                          {[course.section, courseLevels[course.id], course.descriptionHeading].filter(Boolean).join(' • ')}
                        </p>
                      </div>

                      {/* Avatar */}
                      <div className="absolute right-4 -bottom-6">
                        {authStatus.user?.picture ? (
                          <img
                            src={authStatus.user.picture}
                            alt={authStatus.user.name}
                            className="w-12 h-12 rounded-full object-cover ring-4 ring-[var(--app-card-bg)] shadow-md"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] ring-4 ring-[var(--app-card-bg)] flex items-center justify-center font-bold text-base shadow-md">
                            {authStatus.user?.name.charAt(0) || 'T'}
                          </div>
                        )}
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

                    {/* Card Footer */}
                    <div className="px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--app-primary)]">
                        {t.selectCoursePrompt}
                      </span>
                      {course.alternateLink && (
                        <div onClick={(e) => e.stopPropagation()}>
                          <Link href={course.alternateLink} target="_blank" title={t.openInClassroom} className="text-inherit">
                            <MdIconButton>
                              <span className="material-symbols-outlined text-base">open_in_new</span>
                            </MdIconButton>
                          </Link>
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
        /* VIEW 2: SELECTED COURSE VIEW WITH TABS */
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1">
            <MdTextButton onClick={() => setSelectedCourse(null)}>
              <span className="material-symbols-outlined" slot="icon">arrow_back</span>
              <span>{t.allClasses}</span>
            </MdTextButton>
          </div>

          <div className="bg-[var(--app-card-bg)] rounded-3xl border border-[var(--app-border)] shadow-sm overflow-hidden">
            {/* Course Header Banner */}
            <div
              className="p-6 sm:p-8 text-white relative transition-colors"
              style={{ backgroundColor: activeCourseColor }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono uppercase px-2 py-0.5 rounded-full bg-white/20 font-bold">
                      {selectedCourse.section || t.classSection}
                    </span>
                    {courseLevels[selectedCourse.id] && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/20">
                        {courseLevels[selectedCourse.id]}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">{selectedCourse.name}</h1>
                  {selectedCourse.descriptionHeading && (
                    <p className="text-xs text-white/90 max-w-xl">{selectedCourse.descriptionHeading}</p>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <MdFilledButton
                    onClick={() => {
                      setCustomColorInput(activeCourseColor);
                      setShowColorPickerModal(true);
                    }}
                    style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff' }}
                  >
                    <span className="material-symbols-outlined" slot="icon">palette</span>
                    <span>{t.customizeThemeColor}</span>
                  </MdFilledButton>

                  {meetUrl && (
                    <Link href={meetUrl} target="_blank" className="no-underline">
                      <MdFilledButton style={{ backgroundColor: '#188038', color: '#fff' }}>
                        <span className="material-symbols-outlined" slot="icon">video_call</span>
                        <span>Google Meet</span>
                      </MdFilledButton>
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* TAB NAVIGATION: MD3 Tabs */}
            <div className="border-b border-[var(--app-border)] bg-[var(--app-card-bg)] px-2">
              <MdTabs
                activeTabIndex={activeTabIndex}
                onChange={(e: any) => setActiveTabIndex(e.target.activeTabIndex)}
              >
                <MdPrimaryTab onClick={() => setActiveTabIndex(0)}>
                  <span className="material-symbols-outlined" slot="icon">chat</span>
                  <span>{t.tabStream}</span>
                </MdPrimaryTab>
                <MdPrimaryTab onClick={() => setActiveTabIndex(1)}>
                  <span className="material-symbols-outlined" slot="icon">assignment</span>
                  <span>{t.tabClasswork}</span>
                </MdPrimaryTab>
                <MdPrimaryTab onClick={() => setActiveTabIndex(2)}>
                  <span className="material-symbols-outlined" slot="icon">people</span>
                  <span>{t.tabPeople}</span>
                </MdPrimaryTab>
                <MdPrimaryTab onClick={() => setActiveTabIndex(3)}>
                  <span className="material-symbols-outlined" slot="icon">grade</span>
                  <span>{t.tabGrades}</span>
                </MdPrimaryTab>
                <MdPrimaryTab onClick={() => setActiveTabIndex(4)}>
                  <span className="material-symbols-outlined" slot="icon">calendar_month</span>
                  <span>{t.tabCalendar}</span>
                </MdPrimaryTab>
                <MdPrimaryTab onClick={() => setActiveTabIndex(5)}>
                  <span className="material-symbols-outlined" slot="icon">folder_shared</span>
                  <span>{t.tabDrive}</span>
                </MdPrimaryTab>
                <MdPrimaryTab onClick={() => setActiveTabIndex(6)}>
                  <span className="material-symbols-outlined" slot="icon">settings</span>
                  <span>{t.tabSettings}</span>
                </MdPrimaryTab>
              </MdTabs>
            </div>

            {/* TAB CONTENT PANELS */}
            <div className="p-4 sm:p-6 lg:p-8">
              {/* TAB 0: STREAM */}
              {activeTabIndex === 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {/* Left Column: Course Code & Meet */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
                        {t.courseCode}
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold font-mono tracking-widest text-[var(--app-primary)]">
                          {selectedCourse.enrollmentCode || 'N/A'}
                        </span>
                        {selectedCourse.enrollmentCode && (
                          <MdIconButton
                            onClick={() => {
                              navigator.clipboard.writeText(selectedCourse.enrollmentCode!);
                              setCodeCopied(true);
                              setTimeout(() => setCodeCopied(false), 2000);
                            }}
                            title={t.copyCode}
                          >
                            <span className="material-symbols-outlined">
                              {codeCopied ? 'check' : 'content_copy'}
                            </span>
                          </MdIconButton>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Announcement Form & Stream Posts */}
                  <div className="md:col-span-3 space-y-4">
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
                            <MdOutlinedTextField
                              ref={(el: any) => {
                                announcementRef.current = el;
                                if (el && !el._vwrBound) {
                                  el._vwrBound = true;
                                  el.addEventListener('input', (evt: any) => {
                                    setAnnouncementText(el.value || evt.target?.value || '');
                                  });
                                }
                              }}
                              type="textarea"
                              rows={3}
                              label={t.announcementPlaceholder}
                              value={announcementText}
                              onInput={(e: any) => setAnnouncementText(e.target.value)}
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
                          <MdFilledButton
                            type="button"
                            onClick={handlePostAnnouncement}
                            disabled={isPostingAnnouncement}
                          >
                            <span className="material-symbols-outlined" slot="icon">send</span>
                            <span>{isPostingAnnouncement ? t.saving : t.postBtn}</span>
                          </MdFilledButton>
                        </div>
                      </form>
                    </div>

                    {/* Announcement Feed */}
                    {loadingAnnouncements ? (
                      <div className="py-8 text-center">
                        <MdCircularProgress indeterminate />
                      </div>
                    ) : announcements.length === 0 ? (
                      <div className="py-12 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">chat_bubble_outline</span>
                        <span>{t.noAnnouncements}</span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {announcements.map((ann) => (
                          <div key={ann.id} className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-2">
                            <div className="flex items-center justify-between text-xs text-[var(--app-text-secondary)]">
                              <span className="font-semibold text-[var(--app-text)]">{authStatus.user?.name}</span>
                              <span>{ann.creationTime ? new Date(ann.creationTime).toLocaleString() : ''}</span>
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{ann.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 1: CLASSWORK */}
              {activeTabIndex === 1 && (
                <div className="space-y-6">
                  {/* Action Bar: Create Activity & Topic Filter */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
                    <div className="flex items-center space-x-3">
                      <MdFilledButton onClick={() => setCreateModalType('ASSIGNMENT')}>
                        <span className="material-symbols-outlined" slot="icon">add</span>
                        <span>{t.assignment}</span>
                      </MdFilledButton>

                      <MdOutlinedButton onClick={() => setCreateModalType('MATERIAL')}>
                        <span className="material-symbols-outlined" slot="icon">book</span>
                        <span>{t.material}</span>
                      </MdOutlinedButton>

                      <MdTextButton onClick={() => setCreateModalType('TOPIC')}>
                        <span className="material-symbols-outlined" slot="icon">create_new_folder</span>
                        <span>{t.topic}</span>
                      </MdTextButton>
                    </div>

                    {/* Topic Filter Dropdown */}
                    {topics.length > 0 && (
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold text-[var(--app-text-secondary)]">{t.topicFilterLabel}:</span>
                        <select
                          value={selectedTopicFilter}
                          onChange={(e) => setSelectedTopicFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold text-[var(--app-text)] outline-none"
                        >
                          <option value="ALL">{t.allTopics}</option>
                          {topics.map((tp) => (
                            <option key={tp.id} value={tp.id}>{tp.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Coursework List */}
                  {loadingCoursework || loadingMaterials ? (
                    <div className="py-12 text-center">
                      <MdCircularProgress indeterminate />
                    </div>
                  ) : coursework.length === 0 && materials.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[var(--app-text-secondary)] bg-[var(--md-sys-color-surface-container)] rounded-2xl border border-[var(--app-border)]">
                      <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">assignment</span>
                      <span>{t.noCoursework}</span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {coursework
                        .filter((cw) => selectedTopicFilter === 'ALL' || cw.topicId === selectedTopicFilter)
                        .map((cw) => (
                          <div
                            key={cw.id}
                            className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs flex items-center justify-between gap-4 hover:border-[var(--app-primary)]/40 transition-colors"
                          >
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                              <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center flex-shrink-0">
                                <span className="material-symbols-outlined text-xl">assignment</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-bold text-sm truncate">{cw.title}</h4>
                                <p className="text-xs text-[var(--app-text-secondary)] truncate">
                                  {cw.maxPoints !== undefined ? `${cw.maxPoints} pts` : t.ungraded}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-1">
                              {cw.alternateLink && (
                                <Link href={cw.alternateLink} target="_blank" title={t.openInClassroom} className="text-inherit">
                                  <MdIconButton>
                                    <span className="material-symbols-outlined text-base">open_in_new</span>
                                  </MdIconButton>
                                </Link>
                              )}
                              <MdIconButton
                                onClick={() => handleDeleteItem('coursework', cw.id)}
                                disabled={deletingId === cw.id}
                                title={t.delete}
                              >
                                <span className="material-symbols-outlined text-base text-red-500">delete</span>
                              </MdIconButton>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PEOPLE */}
              {activeTabIndex === 2 && (
                <div className="space-y-8 max-w-3xl mx-auto">
                  {/* Teachers Roster */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold flex items-center justify-between border-b border-[var(--app-border)] pb-2">
                      <span className="text-[var(--app-primary)]">{t.teachersTitle}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)]">
                        {teachers.length}
                      </span>
                    </h3>
                    <div className="divide-y divide-[var(--app-border)]">
                      {teachers.map((tch) => (
                        <div key={tch.id} className="py-3 flex items-center space-x-3">
                          {tch.photoUrl ? (
                            <img src={tch.photoUrl} alt={tch.fullName} className="w-9 h-9 rounded-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs">
                              {tch.fullName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-sm">{tch.fullName}</p>
                            {tch.email && <p className="text-xs text-[var(--app-text-secondary)]">{tch.email}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Students Roster */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold flex items-center justify-between border-b border-[var(--app-border)] pb-2">
                      <span className="text-[var(--app-primary)]">{t.studentsTitle}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)]">
                        {students.length}
                      </span>
                    </h3>
                    {students.length === 0 ? (
                      <p className="text-sm text-[var(--app-text-secondary)] italic py-4">{t.noStudentsInClass}</p>
                    ) : (
                      <div className="divide-y divide-[var(--app-border)]">
                        {students.map((st) => (
                          <div key={st.id} className="py-3 flex items-center space-x-3">
                            {st.photoUrl ? (
                              <img src={st.photoUrl} alt={st.fullName} className="w-9 h-9 rounded-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-highest)] flex items-center justify-center font-bold text-xs">
                                {st.fullName.charAt(0)}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-sm">{st.fullName}</p>
                              {st.email && <p className="text-xs text-[var(--app-text-secondary)]">{st.email}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: GRADES */}
              {activeTabIndex === 3 && (
                <div className="space-y-6">
                  {/* Select Coursework for Grading */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-[var(--app-text-secondary)]">{t.selectWorkToGradeLabel}</span>
                      <select
                        value={selectedWorkForGrading?.id || ''}
                        onChange={(e) => {
                          const work = coursework.find((w) => w.id === e.target.value) || null;
                          setSelectedWorkForGrading(work);
                          if (work) loadSubmissions(work.id);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold text-[var(--app-text)] outline-none"
                      >
                        <option value="">-- {lang === 'vi' ? 'Chọn bài tập cần chấm' : 'Choose activity to grade'} --</option>
                        {coursework.map((w) => (
                          <option key={w.id} value={w.id}>{w.title} ({w.maxPoints !== undefined ? `${w.maxPoints} pts` : t.ungraded})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Submissions Table */}
                  {selectedWorkForGrading && (
                    <div className="border border-[var(--app-border)] rounded-2xl overflow-hidden bg-[var(--app-card-bg)] shadow-xs">
                      {loadingSubmissions ? (
                        <div className="py-12 text-center">
                          <MdCircularProgress indeterminate />
                        </div>
                      ) : submissions.length === 0 ? (
                        <div className="p-8 text-center text-sm text-[var(--app-text-secondary)]">
                          {t.noStudentsInWork}
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]">
                            <tr>
                              <th className="p-3 font-bold">{t.studentHeader}</th>
                              <th className="p-3 font-bold">{t.statusHeader}</th>
                              <th className="p-3 font-bold">{t.inputGradeHeader}</th>
                              <th className="p-3 font-bold">{t.returnCheckbox}</th>
                              <th className="p-3 font-bold text-right">{t.actionsHeader}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--app-border)]">
                            {submissions.map((sub) => {
                              const st = students.find((s) => s.id === sub.userId);
                              const isSyncing = syncingSubmissionId === sub.id;
                              const isSuccess = syncSuccessId === sub.id;
                              return (
                                <tr key={sub.id} className="hover:bg-[var(--md-sys-color-surface-container-low)]">
                                  <td className="p-3 font-semibold">{st?.fullName || sub.userId}</td>
                                  <td className="p-3">
                                    <span className="px-2 py-0.5 rounded-full bg-slate-500/10 text-[11px] font-semibold">
                                      {sub.state}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    <input
                                      type="number"
                                      value={gradeInputs[sub.id] || ''}
                                      onChange={(e) => setGradeInputs({ ...gradeInputs, [sub.id]: e.target.value })}
                                      className="w-20 px-2 py-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] font-semibold"
                                      placeholder="0"
                                      max={selectedWorkForGrading.maxPoints || 100}
                                    />
                                  </td>
                                  <td className="p-3">
                                    <MdCheckbox
                                      checked={Boolean(returnToStudent[sub.id])}
                                      onChange={(e: any) => setReturnToStudent({ ...returnToStudent, [sub.id]: e.target.checked })}
                                    />
                                  </td>
                                  <td className="p-3 text-right">
                                    <MdFilledButton
                                      onClick={() => handleSyncGrade(sub.id)}
                                      disabled={isSyncing}
                                    >
                                      <span className="material-symbols-outlined" slot="icon">
                                        {isSuccess ? 'check' : 'sync'}
                                      </span>
                                      <span>{isSyncing ? t.syncingBtn : isSuccess ? (lang === 'vi' ? 'Đã đồng bộ' : 'Synced') : t.syncGradeBtn}</span>
                                    </MdFilledButton>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: CALENDAR */}
              {activeTabIndex === 4 && (
                <div className="space-y-6 max-w-4xl mx-auto">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">
                      {new Date(calYear, calMonth).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' })}
                    </h3>
                    <div className="flex items-center space-x-1">
                      <MdIconButton onClick={prevCalMonth}>
                        <span className="material-symbols-outlined">chevron_left</span>
                      </MdIconButton>
                      <MdTextButton onClick={goToCalToday}>
                        <span>{t.calendarToday}</span>
                      </MdTextButton>
                      <MdIconButton onClick={nextCalMonth}>
                        <span className="material-symbols-outlined">chevron_right</span>
                      </MdIconButton>
                    </div>
                  </div>

                  {/* Calendar Grid */}
                  <div className="border border-[var(--app-border)] rounded-2xl overflow-hidden bg-[var(--app-card-bg)] shadow-xs">
                    <div className="grid grid-cols-7 border-b border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-center text-xs font-bold py-2">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                        <div key={d}>{d}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 divide-x divide-y divide-[var(--app-border)]">
                      {Array.from({ length: 35 }).map((_, i) => (
                        <div key={i} className="min-h-[70px] p-2 text-xs hover:bg-[var(--md-sys-color-surface-container-low)] transition-colors">
                          <span className="font-semibold opacity-60">{(i % 31) + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: DRIVE */}
              {activeTabIndex === 5 && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-3">
                    <h4 className="font-bold text-sm">{t.driveTitle}</h4>
                    <p className="text-xs text-[var(--app-text-secondary)]">{t.shareWithTeachersDesc}</p>
                    <form onSubmit={handleShareDriveFolder} className="flex gap-2">
                      <input
                        type="email"
                        placeholder="teacher@example.com"
                        value={driveShareEmail}
                        onChange={(e) => setDriveShareEmail(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none"
                      />
                      <MdFilledButton type="submit" disabled={isSharingDrive}>
                        <span className="material-symbols-outlined" slot="icon">share</span>
                        <span>{isSharingDrive ? t.sharing : t.shareWithTeacherBtn}</span>
                      </MdFilledButton>
                    </form>
                    {driveShareSuccess && (
                      <p className="text-xs text-emerald-600 font-semibold">{driveShareSuccess}</p>
                    )}
                  </div>

                  {/* Drive Files List */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--app-text-secondary)]">{t.filesInFolder}</h4>
                    {loadingDriveFiles ? (
                      <div className="py-8 text-center"><MdCircularProgress indeterminate /></div>
                    ) : driveFiles.length === 0 ? (
                      <p className="text-xs text-[var(--app-text-secondary)] italic py-4">{t.noDriveFiles}</p>
                    ) : (
                      <div className="divide-y divide-[var(--app-border)] border border-[var(--app-border)] rounded-2xl overflow-hidden bg-[var(--app-card-bg)]">
                        {driveFiles.map((file) => (
                          <div key={file.id} className="p-3 flex items-center justify-between hover:bg-[var(--md-sys-color-surface-container-low)]">
                            <span className="font-medium text-xs truncate max-w-sm">{file.name}</span>
                            {file.webViewLink && (
                              <Link href={file.webViewLink} target="_blank" className="text-inherit">
                                <MdIconButton>
                                  <span className="material-symbols-outlined text-base">open_in_new</span>
                                </MdIconButton>
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: SETTINGS */}
              {activeTabIndex === 6 && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  <form onSubmit={handleSaveSettings} className="space-y-6">
                    {settingsSuccessMessage && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-semibold flex items-center space-x-2">
                        <span className="material-symbols-outlined text-base">check_circle</span>
                        <span>{settingsSuccessMessage}</span>
                      </div>
                    )}

                    <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
                      <h4 className="font-bold text-base border-b border-[var(--app-border)] pb-2">{t.classDetails}</h4>
                      <MdOutlinedTextField
                        label={t.className}
                        value={settingsName}
                        onInput={(e: any) => setSettingsName(e.target.value)}
                        style={{ width: '100%' }}
                      />
                      <MdOutlinedTextField
                        label={t.classSection}
                        value={settingsSection}
                        onInput={(e: any) => setSettingsSection(e.target.value)}
                        style={{ width: '100%' }}
                      />
                      <MdOutlinedTextField
                        label={t.classRoom}
                        value={settingsRoom}
                        onInput={(e: any) => setSettingsRoom(e.target.value)}
                        style={{ width: '100%' }}
                      />
                      <MdOutlinedTextField
                        type="textarea"
                        rows={3}
                        label={t.classDescription}
                        value={settingsDescription}
                        onInput={(e: any) => setSettingsDescription(e.target.value)}
                        style={{ width: '100%' }}
                      />
                    </div>

                    <div className="flex justify-end">
                      <MdFilledButton type="submit" disabled={isSavingSettings}>
                        <span className="material-symbols-outlined" slot="icon">save</span>
                        <span>{isSavingSettings ? t.saving : t.saveChanges}</span>
                      </MdFilledButton>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE ACTIVITY MODAL */}
      {createModalType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)] max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--app-border)] pb-2">
              <h3 className="font-bold text-lg">
                {createModalType === 'TOPIC' ? t.topic : createModalType === 'MATERIAL' ? t.material : t.assignment}
              </h3>
              <MdIconButton onClick={() => setCreateModalType(null)}>
                <span className="material-symbols-outlined">close</span>
              </MdIconButton>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <MdOutlinedTextField
                ref={(el: any) => {
                  formTitleRef.current = el;
                  if (el && !el._vwrBound) {
                    el._vwrBound = true;
                    el.addEventListener('input', (evt: any) => setFormTitle(el.value || evt.target?.value || ''));
                  }
                }}
                label={t.titleLabel}
                required
                value={formTitle}
                onInput={(e: any) => setFormTitle(e.target.value)}
                style={{ width: '100%' }}
              />

              {createModalType !== 'TOPIC' && (
                <>
                  <MdOutlinedTextField
                    ref={(el: any) => {
                      formDescRef.current = el;
                      if (el && !el._vwrBound) {
                        el._vwrBound = true;
                        el.addEventListener('input', (evt: any) => setFormDescription(el.value || evt.target?.value || ''));
                      }
                    }}
                    type="textarea"
                    rows={3}
                    label={t.descLabel}
                    value={formDescription}
                    onInput={(e: any) => setFormDescription(e.target.value)}
                    style={{ width: '100%' }}
                  />

                  {createModalType !== 'MATERIAL' && (
                    <MdOutlinedTextField
                      type="number"
                      label={t.pointsLabel}
                      value={String(formMaxPoints)}
                      onInput={(e: any) => setFormMaxPoints(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  )}

                  {topics.length > 0 && (
                    <div>
                      <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">{t.topicLabel}</label>
                      <select
                        value={formTopicId}
                        onChange={(e) => setFormTopicId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold text-[var(--app-text)] outline-none"
                      >
                        <option value="">{t.noTopic}</option>
                        {topics.map((tp) => (
                          <option key={tp.id} value={tp.id}>{tp.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <MdOutlinedTextField
                    label={t.linkAttachmentLabel}
                    value={formLink}
                    onInput={(e: any) => setFormLink(e.target.value)}
                    placeholder="https://..."
                    style={{ width: '100%' }}
                  />
                </>
              )}

              <div className="flex justify-end space-x-2 pt-2 border-t border-[var(--app-border)]">
                <MdTextButton type="button" onClick={() => setCreateModalType(null)}>
                  <span>{t.cancel}</span>
                </MdTextButton>
                <MdFilledButton type="button" onClick={handleCreateSubmit} disabled={isSubmitting}>
                  <span>{isSubmitting ? t.creating : t.createNow}</span>
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COLOR PICKER MODAL */}
      {showColorPickerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-[var(--app-border)] space-y-4">
            <h3 className="font-bold text-lg">{t.customizeThemeColor}</h3>
            <div className="flex flex-wrap gap-2">
              {PRESET_COURSE_COLORS.map((preset) => (
                <div
                  key={preset.hex}
                  onClick={() => setCustomColorInput(preset.hex)}
                  className={`w-9 h-9 rounded-full cursor-pointer flex items-center justify-center transition-transform ${
                    customColorInput.toLowerCase() === preset.hex.toLowerCase() ? 'scale-110 ring-2 ring-white ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {customColorInput.toLowerCase() === preset.hex.toLowerCase() && (
                    <span className="material-symbols-outlined text-white text-base">check</span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-2 border-t border-[var(--app-border)]">
              <MdTextButton onClick={resetCourseColor}>
                <span>{t.resetColor}</span>
              </MdTextButton>
              <div className="flex space-x-2">
                <MdTextButton onClick={() => setShowColorPickerModal(false)}>
                  <span>{t.cancel}</span>
                </MdTextButton>
                <MdFilledButton
                  onClick={() => {
                    saveCourseColor(customColorInput);
                    setShowColorPickerModal(false);
                  }}
                  style={{ backgroundColor: customColorInput }}
                >
                  <span>{t.applyColor}</span>
                </MdFilledButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
