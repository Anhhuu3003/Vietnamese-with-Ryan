'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Users,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  LogOut,
  Send,
  Plus,
  ArrowRight,
  Database,
  Award,
  Sparkles,
  ClipboardList,
  FileSpreadsheet,
  HelpCircle,
  Bookmark,
  Repeat,
  FolderPlus,
  MoreVertical,
  Pencil,
  Trash2,
  X,
  ChevronDown,
} from 'lucide-react';
import {
  ClassroomCourse,
  ClassroomStudent,
  ClassroomCourseWork,
  ClassroomSubmission,
  ClassroomTopic,
  ClassroomMaterial,
} from '@/lib/google-classroom';

type ActivityType = 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL' | 'TOPIC' | 'REUSE';

export default function HomePage() {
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

  // Courses state
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<ClassroomCourse | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'students' | 'coursework' | 'gradesync'>('coursework');

  // Students state
  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Topics state
  const [topics, setTopics] = useState<ClassroomTopic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('ALL');
  const [needReauth, setNeedReauth] = useState(false);

  // Coursework state
  const [coursework, setCoursework] = useState<ClassroomCourseWork[]>([]);
  const [loadingCoursework, setLoadingCoursework] = useState(false);

  // Materials state
  const [materials, setMaterials] = useState<ClassroomMaterial[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  // Dropdown & Modal states for Creating Activities
  const [showCreateDropdown, setShowCreateDropdown] = useState(false);
  const [createModalType, setCreateModalType] = useState<ActivityType | null>(null);

  // Form states for Create/Edit
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formMaxPoints, setFormMaxPoints] = useState(100);
  const [formTopicId, setFormTopicId] = useState('');
  const [formQuestionType, setFormQuestionType] = useState<'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION'>('SHORT_ANSWER_QUESTION');
  const [formChoices, setFormChoices] = useState<string[]>(['Lựa chọn 1', 'Lựa chọn 2']);
  const [formLink, setFormLink] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit modal state
  const [editingItem, setEditingItem] = useState<{
    type: 'coursework' | 'material' | 'topic';
    id: string;
    item: any;
  } | null>(null);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Grade sync state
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

  // 1. Fetch current auth status on mount
  useEffect(() => {
    fetchAuth();
  }, []);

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

  // 2. Fetch courses
  async function loadCourses() {
    setLoadingCourses(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/classroom/courses');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Không thể tải danh sách lớp học');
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

  // 3. When a course is selected
  function selectCourse(course: ClassroomCourse) {
    setSelectedCourse(course);
    loadStudents(course.id);
    loadTopics(course.id);
    loadCoursework(course.id);
    loadMaterials(course.id);
    setSelectedWorkForGrading(null);
    setSubmissions([]);
    setLastSyncResult(null);
  }

  // 4. Fetch students for course
  async function loadStudents(courseId: string) {
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/students`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Không thể tải học sinh');
      setStudents(data.students || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingStudents(false);
    }
  }

  // 5. Fetch Topics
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

  // 6. Fetch coursework for course
  async function loadCoursework(courseId: string) {
    setLoadingCoursework(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Không thể tải bài tập');
      setCoursework(data.coursework || []);
      if (data.coursework?.length > 0 && !selectedWorkForGrading) {
        selectWorkForGrading(courseId, data.coursework[0]);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`Lỗi tải bài tập: ${err.message}`);
    } finally {
      setLoadingCoursework(false);
    }
  }

  // 7. Fetch materials for course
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

  // 8. Select coursework for grading
  async function selectWorkForGrading(courseId: string, work: ClassroomCourseWork) {
    setSelectedWorkForGrading(work);
    setLoadingSubmissions(true);
    setLastSyncResult(null);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework/${work.id}/submissions`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Không thể tải bài nộp');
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

  // 9. Reset and Open Create Modal
  function openCreateModal(type: ActivityType) {
    setShowCreateDropdown(false);
    setCreateModalType(type);
    setFormTitle('');
    setFormDescription('');
    setFormMaxPoints(100);
    setFormTopicId(topics.length > 0 ? topics[0].id : '');
    setFormQuestionType('SHORT_ANSWER_QUESTION');
    setFormChoices(['Lựa chọn 1', 'Lựa chọn 2']);
    setFormLink('');
  }

  // 10. Handle Create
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
        if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi tạo chủ đề');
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
        if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi tạo tài liệu');
        await loadMaterials(selectedCourse.id);
      } else {
        // CourseWork types: ASSIGNMENT, QUIZ, QUESTION
        const workType =
          createModalType === 'QUESTION'
            ? formQuestionType
            : 'ASSIGNMENT';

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
        if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi tạo hoạt động');
        await loadCoursework(selectedCourse.id);
      }

      setCreateModalType(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // 11. Open Edit Modal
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

  // 12. Handle Edit Submit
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
        if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi cập nhật chủ đề');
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
        if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi cập nhật tài liệu');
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
        if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi cập nhật bài tập');
        await loadCoursework(selectedCourse.id);
      }

      setEditingItem(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // 13. Handle Delete
  async function handleDelete(type: 'coursework' | 'material' | 'topic', id: string, name: string) {
    if (!selectedCourse) return;
    const confirmDelete = window.confirm(`Bạn có chắc chắn muốn xóa "${name}" trên Google Classroom không?`);
    if (!confirmDelete) return;

    setDeletingId(id);
    try {
      let endpoint = '';
      if (type === 'topic') endpoint = `/api/classroom/courses/${selectedCourse.id}/topics/${id}`;
      else if (type === 'material') endpoint = `/api/classroom/courses/${selectedCourse.id}/materials/${id}`;
      else endpoint = `/api/classroom/courses/${selectedCourse.id}/coursework/${id}`;

      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details || data.error || 'Lỗi khi xóa');

      if (type === 'topic') await loadTopics(selectedCourse.id);
      else if (type === 'material') await loadMaterials(selectedCourse.id);
      else await loadCoursework(selectedCourse.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  // 14. Grade Sync Runner
  async function handleSyncGrade(submission: ClassroomSubmission) {
    if (!selectedCourse || !selectedWorkForGrading) return;

    const rawGrade = gradeInputs[submission.id];
    if (rawGrade === undefined || rawGrade.trim() === '') {
      alert('Vui lòng nhập điểm số cần đồng bộ');
      return;
    }

    const gradeNumber = Number(rawGrade);
    if (isNaN(gradeNumber) || gradeNumber < 0) {
      alert('Điểm số phải là số lớn hơn hoặc bằng 0');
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
        throw new Error(data.details || data.error || 'Lỗi đồng bộ điểm');
      }

      setLastSyncResult({
        submissionId: submission.id,
        success: true,
        message: `Đồng bộ thành công! Điểm ${gradeNumber}/${selectedWorkForGrading.maxPoints || 100} đã cập nhật lên Google Classroom.${
          isReturn ? ' (Đã trả bài cho học sinh)' : ' (Đang ở chế độ bản nháp/assigned)'
        }`,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
      });

      // Refresh submissions
      selectWorkForGrading(selectedCourse.id, selectedWorkForGrading);
    } catch (err: any) {
      setLastSyncResult({
        submissionId: submission.id,
        success: false,
        message: err.message || 'Lỗi khi đồng bộ điểm lên Google Classroom',
        timestamp: new Date().toLocaleTimeString('vi-VN'),
      });
    } finally {
      setSyncingMap((prev) => ({ ...prev, [submission.id]: false }));
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  }

  // Filter topics
  const topicMap = new Map(topics.map((t) => [t.id, t]));
  const knownTopicIds = new Set(topics.map((t) => t.id));

  const displayedTopics = selectedTopicFilter === 'ALL'
    ? topics
    : topics.filter((t) => t.id === selectedTopicFilter);

  // Group coursework & materials without a topic OR whose topic is not loaded
  const unassignedWorks = coursework.filter((w) => !w.topicId || !knownTopicIds.has(w.topicId));
  const unassignedMaterials = materials.filter((m) => !m.topicId || !knownTopicIds.has(m.topicId));
  const hasUnassignedItems = (selectedTopicFilter === 'ALL' || selectedTopicFilter === 'NO_TOPIC') && (unassignedWorks.length > 0 || unassignedMaterials.length > 0);
  const totalActivitiesCount = coursework.length + materials.length;

  function renderActivityRow(item: any, type: 'coursework' | 'material') {
    const isMaterial = type === 'material';
    const isQuestion = item.workType === 'SHORT_ANSWER_QUESTION' || item.workType === 'MULTIPLE_CHOICE_QUESTION';
    const isQuiz = item.workType === 'ASSIGNMENT' && item.materials?.some((m: any) => m.form || m.link?.url?.includes('forms'));

    return (
      <div
        key={item.id}
        className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors shadow-xs"
      >
        <div className="flex items-start space-x-3">
          <div className="mt-0.5 p-2 rounded-lg bg-slate-50 border border-slate-100 flex-shrink-0">
            {isMaterial ? (
              <Bookmark className="w-4 h-4 text-violet-600" />
            ) : isQuestion ? (
              <HelpCircle className="w-4 h-4 text-amber-600" />
            ) : isQuiz ? (
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            ) : (
              <ClipboardList className="w-4 h-4 text-blue-600" />
            )}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  isMaterial
                    ? 'bg-violet-50 text-violet-700'
                    : isQuestion
                    ? 'bg-amber-50 text-amber-700'
                    : isQuiz
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-blue-50 text-blue-700'
                }`}
              >
                {isMaterial
                  ? 'Tài liệu'
                  : isQuestion
                  ? 'Câu hỏi'
                  : isQuiz
                  ? 'Trắc nghiệm'
                  : 'Bài tập'}
              </span>
              {!isMaterial && (
                <span className="text-[10px] font-medium text-slate-500">
                  {item.maxPoints ?? 100} điểm
                </span>
              )}
              {item.topicId && (
                <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  {topicMap.get(item.topicId)?.name || 'Chủ đề'}
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{item.description}</p>
            )}
          </div>
        </div>

        {/* Actions: Grade Sync / Edit / Delete / Link */}
        <div className="flex items-center space-x-1.5 self-end sm:self-center">
          {!isMaterial && (
            <button
              onClick={() => {
                selectWorkForGrading(selectedCourse!.id, item);
                setActiveTab('gradesync');
              }}
              className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Đồng bộ điểm</span>
            </button>
          )}

          {item.alternateLink && (
            <a
              href={item.alternateLink}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg border border-slate-200 text-xs"
              title="Mở trên Google Classroom"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            onClick={() => openEditModal(type, item)}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg border border-slate-200 text-xs hover:bg-slate-50"
            title="Sửa hoạt động"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => handleDelete(type, item.id, item.title)}
            disabled={deletingId === item.id}
            className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg border border-slate-200 text-xs hover:bg-rose-50"
            title="Xóa hoạt động"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-rose-200">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">
                Vietnamese with Ryan
              </span>
              <span className="block text-xs text-slate-500">
                Google Classroom Activities & Grade Sync
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Supabase Status indicator */}
            <div
              className={`hidden md:flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                authStatus.supabaseConfigured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>
                Supabase: {authStatus.supabaseConfigured ? 'Đã kết nối' : 'Trực tiếp Google API'}
              </span>
            </div>

            {/* Auth Profile / Login */}
            {loadingAuth ? (
              <div className="h-8 w-24 bg-slate-100 animate-pulse rounded-lg" />
            ) : authStatus.authenticated && authStatus.user ? (
              <div className="flex items-center space-x-3 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full">
                {authStatus.user.picture ? (
                  <img
                    src={authStatus.user.picture}
                    alt={authStatus.user.name}
                    className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-300"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-xs font-bold">
                    {authStatus.user.name.charAt(0)}
                  </div>
                )}
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-semibold text-slate-800 leading-tight">
                    {authStatus.user.name}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-none">
                    {authStatus.user.email}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-full transition-colors"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <a
                href="/api/auth/google"
                className="inline-flex items-center space-x-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium px-4 py-2 rounded-lg shadow-sm transition-all"
              >
                <span>Đăng nhập Google</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-3 text-rose-800">
            <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1 text-sm">
              <strong className="font-semibold">Thông báo: </strong>
              <span>{errorMessage}</span>
            </div>
          </div>
        )}

        {/* State 1: When user is NOT authenticated */}
        {!authStatus.authenticated && !loadingAuth && (
          <div className="max-w-3xl mx-auto mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-8 sm:p-10 text-center">
              <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-sm">
                <GraduationCap className="w-8 h-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">
                Đăng nhập để đồng bộ Google Classroom
              </h1>
              <p className="text-slate-600 text-base max-w-xl mx-auto mb-8">
                Hệ thống quản lý toàn bộ các loại hoạt động (Bài tập, Trắc nghiệm, Câu hỏi, Tài liệu, Chủ đề)
                và đồng bộ điểm số tức thì với Google Classroom.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
                <a
                  href="/api/auth/google"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-3 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 font-semibold px-6 py-3.5 rounded-xl shadow-sm hover:shadow transition-all group"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Tiếp tục với tài khoản Google Giáo viên</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* State 2: Authenticated View */}
        {authStatus.authenticated && (
          <div className="space-y-8">
            {/* Courses row */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
                    <GraduationCap className="w-5 h-5 text-rose-600" />
                    <span>Lớp học của bạn</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chọn một lớp để quản lý bài tập, chủ đề và điểm số
                  </p>
                </div>
                <button
                  onClick={loadCourses}
                  disabled={loadingCourses}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingCourses ? 'animate-spin' : ''}`} />
                  <span>Đồng bộ lại lớp học</span>
                </button>
              </div>

              {loadingCourses ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-xl bg-white border border-slate-200 animate-pulse p-4" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {courses.map((course) => {
                    const isSelected = selectedCourse?.id === course.id;
                    return (
                      <div
                        key={course.id}
                        onClick={() => selectCourse(course)}
                        className={`cursor-pointer rounded-xl border p-4 transition-all ${
                          isSelected
                            ? 'bg-rose-50/60 border-rose-400 ring-2 ring-rose-200 shadow-sm'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <h3 className="font-semibold text-slate-900 text-sm line-clamp-1">
                            {course.name}
                          </h3>
                          {course.alternateLink && (
                            <a
                              href={course.alternateLink}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-slate-400 hover:text-slate-600 p-0.5"
                              title="Mở trên Classroom"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {course.section || course.descriptionHeading || 'Không có mô tả'}
                        </div>
                        <div className="flex items-center justify-between mt-3 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                          <span>Mã: {course.enrollmentCode || '—'}</span>
                          <span className={isSelected ? 'text-rose-600 font-semibold' : 'text-slate-400'}>
                            {isSelected ? '✓ Đang chọn' : 'Bấm để chọn'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Course Work Area */}
            {selectedCourse && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Course Banner */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-rose-400">
                      Lớp học đang quản lý
                    </span>
                    <h2 className="text-2xl font-bold mt-1">{selectedCourse.name}</h2>
                    <p className="text-sm text-slate-300 mt-0.5">
                      {selectedCourse.section || selectedCourse.descriptionHeading || 'Quản lý hoạt động theo nhóm chủ đề Google Classroom'}
                    </p>
                  </div>
                  {selectedCourse.alternateLink && (
                    <a
                      href={selectedCourse.alternateLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white text-xs font-medium px-4 py-2.5 rounded-lg border border-white/20 backdrop-blur-sm transition-all"
                    >
                      <span>Mở Google Classroom</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {/* Sub-tabs navigation */}
                <div className="border-b border-slate-200 px-6 flex space-x-8">
                  <button
                    onClick={() => setActiveTab('coursework')}
                    className={`py-4 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                      activeTab === 'coursework'
                        ? 'border-rose-600 text-rose-600'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Bài tập & Hoạt động ({coursework.length + materials.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('gradesync')}
                    className={`py-4 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                      activeTab === 'gradesync'
                        ? 'border-rose-600 text-rose-600'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Chạy thử Đồng bộ Điểm</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('students')}
                    className={`py-4 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                      activeTab === 'students'
                        ? 'border-rose-600 text-rose-600'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Học sinh ({students.length})</span>
                  </button>
                </div>

                <div className="p-6">
                  {/* TAB 1: ACTIVITIES GROUPED BY TOPICS (GIỐNG GOOGLE CLASSROOM) */}
                  {activeTab === 'coursework' && (
                    <div className="space-y-6">
                      {/* Top Action Bar: + Tạo (Dropdown) & Filter topics */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        {/* Topic filter chips */}
                        <div className="flex items-center space-x-2 overflow-x-auto pb-1 max-w-2xl">
                          <button
                            onClick={() => setSelectedTopicFilter('ALL')}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                              selectedTopicFilter === 'ALL'
                                ? 'bg-slate-900 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            Tất cả chủ đề
                          </button>
                          {topics.map((t) => (
                            <button
                              key={t.id}
                              onClick={() => setSelectedTopicFilter(t.id)}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                                selectedTopicFilter === t.id
                                  ? 'bg-rose-600 text-white shadow-sm'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {t.name}
                            </button>
                          ))}
                        </div>

                        {/* + Tạo Button with Dropdown (Giống ảnh Google Classroom) */}
                        <div className="relative flex items-center space-x-2">
                          <button
                            onClick={() => {
                              loadTopics(selectedCourse.id);
                              loadCoursework(selectedCourse.id);
                              loadMaterials(selectedCourse.id);
                            }}
                            disabled={loadingCoursework || loadingMaterials}
                            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                            title="Làm mới danh sách hoạt động"
                          >
                            <RefreshCw className={`w-4 h-4 ${loadingCoursework || loadingMaterials ? 'animate-spin' : ''}`} />
                          </button>

                          <div className="relative">
                            <button
                              onClick={() => setShowCreateDropdown(!showCreateDropdown)}
                              className="inline-flex items-center space-x-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-full font-semibold text-xs shadow-md transition-all"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Tạo hoạt động</span>
                              <ChevronDown className="w-3.5 h-3.5 ml-1 opacity-80" />
                            </button>

                            {/* Dropdown Menu matching Classroom options */}
                            {showCreateDropdown && (
                              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                                <button
                                  onClick={() => openCreateModal('ASSIGNMENT')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 flex items-center space-x-3 transition-colors"
                                >
                                  <ClipboardList className="w-4 h-4 text-slate-600" />
                                  <span>Assignment (Bài tập)</span>
                                </button>

                                <button
                                  onClick={() => openCreateModal('QUIZ')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 flex items-center space-x-3 transition-colors"
                                >
                                  <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                                  <span>Quiz assignment (Bài tập trắc nghiệm)</span>
                                </button>

                                <button
                                  onClick={() => openCreateModal('QUESTION')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 flex items-center space-x-3 transition-colors"
                                >
                                  <HelpCircle className="w-4 h-4 text-slate-600" />
                                  <span>Question (Câu hỏi)</span>
                                </button>

                                <button
                                  onClick={() => openCreateModal('MATERIAL')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 flex items-center space-x-3 transition-colors"
                                >
                                  <Bookmark className="w-4 h-4 text-slate-600" />
                                  <span>Material (Tài liệu)</span>
                                </button>

                                <button
                                  onClick={() => openCreateModal('REUSE')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 flex items-center space-x-3 transition-colors"
                                >
                                  <Repeat className="w-4 h-4 text-slate-600" />
                                  <span>Reuse post (Sử dụng lại bài đăng)</span>
                                </button>

                                <div className="border-t border-slate-100 my-1" />

                                <button
                                  onClick={() => openCreateModal('TOPIC')}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center space-x-3 transition-colors"
                                >
                                  <FolderPlus className="w-4 h-4 text-rose-600" />
                                  <span>Topic (Tạo chủ đề mới)</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Re-auth banner if needed */}
                      {needReauth && (
                        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 text-xs sm:text-sm">
                          <div className="flex items-start space-x-2.5">
                            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <strong className="font-semibold">Cần cập nhật quyền tài khoản Google:</strong>{' '}
                              Ứng dụng vừa thêm tính năng đọc Chủ đề (Topics) & Tài liệu. Vui lòng bấm nút bên cạnh để cấp thêm quyền hiển thị.
                            </div>
                          </div>
                          <a
                            href="/api/auth/google"
                            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs whitespace-nowrap shadow-xs self-start sm:self-center transition-colors"
                          >
                            <span>Cấp thêm quyền ngay</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}

                      {/* Content grouped by Topic */}
                      {loadingCoursework || loadingMaterials || loadingTopics ? (
                        <div className="py-12 text-center text-slate-400 text-sm">
                          Đang tải các hoạt động và chủ đề từ Google Classroom...
                        </div>
                      ) : (
                        <div className="space-y-8">
                          {/* 1. Unassigned items (No Topic or topic not yet loaded) */}
                          {hasUnassignedItems && (
                            <div className="space-y-3">
                              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-slate-200">
                                {topics.length > 0 ? `Chưa phân chủ đề (${unassignedWorks.length + unassignedMaterials.length})` : `Danh sách bài tập & hoạt động (${unassignedWorks.length + unassignedMaterials.length})`}
                              </div>
                              <div className="space-y-2">
                                {unassignedWorks.map((work) => renderActivityRow(work, 'coursework'))}
                                {unassignedMaterials.map((mat) => renderActivityRow(mat, 'material'))}
                              </div>
                            </div>
                          )}

                          {/* 2. Topics List */}
                          {displayedTopics.map((topic) => {
                            const topicWorks = coursework.filter((w) => w.topicId === topic.id);
                            const topicMaterials = materials.filter((m) => m.topicId === topic.id);
                            const totalItems = topicWorks.length + topicMaterials.length;

                            return (
                              <div key={topic.id} className="space-y-3">
                                {/* Topic Header */}
                                <div className="flex items-center justify-between pb-2 border-b-2 border-rose-500">
                                  <div className="flex items-center space-x-2">
                                    <h3 className="text-lg font-bold text-slate-900">{topic.name}</h3>
                                    <span className="text-xs text-slate-400 font-medium">({totalItems} hoạt động)</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <button
                                      onClick={() => openEditModal('topic', topic)}
                                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                                      title="Đổi tên chủ đề"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDelete('topic', topic.id, topic.name)}
                                      disabled={deletingId === topic.id}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                                      title="Xóa chủ đề"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Items in this topic */}
                                {totalItems === 0 ? (
                                  <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                    Chủ đề này chưa có hoạt động nào. Hãy bấm nút &quot;Tạo hoạt động&quot; để thêm bài tập vào đây.
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    {topicWorks.map((work) => renderActivityRow(work, 'coursework'))}
                                    {topicMaterials.map((mat) => renderActivityRow(mat, 'material'))}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {totalActivitiesCount === 0 && (
                            <div className="py-16 text-center text-slate-500 text-sm bg-slate-50 rounded-xl border border-slate-100">
                              <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                              <p className="font-semibold text-slate-700">Lớp học chưa có hoạt động nào</p>
                              <p className="text-xs text-slate-500 mt-1 mb-4">
                                Bạn có thể tạo Bài tập, Trắc nghiệm, Câu hỏi hoặc Tài liệu được gom nhóm theo Chủ đề.
                              </p>
                              <button
                                onClick={() => openCreateModal('ASSIGNMENT')}
                                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
                              >
                                <Plus className="w-4 h-4" />
                                <span>Tạo bài tập đầu tiên</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: GRADE SYNC TEST RUNNER */}
                  {activeTab === 'gradesync' && (
                    <div className="space-y-6">
                      <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl text-sky-900 text-xs sm:text-sm flex items-start space-x-3">
                        <AlertCircle className="w-5 h-5 text-sky-600 mt-0.5 flex-shrink-0" />
                        <div className="leading-relaxed">
                          <strong className="font-semibold">Lưu ý quan trọng từ Google Classroom:</strong>{' '}
                          Theo chính sách bảo mật của Google Classroom API, ứng dụng chỉ có thể cập nhật điểm cho các hoạt động/bài tập được <strong>tạo từ chính ứng dụng này</strong> (qua tab <strong>Bài tập & Hoạt động &gt; nút &quot;Tạo hoạt động&quot;</strong>). Nếu chọn bài tập cũ tạo thủ công trên web Google Classroom, Google sẽ chặn quyền ghi điểm.
                        </div>
                      </div>

                      {/* Select which activity to grade */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                          1. Chọn hoạt động cần đồng bộ điểm:
                        </label>
                        {coursework.length === 0 ? (
                          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                            Lớp chưa có hoạt động nào có điểm. Hãy chuyển qua tab <strong>Bài tập & Hoạt động</strong> để tạo bài tập trước.
                          </div>
                        ) : (
                          <select
                            value={selectedWorkForGrading?.id || ''}
                            onChange={(e) => {
                              const found = coursework.find((w) => w.id === e.target.value);
                              if (found) selectWorkForGrading(selectedCourse.id, found);
                            }}
                            className="w-full sm:w-auto min-w-[320px] bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          >
                            {coursework.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.title} ({w.workType === 'MULTIPLE_CHOICE_QUESTION' ? 'Trắc nghiệm' : w.workType === 'SHORT_ANSWER_QUESTION' ? 'Câu hỏi' : 'Bài tập'} - Thang điểm: {w.maxPoints ?? 100})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Result notification alert */}
                      {lastSyncResult && (
                        <div
                          className={`p-4 rounded-xl border flex items-start space-x-3 text-sm ${
                            lastSyncResult.success
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          {lastSyncResult.success ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 flex-shrink-0" />
                          )}
                          <div className="flex-1">
                            <div className="font-semibold">
                              {lastSyncResult.success ? 'Đồng bộ Google Classroom thành công' : 'Đồng bộ thất bại'}
                              <span className="text-xs font-normal opacity-75 ml-2">
                                ({lastSyncResult.timestamp})
                              </span>
                            </div>
                            <div className="text-xs mt-0.5">{lastSyncResult.message}</div>
                          </div>
                        </div>
                      )}

                      {/* Student submissions table */}
                      {selectedWorkForGrading && (
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">
                                Danh sách học sinh & Sổ điểm của: {selectedWorkForGrading.title}
                              </h4>
                              <p className="text-xs text-slate-500">
                                Thang điểm tối đa: {selectedWorkForGrading.maxPoints ?? 100}
                              </p>
                            </div>
                            <button
                              onClick={() => selectWorkForGrading(selectedCourse.id, selectedWorkForGrading)}
                              disabled={loadingSubmissions}
                              className="inline-flex items-center space-x-1 px-3 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${loadingSubmissions ? 'animate-spin' : ''}`} />
                              <span>Làm mới điểm</span>
                            </button>
                          </div>

                          {loadingSubmissions ? (
                            <div className="py-8 text-center text-sm text-slate-400">
                              Đang tải dữ liệu điểm số học sinh...
                            </div>
                          ) : submissions.length === 0 ? (
                            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-500 text-xs">
                              Chưa có học sinh nào trong bài tập này.
                            </div>
                          ) : (
                            <div className="overflow-x-auto border border-slate-200 rounded-xl">
                              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                                  <tr>
                                    <th className="px-4 py-3">Học sinh</th>
                                    <th className="px-4 py-3">Trạng thái bài nộp</th>
                                    <th className="px-4 py-3">Điểm hiện tại trên Google</th>
                                    <th className="px-4 py-3 w-40">Nhập điểm đồng bộ</th>
                                    <th className="px-4 py-3 text-right">Thao tác</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 bg-white">
                                  {submissions.map((sub) => {
                                    const isSyncing = syncingMap[sub.id] || false;
                                    return (
                                      <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-4 py-3">
                                          <div className="flex items-center space-x-3">
                                            {sub.studentPhoto ? (
                                              <img
                                                src={sub.studentPhoto}
                                                alt={sub.studentName}
                                                className="w-8 h-8 rounded-full object-cover"
                                              />
                                            ) : (
                                              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                                                {(sub.studentName || 'H').charAt(0)}
                                              </div>
                                            )}
                                            <div>
                                              <div className="font-medium text-slate-900 text-xs sm:text-sm">
                                                {sub.studentName || 'Học sinh'}
                                              </div>
                                              <div className="text-[11px] text-slate-500">
                                                {sub.studentEmail || `ID: ${sub.userId}`}
                                              </div>
                                            </div>
                                          </div>
                                        </td>
                                        <td className="px-4 py-3">
                                          <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                              sub.state === 'RETURNED'
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : sub.state === 'TURNED_IN'
                                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                : 'bg-slate-100 text-slate-600'
                                            }`}
                                          >
                                            {sub.state === 'RETURNED'
                                              ? 'Đã trả bài'
                                              : sub.state === 'TURNED_IN'
                                              ? 'Đã nộp bài'
                                              : sub.state || 'Chưa nộp'}
                                          </span>
                                        </td>
                                        <td className="px-4 py-3">
                                          <div className="text-xs">
                                            {sub.assignedGrade !== null && sub.assignedGrade !== undefined ? (
                                              <span className="font-bold text-emerald-600">
                                                {sub.assignedGrade} / {selectedWorkForGrading.maxPoints ?? 100}
                                              </span>
                                            ) : sub.draftGrade !== null && sub.draftGrade !== undefined ? (
                                              <span className="font-medium text-amber-600">
                                                {sub.draftGrade} / {selectedWorkForGrading.maxPoints ?? 100}{' '}
                                                <span className="text-[10px] text-slate-400 font-normal">
                                                  (bản nháp)
                                                </span>
                                              </span>
                                            ) : (
                                              <span className="text-slate-400 italic">Chưa có điểm</span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="px-4 py-3">
                                          <div className="flex items-center space-x-2">
                                            <input
                                              type="number"
                                              min="0"
                                              max={selectedWorkForGrading.maxPoints ?? 100}
                                              step="0.5"
                                              value={gradeInputs[sub.id] || ''}
                                              onChange={(e) =>
                                                setGradeInputs((prev) => ({
                                                  ...prev,
                                                  [sub.id]: e.target.value,
                                                }))
                                              }
                                              placeholder={`0 - ${selectedWorkForGrading.maxPoints ?? 100}`}
                                              className="w-24 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                                            />
                                          </div>
                                          <label className="flex items-center space-x-1.5 mt-1 cursor-pointer">
                                            <input
                                              type="checkbox"
                                              checked={returnToStudent[sub.id] || false}
                                              onChange={(e) =>
                                                setReturnToStudent((prev) => ({
                                                  ...prev,
                                                  [sub.id]: e.target.checked,
                                                }))
                                              }
                                              className="rounded text-rose-600 focus:ring-rose-500 w-3 h-3"
                                            />
                                            <span className="text-[10px] text-slate-500">
                                              Trả bài (Return)
                                            </span>
                                          </label>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                          <button
                                            onClick={() => handleSyncGrade(sub)}
                                            disabled={isSyncing}
                                            className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-sm transition-all disabled:opacity-50"
                                          >
                                            {isSyncing ? (
                                              <>
                                                <RefreshCw className="w-3 h-3 animate-spin" />
                                                <span>Đang đồng bộ...</span>
                                              </>
                                            ) : (
                                              <>
                                                <Send className="w-3 h-3" />
                                                <span>Đồng bộ điểm</span>
                                              </>
                                            )}
                                          </button>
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

                  {/* TAB 3: STUDENTS */}
                  {activeTab === 'students' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-slate-600">
                          Danh sách học sinh được đồng bộ từ lớp Google Classroom:
                        </div>
                        <button
                          onClick={() => loadStudents(selectedCourse.id)}
                          disabled={loadingStudents}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${loadingStudents ? 'animate-spin' : ''}`} />
                          <span>Làm mới danh sách</span>
                        </button>
                      </div>

                      {loadingStudents ? (
                        <div className="py-8 text-center text-sm text-slate-400">Đang tải học sinh...</div>
                      ) : students.length === 0 ? (
                        <div className="py-12 text-center text-slate-500 text-sm bg-slate-50 rounded-xl border border-slate-100">
                          Chưa có học sinh nào tham gia lớp này trên Google Classroom.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {students.map((student) => (
                            <div
                              key={student.id}
                              className="flex items-center space-x-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition-colors"
                            >
                              {student.photoUrl ? (
                                <img
                                  src={student.photoUrl}
                                  alt={student.fullName}
                                  className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm">
                                  {student.fullName.charAt(0)}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-slate-800 truncate">
                                  {student.fullName}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {student.email || `ID: ${student.id}`}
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
      <footer className="border-t border-slate-200 bg-white py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center space-x-2">
            <span>© 2026 Vietnamese with Ryan. Hỗ trợ giảng dạy và đồng bộ Google Classroom.</span>
          </div>
          <div className="flex items-center space-x-6 font-medium">
            <a href="/terms" className="hover:text-rose-600 transition-colors">
              Điều khoản Dịch vụ
            </a>
            <a href="/privacy" className="hover:text-rose-600 transition-colors">
              Chính sách Bảo mật
            </a>
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noreferrer"
              className="hover:text-rose-600 transition-colors hidden md:inline"
            >
              Google API User Data Policy
            </a>
          </div>
        </div>
      </footer>

      {/* MODAL 1: CREATE ACTIVITY (All types) */}
      {createModalType && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                {createModalType === 'ASSIGNMENT' && (
                  <>
                    <ClipboardList className="w-5 h-5 text-blue-600" />
                    <span>Tạo bài tập (Assignment)</span>
                  </>
                )}
                {createModalType === 'QUIZ' && (
                  <>
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    <span>Tạo bài tập trắc nghiệm (Quiz)</span>
                  </>
                )}
                {createModalType === 'QUESTION' && (
                  <>
                    <HelpCircle className="w-5 h-5 text-amber-600" />
                    <span>Tạo câu hỏi (Question)</span>
                  </>
                )}
                {createModalType === 'MATERIAL' && (
                  <>
                    <Bookmark className="w-5 h-5 text-violet-600" />
                    <span>Tạo tài liệu (Material)</span>
                  </>
                )}
                {createModalType === 'TOPIC' && (
                  <>
                    <FolderPlus className="w-5 h-5 text-rose-600" />
                    <span>Tạo chủ đề mới (Topic)</span>
                  </>
                )}
                {createModalType === 'REUSE' && (
                  <>
                    <Repeat className="w-5 h-5 text-indigo-600" />
                    <span>Sử dụng lại bài đăng (Reuse post)</span>
                  </>
                )}
              </h3>
              <button
                onClick={() => setCreateModalType(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Đăng trực tiếp vào lớp <strong>{selectedCourse?.name}</strong> trên Google Classroom.
            </p>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Reuse selection */}
              {createModalType === 'REUSE' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chọn bài đăng hiện có để sao chép:
                  </label>
                  <select
                    onChange={(e) => {
                      const found = coursework.find((w) => w.id === e.target.value);
                      if (found) {
                        setFormTitle(`${found.title} (Bản sao)`);
                        setFormDescription(found.description || '');
                        setFormMaxPoints(found.maxPoints ?? 100);
                        setFormTopicId(found.topicId || '');
                      }
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">-- Chọn bài đăng để nhân bản --</option>
                    {coursework.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title} ({w.workType})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Title / Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {createModalType === 'TOPIC' ? 'Tên chủ đề *' : 'Tiêu đề *'}
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={
                    createModalType === 'TOPIC'
                      ? 'Ví dụ: Bài 1 - Phát âm Tiếng Việt'
                      : 'Ví dụ: Bài tập luyện đọc và nghe tuần 1'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {/* Description (if not topic) */}
              {createModalType !== 'TOPIC' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hướng dẫn / Mô tả
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Hướng dẫn học sinh các bước thực hiện..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              {/* Points & Topic selection for CourseWork */}
              {createModalType !== 'TOPIC' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {createModalType !== 'MATERIAL' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Thang điểm
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={formMaxPoints}
                        onChange={(e) => setFormMaxPoints(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chủ đề (Topic)
                    </label>
                    <select
                      value={formTopicId}
                      onChange={(e) => setFormTopicId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <option value="">Không có chủ đề</option>
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Specific for QUESTION */}
              {createModalType === 'QUESTION' && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Hình thức câu hỏi
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="flex items-center space-x-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="qType"
                          checked={formQuestionType === 'SHORT_ANSWER_QUESTION'}
                          onChange={() => setFormQuestionType('SHORT_ANSWER_QUESTION')}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                        <span>Trả lời ngắn</span>
                      </label>
                      <label className="flex items-center space-x-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="qType"
                          checked={formQuestionType === 'MULTIPLE_CHOICE_QUESTION'}
                          onChange={() => setFormQuestionType('MULTIPLE_CHOICE_QUESTION')}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                        <span>Trắc nghiệm (Nhiều lựa chọn)</span>
                      </label>
                    </div>
                  </div>

                  {formQuestionType === 'MULTIPLE_CHOICE_QUESTION' && (
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Các lựa chọn trả lời:
                      </label>
                      {formChoices.map((choice, idx) => (
                        <div key={idx} className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={choice}
                            onChange={(e) => {
                              const newArr = [...formChoices];
                              newArr[idx] = e.target.value;
                              setFormChoices(newArr);
                            }}
                            className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                          {formChoices.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setFormChoices(formChoices.filter((_, i) => i !== idx))}
                              className="text-slate-400 hover:text-rose-600 p-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormChoices([...formChoices, `Lựa chọn ${formChoices.length + 1}`])}
                        className="text-xs text-rose-600 font-semibold hover:underline"
                      >
                        + Thêm lựa chọn
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Link field for Quiz / Material */}
              {(createModalType === 'QUIZ' || createModalType === 'MATERIAL') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {createModalType === 'QUIZ'
                      ? 'Đường dẫn Google Forms / Quiz link (Tùy chọn)'
                      : 'Đường dẫn liên kết tài liệu / Link URL (Tùy chọn)'}
                  </label>
                  <input
                    type="url"
                    value={formLink}
                    onChange={(e) => setFormLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalType(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-50 transition-colors shadow-sm"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang tạo...</span>
                    </>
                  ) : (
                    <span>Tạo ngay</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT ACTIVITY OR TOPIC */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                <Pencil className="w-5 h-5 text-rose-600" />
                <span>
                  Sửa {editingItem.type === 'topic' ? 'Chủ đề' : editingItem.type === 'material' ? 'Tài liệu' : 'Bài tập'}
                </span>
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingItem.type === 'topic' ? 'Tên chủ đề *' : 'Tiêu đề *'}
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {editingItem.type !== 'topic' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hướng dẫn / Mô tả
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              {editingItem.type !== 'topic' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {editingItem.type !== 'material' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Thang điểm
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={formMaxPoints}
                        onChange={(e) => setFormMaxPoints(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chuyển vào chủ đề
                    </label>
                    <select
                      value={formTopicId}
                      onChange={(e) => setFormTopicId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <option value="">Không có chủ đề</option>
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-50 transition-colors shadow-sm"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <span>Lưu thay đổi</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
