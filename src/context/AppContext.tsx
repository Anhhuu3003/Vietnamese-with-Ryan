'use client';

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { ClassroomCourse } from '@/lib/google-classroom';
import { translations, Language, Translations, PRESET_COURSE_COLORS } from '@/lib/i18n';
import MdSnackbar from '@/components/md3/MdSnackbar';
import FullPageLoader from '@/components/FullPageLoader';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface CourseColorItem {
  id?: string;
  name: string;
  hex: string;
  is_default?: boolean;
  order_index?: number;
  is_active?: boolean;
}

export interface UserProfile {
  userId: string;
  email: string;
  name: string;
  picture?: string;
  role?: string;
}

export interface AuthStatus {
  authenticated: boolean;
  user: UserProfile | null;
  supabaseConfigured: boolean;
}

interface AppContextType {
  // Auth
  authStatus: AuthStatus;
  loadingAuth: boolean;
  fetchAuth: () => Promise<void>;
  signOut: () => Promise<void>;

  // Language & Theme
  lang: Language;
  setLang: (lang: Language) => void;
  t: Translations;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;

  // Global Error / Status
  errorMessage: string | null;
  setErrorMessage: (msg: string | null) => void;

  // Courses
  courses: ClassroomCourse[];
  setCourses: React.Dispatch<React.SetStateAction<ClassroomCourse[]>>;
  loadingCourses: boolean;
  loadCourses: () => Promise<void>;
  selectedCourse: ClassroomCourse | null;
  setSelectedCourse: (course: ClassroomCourse | null) => void;

  // Course customization
  courseColors: Record<string, string>;
  activeCourseColor: string;
  saveCourseColor: (color: string, courseId?: string) => void;
  resetCourseColor: (courseId?: string) => void;
  courseLevels: Record<string, string>;
  setCourseLevel: (courseId: string, level: string) => void;

  // Database-managed Course Colors
  availableCourseColors: CourseColorItem[];
  loadAvailableColors: () => Promise<void>;
  addCourseColor: (name: string, hex: string) => Promise<boolean>;
  updateCourseColor: (id: string, updates: Partial<CourseColorItem>) => Promise<boolean>;
  deleteCourseColor: (id: string) => Promise<boolean>;

  // MD3 Snackbar Alert System
  showSnackbar: (
    message: string,
    type?: 'info' | 'success' | 'error' | 'warning',
    actionLabel?: string,
    onAction?: () => void
  ) => void;
  hideSnackbar: () => void;

