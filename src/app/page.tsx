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
  PlusCircle,
  ArrowRight,
  Database,
  ShieldCheck,
  Award,
  Sparkles,
} from 'lucide-react';
import { ClassroomCourse, ClassroomStudent, ClassroomCourseWork, ClassroomSubmission } from '@/lib/google-classroom';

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
  const [activeTab, setActiveTab] = useState<'students' | 'coursework' | 'gradesync'>('students');

  // Students state
  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Coursework state
  const [coursework, setCoursework] = useState<ClassroomCourseWork[]>([]);
  const [loadingCoursework, setLoadingCoursework] = useState(false);

  // Create Coursework state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newMaxPoints, setNewMaxPoints] = useState(100);
  const [creatingWork, setCreatingWork] = useState(false);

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
    loadCoursework(course.id);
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

  // 5. Fetch coursework for course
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
    } finally {
      setLoadingCoursework(false);
    }
  }

  // 6. Select coursework for grading
  async function selectWorkForGrading(courseId: string, work: ClassroomCourseWork) {
    setSelectedWorkForGrading(work);
    setLoadingSubmissions(true);
    setLastSyncResult(null);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/coursework/${work.id}/submissions`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Không thể tải bài nộp');
      setSubmissions(data.submissions || []);

      // Initialize inputs with current assigned or draft grades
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

  // 7. Create Coursework
  async function handleCreateCoursework(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !newTitle.trim()) return;

    setCreatingWork(true);
    try {
      const res = await fetch(`/api/classroom/courses/${selectedCourse.id}/coursework`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          description: newDescription,
          maxPoints: newMaxPoints,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || 'Lỗi khi tạo hoạt động');

      setShowCreateModal(false);
      setNewTitle('');
      setNewDescription('');
      setNewMaxPoints(100);
      loadCoursework(selectedCourse.id);
      setActiveTab('coursework');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCreatingWork(false);
    }
  }

  // 8. Grade Sync Runner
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
                Google Classroom Activity & Grade Sync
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
              title={
                authStatus.supabaseConfigured
                  ? 'Supabase đã kết nối, dữ liệu tự động đồng bộ vào database'
                  : 'Supabase chưa bật, dữ liệu đang đồng bộ trực tiếp với Google Classroom API'
              }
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
              <strong className="font-semibold">Thông báo lỗi: </strong>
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
                Hệ thống yêu cầu quyền truy cập Google Classroom của giáo viên để đồng bộ danh sách lớp học,
                danh sách học sinh, bài tập và tự động cập nhật điểm số.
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

              {/* Steps overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left border-t border-slate-100 pt-8">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center space-x-2 text-rose-600 font-semibold text-sm mb-1">
                    <span className="w-5 h-5 rounded-full bg-rose-100 text-xs flex items-center justify-center">1</span>
                    <span>Đồng bộ lớp học</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Tải danh sách các lớp học mà bạn đang là giáo viên quản lý.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center space-x-2 text-amber-600 font-semibold text-sm mb-1">
                    <span className="w-5 h-5 rounded-full bg-amber-100 text-xs flex items-center justify-center">2</span>
                    <span>Học sinh & Bài tập</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Lấy danh sách học viên trong lớp và tạo thêm hoạt động học tập mới.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center space-x-2 text-emerald-600 font-semibold text-sm mb-1">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-xs flex items-center justify-center">3</span>
                    <span>Đồng bộ điểm số</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Cập nhật điểm trực tiếp lên sổ điểm Google Classroom của từng học viên.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* State 2: Authenticated View */}
        {authStatus.authenticated && (
          <div className="space-y-8">
            {/* Section: Courses bar */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
                    <GraduationCap className="w-5 h-5 text-rose-600" />
                    <span>Lớp học của bạn (Vai trò Giáo viên)</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chọn một lớp để xem danh sách học sinh, quản lý hoạt động và đồng bộ điểm số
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
                    <div key={i} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse p-4" />
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                  Chưa tìm thấy lớp học nào mà bạn làm giáo viên trên Google Classroom.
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
                          <h3 className="font-semibold text-slate-900 text-base line-clamp-1">
                            {course.name}
                          </h3>
                          {course.alternateLink && (
                            <a
                              href={course.alternateLink}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-slate-400 hover:text-slate-600 p-1"
                              title="Mở trên Google Classroom"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-1 line-clamp-1">
                          {course.section || course.descriptionHeading || 'Không có mô tả'}
                        </div>
                        <div className="flex items-center justify-between mt-4 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                          <span>Mã lớp: {course.enrollmentCode || '—'}</span>
                          <span
                            className={`font-medium ${
                              isSelected ? 'text-rose-600' : 'text-slate-600'
                            }`}
                          >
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
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-rose-400">
                      Lớp học đang chọn
                    </span>
                    <h2 className="text-2xl font-bold mt-1">{selectedCourse.name}</h2>
                    <p className="text-sm text-slate-300 mt-1">
                      {selectedCourse.section || selectedCourse.descriptionHeading || 'Đang sẵn sàng cho các hoạt động và đồng bộ điểm'}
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

                  <button
                    onClick={() => setActiveTab('coursework')}
                    className={`py-4 text-sm font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                      activeTab === 'coursework'
                        ? 'border-rose-600 text-rose-600'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Hoạt động & Bài tập ({coursework.length})</span>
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
                </div>

                <div className="p-6">
                  {/* TAB 1: STUDENTS */}
                  {activeTab === 'students' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-slate-600">
                          Danh sách học sinh được đồng bộ từ lớp Google Classroom này:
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
                        <div className="py-8 text-center text-sm text-slate-400">Đang tải danh sách học sinh...</div>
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

                  {/* TAB 2: COURSEWORK / ACTIVITIES */}
                  {activeTab === 'coursework' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-slate-600">
                          Các hoạt động và bài tập trên lớp này:
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => loadCoursework(selectedCourse.id)}
                            disabled={loadingCoursework}
                            className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${loadingCoursework ? 'animate-spin' : ''}`} />
                            <span>Làm mới</span>
                          </button>
                          <button
                            onClick={() => setShowCreateModal(true)}
                            className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>Tạo hoạt động mới</span>
                          </button>
                        </div>
                      </div>

                      {loadingCoursework ? (
                        <div className="py-8 text-center text-sm text-slate-400">Đang tải danh sách bài tập...</div>
                      ) : coursework.length === 0 ? (
                        <div className="py-12 text-center text-slate-500 text-sm bg-slate-50 rounded-xl border border-slate-100">
                          <p className="mb-3">Chưa có hoạt động hay bài tập nào trong lớp này.</p>
                          <button
                            onClick={() => setShowCreateModal(true)}
                            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 underline"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>Bấm vào đây để tạo hoạt động đầu tiên</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {coursework.map((work) => (
                            <div
                              key={work.id}
                              className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition-colors"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center space-x-2">
                                  <h4 className="text-sm font-semibold text-slate-900">{work.title}</h4>
                                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                    Thang điểm: {work.maxPoints ?? 100}
                                  </span>
                                </div>
                                {work.description && (
                                  <p className="text-xs text-slate-500 line-clamp-1">{work.description}</p>
                                )}
                              </div>
                              <div className="flex items-center space-x-2">
                                {work.alternateLink && (
                                  <a
                                    href={work.alternateLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 text-slate-400 hover:text-slate-700 rounded-lg border border-slate-200 text-xs inline-flex items-center space-x-1"
                                    title="Xem trên Classroom"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <button
                                  onClick={() => {
                                    selectWorkForGrading(selectedCourse.id, work);
                                    setActiveTab('gradesync');
                                  }}
                                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                  <span>Đồng bộ điểm bài này</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: GRADE SYNC TEST RUNNER */}
                  {activeTab === 'gradesync' && (
                    <div className="space-y-6">
                      {/* Notice about Google Classroom API ownership */}
                      <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl text-sky-900 text-xs sm:text-sm flex items-start space-x-3">
                        <AlertCircle className="w-5 h-5 text-sky-600 mt-0.5 flex-shrink-0" />
                        <div className="leading-relaxed">
                          <strong className="font-semibold">Lưu ý quan trọng từ Google Classroom:</strong>{' '}
                          Theo chính sách bảo mật của Google Classroom API, ứng dụng chỉ có thể cập nhật điểm cho các hoạt động/bài tập được <strong>tạo từ chính ứng dụng này</strong> (qua tab <strong>Hoạt động & Bài tập &gt; nút &quot;+ Tạo hoạt động mới&quot;</strong>). Nếu chọn bài tập cũ tạo thủ công trên web Google Classroom, Google sẽ chặn quyền ghi điểm.
                        </div>
                      </div>

                      {/* Step 1: Select which activity to grade */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                          1. Chọn hoạt động cần đồng bộ điểm:
                        </label>
                        {coursework.length === 0 ? (
                          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                            Lớp chưa có hoạt động nào. Hãy chuyển qua tab <strong>Hoạt động & Bài tập</strong> để tạo bài tập trước khi đồng bộ điểm.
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
                                {w.title} (Thang điểm: {w.maxPoints ?? 100})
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

                      {/* Step 2: Student submissions table & sync trigger */}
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
                              Chưa có học sinh nào trong bài tập này. Hãy chắc chắn lớp đã có học sinh tham gia.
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
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer with Terms and Privacy Links */}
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

      {/* Modal: Create Activity */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Tạo hoạt động mới trên Google Classroom
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Hoạt động sẽ được đăng trực tiếp vào lớp <strong>{selectedCourse?.name}</strong>.
            </p>

            <form onSubmit={handleCreateCoursework} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiêu đề hoạt động / bài tập *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ví dụ: Luyện phát âm Tiếng Việt - Bài 1"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hướng dẫn / Mô tả
                </label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Hướng dẫn học sinh các bước thực hiện hoạt động..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thang điểm tối đa
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={newMaxPoints}
                  onChange={(e) => setNewMaxPoints(Number(e.target.value))}
                  className="w-32 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creatingWork}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-50 transition-colors shadow-sm"
                >
                  {creatingWork ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang tạo trên Classroom...</span>
                    </>
                  ) : (
                    <span>Tạo bài tập</span>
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
