'use client';

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { ClassroomCourse } from '@/lib/google-classroom';
import { translations, Language, Translations, PRESET_COURSE_COLORS } from '@/lib/i18n';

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
  saveCourseColor: (color: string) => void;
  resetCourseColor: () => void;
  courseLevels: Record<string, string>;
  setCourseLevel: (courseId: string, level: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('vi');
  const [isDark, setIsDark] = useState(false);
  const t = useMemo(() => translations[lang], [lang]);

  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authenticated: false,
    user: null,
    supabaseConfigured: false,
  });
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Courses
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [selectedCourse, setSelectedCourseState] = useState<ClassroomCourse | null>(null);

  // Custom colors and levels
  const [courseColors, setCourseColors] = useState<Record<string, string>>({});
  const [courseLevels, setCourseLevels] = useState<Record<string, string>>({});

  // Active theme color for selected course
  const activeCourseColor = useMemo(() => {
    if (!selectedCourse) return isDark ? '#ffc000' : '#ab2124';
    if (courseColors[selectedCourse.id]) return courseColors[selectedCourse.id];
    return isDark ? '#ffc000' : '#ab2124';
  }, [selectedCourse, courseColors, isDark]);

  // Load initial settings from localStorage & URL
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('vwr_theme');
      if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        setIsDark(true);
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      const savedLang = localStorage.getItem('vwr_lang') as Language;
      if (savedLang === 'vi' || savedLang === 'en') {
        setLangState(savedLang);
      }

      const savedColors = localStorage.getItem('vwr_course_colors');
      if (savedColors) setCourseColors(JSON.parse(savedColors));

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

  function saveCourseColor(color: string) {
    if (!selectedCourse) return;
    const next = { ...courseColors, [selectedCourse.id]: color };
    setCourseColors(next);
    localStorage.setItem('vwr_course_colors', JSON.stringify(next));
  }

  function resetCourseColor() {
    if (!selectedCourse) return;
    const next = { ...courseColors };
    delete next[selectedCourse.id];
    setCourseColors(next);
    localStorage.setItem('vwr_course_colors', JSON.stringify(next));
  }

  function setCourseLevel(courseId: string, level: string) {
    const next = { ...courseLevels, [courseId]: level };
    setCourseLevels(next);
    localStorage.setItem('vwr_course_levels', JSON.stringify(next));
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
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