  // Full-Page Loader System
  globalLoading: boolean;
  globalLoadingText: string | null;
  showGlobalLoading: (text?: string) => void;
  hideGlobalLoading: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('vi');
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isDark, setIsDark] = useState(false);
  const t = useMemo(() => translations[lang], [lang]);

  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authenticated: false,
    user: null,
    supabaseConfigured: false,
  });
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Global Full-Page Loading Screen
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalLoadingText, setGlobalLoadingText] = useState<string | null>(null);

  function showGlobalLoading(text?: string) {
    setGlobalLoadingText(text || null);
    setGlobalLoading(true);
  }

  function hideGlobalLoading() {
    setGlobalLoading(false);
    setGlobalLoadingText(null);
  }

  // Courses
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [selectedCourse, setSelectedCourseState] = useState<ClassroomCourse | null>(null);

  // Custom levels
  const [courseColors] = useState<Record<string, string>>({});
  const [courseLevels, setCourseLevels] = useState<Record<string, string>>({});

  // Active theme color is always system brand red / brand yellow
  const activeCourseColor = useMemo(() => {
    return isDark ? '#ffc000' : '#ab2124';
  }, [isDark]);

  // Load initial settings from localStorage & URL
  useEffect(() => {
    let mediaQuery: MediaQueryList | null = null;
    let handleSystemThemeChange: ((e: MediaQueryListEvent) => void) | null = null;

    try {
      const savedThemeMode = (localStorage.getItem('vwr_theme_mode') || localStorage.getItem('vwr_theme')) as ThemeMode | null;
      let initialMode: ThemeMode = 'system';
      if (savedThemeMode === 'light' || savedThemeMode === 'dark' || savedThemeMode === 'system') {
        initialMode = savedThemeMode;
      }
      setThemeModeState(initialMode);

      const resolveIsDark = (mode: ThemeMode) => {
        if (mode === 'dark') return true;
        if (mode === 'light') return false;
        return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
      };

      const initialDark = resolveIsDark(initialMode);
      setIsDark(initialDark);
      if (initialDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      // Listen for system theme changes if mode is 'system'
      if (typeof window !== 'undefined') {
        mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        handleSystemThemeChange = (e: MediaQueryListEvent) => {
          const currentMode = localStorage.getItem('vwr_theme_mode') || 'system';
          if (currentMode === 'system') {
            const dark = e.matches;
            setIsDark(dark);
            if (dark) {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          }
        };
        mediaQuery.addEventListener('change', handleSystemThemeChange);
      }

      const savedLang = localStorage.getItem('vwr_lang') as Language;
      if (savedLang === 'vi' || savedLang === 'en') {
        setLangState(savedLang);
      }

      const savedLevels = localStorage.getItem('vwr_course_levels');
      if (savedLevels) setCourseLevels(JSON.parse(savedLevels));

      // Parse error from URL params
      const urlParams = new URLSearchParams(window.location.search);
      const err = urlParams.get('error');
      const email = urlParams.get('email');
      const detail = urlParams.get('detail');
      if (err === 'unauthorized_teacher') {
        setErrorMessage(
          email
            ? `${translations[savedLang || 'vi'].unauthorizedTeacherError} (${email})`
            : translations[savedLang || 'vi'].unauthorizedTeacherError
        );
      } else if (err === 'student_no_classes') {
        setErrorMessage(
          email
            ? `${translations[savedLang || 'vi'].studentNoClassesError} (${email})`
            : translations[savedLang || 'vi'].studentNoClassesError
        );
      } else if (err === 'student_not_enrolled_in_system_courses') {
        setErrorMessage(
          email
            ? `${translations[savedLang || 'vi'].studentNotEnrolledInSystemCoursesError} (${email})`
            : translations[savedLang || 'vi'].studentNotEnrolledInSystemCoursesError
        );
      } else if (err === 'supabase_not_configured') {
        setErrorMessage(translations[savedLang || 'vi'].supabaseNotConfiguredError);
      } else if (err === 'database_error') {
        setErrorMessage(
          detail
            ? `${translations[savedLang || 'vi'].databaseConnectionError}: ${detail}`
            : translations[savedLang || 'vi'].databaseConnectionError
        );
      }
    } catch (e) {
      // ignore
    }

    fetchAuth();
    loadAvailableColors();

    return () => {
      if (mediaQuery && handleSystemThemeChange) {
        mediaQuery.removeEventListener('change', handleSystemThemeChange);
      }
    };
  }, []);

  function setThemeMode(mode: ThemeMode) {
    setThemeModeState(mode);
    localStorage.setItem('vwr_theme_mode', mode);
    let shouldBeDark = false;
    if (mode === 'dark') {
      shouldBeDark = true;
    } else if (mode === 'light') {
      shouldBeDark = false;
    } else {
      shouldBeDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    setIsDark(shouldBeDark);
    localStorage.setItem('vwr_theme', shouldBeDark ? 'dark' : 'light');
    if (shouldBeDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  function toggleTheme() {
    const nextDark = !isDark;
    setThemeMode(nextDark ? 'dark' : 'light');
  }

  function setLang(newLang: Language) {
    setLangState(newLang);
    localStorage.setItem('vwr_lang', newLang);
  }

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

  async function signOut() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setAuthStatus({ authenticated: false, user: null, supabaseConfigured: false });
      setSelectedCourseState(null);
      setCourses([]);
      window.location.href = '/';
    } catch (err) {
      console.error('Sign out error:', err);
    }
  }

  async function loadCourses() {
    setLoadingCourses(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/classroom/courses');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || 'Failed to fetch courses');
      }
      setCourses(data.courses || []);
    } catch (err: any) {
      console.error('Failed to load courses:', err);
      setErrorMessage(err.message);
    } finally {
      setLoadingCourses(false);
    }
  }

  function setSelectedCourse(course: ClassroomCourse | null) {
    setSelectedCourseState(course);
  }

  function saveCourseColor(_color: string, _courseId?: string) {}

  function resetCourseColor(_courseId?: string) {}

  function setCourseLevel(courseId: string, level: string) {
    const next = { ...courseLevels, [courseId]: level };
    setCourseLevels(next);
    localStorage.setItem('vwr_course_levels', JSON.stringify(next));
  }

  // Database-managed Course Colors
  const [availableCourseColors, setAvailableCourseColors] = useState<CourseColorItem[]>(PRESET_COURSE_COLORS);

  async function loadAvailableColors() {
    try {
      const res = await fetch('/api/classroom/colors');
      const data = await res.json();
      if (data?.colors && Array.isArray(data.colors)) {
        setAvailableCourseColors(data.colors);
      }
    } catch (e) {
      // fallback to default
    }
  }

  async function addCourseColor(name: string, hex: string): Promise<boolean> {
    try {
      const res = await fetch('/api/classroom/colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, hex }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await loadAvailableColors();
        showSnackbar(lang === 'vi' ? 'Đã thêm màu mới thành công' : 'Added new color successfully', 'success');
        return true;
      } else {
        showSnackbar(data.error || 'Failed to add color', 'error');
        return false;
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      return false;
    }
  }

  async function updateCourseColor(id: string, updates: Partial<CourseColorItem>): Promise<boolean> {
    try {
      const res = await fetch('/api/classroom/colors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await loadAvailableColors();
        showSnackbar(lang === 'vi' ? 'Đã cập nhật màu thành công' : 'Updated color successfully', 'success');
        return true;
      } else {
        showSnackbar(data.error || 'Failed to update color', 'error');
        return false;
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      return false;
    }
  }

  async function deleteCourseColor(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/classroom/colors?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await loadAvailableColors();
        showSnackbar(lang === 'vi' ? 'Đã xoá màu thành công' : 'Deleted color successfully', 'success');
        return true;
      } else {
        showSnackbar(data.error || 'Failed to delete color', 'error');
        return false;
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      return false;
    }
  }

  // MD3 Snackbar Alert System
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: 'info' | 'success' | 'error' | 'warning';
    actionLabel?: string;
    onAction?: () => void;
  }>({
    open: false,
    message: '',
    type: 'info',
  });

  function showSnackbar(
    message: string,
    type: 'info' | 'success' | 'error' | 'warning' = 'info',
    actionLabel?: string,
    onAction?: () => void
  ) {
    setSnackbar({
      open: true,
      message,
      type,
      actionLabel,
      onAction,
    });
  }

  function hideSnackbar() {
    setSnackbar((prev) => ({ ...prev, open: false }));
  }

  const value = {
    authStatus,
    loadingAuth,
    fetchAuth,
    signOut,
    lang,
    setLang,
    t,
    isDark,
    themeMode,
    setThemeMode,
    toggleTheme,
    errorMessage,
    setErrorMessage,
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
    availableCourseColors,
    loadAvailableColors,
    addCourseColor,
    updateCourseColor,
    deleteCourseColor,
    showSnackbar,
    hideSnackbar,
    globalLoading,
    globalLoadingText,
    showGlobalLoading,
    hideGlobalLoading,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      {(loadingAuth || globalLoading) && (
        <FullPageLoader
          label={globalLoadingText || (lang === 'vi' ? 'Đang tải dữ liệu...' : 'Loading...')}
          sublabel="Vietnamese with Ryan"
        />
      )}
      <MdSnackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        actionLabel={snackbar.actionLabel}
        onAction={snackbar.onAction}
        onClose={hideSnackbar}
      />
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
