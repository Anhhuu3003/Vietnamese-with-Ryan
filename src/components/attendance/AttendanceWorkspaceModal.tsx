'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  MdDialog,
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdFilledTextField,
  MdSwitch,
  MdIconButton,
  MdDivider,
  MdCircularProgress,
  MdTabs,
  MdPrimaryTab,
  MdFilledSelect,
  MdSelectOption,
  MdFilterChip,
  MdChipSet,
  MdMenuItem,
} from '@/components/md3';
import MdDatePicker, { DatePickerValue } from '@/components/md3/MdDatePicker';
import MdTimePicker, { TimePickerValue } from '@/components/md3/MdTimePicker';
import FullPageLoader from '@/components/FullPageLoader';
import { useApp } from '@/context/AppContext';
import { formatDate, formatTime, formatDateTime } from '@/lib/date-format';

function parseTimeString(timeStr: string): TimePickerValue {
  const parts = (timeStr || '').split(':');
  const h = parseInt(parts[0] || '8', 10);
  const m = parseInt(parts[1] || '0', 10);
  return { hours: isNaN(h) ? 8 : h, minutes: isNaN(m) ? 0 : m };
}

function parseDateString(dateStr?: string | null): DatePickerValue | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
  return { year: y, month: m, day: d };
}

interface CurrencyOption {
  code: string;
  nameVi: string;
  nameEn: string;
  symbol: string;
}

const COMMON_CURRENCIES: CurrencyOption[] = [
  { code: 'VND', nameVi: 'Đồng Việt Nam', nameEn: 'Vietnamese Dong', symbol: '₫' },
  { code: 'USD', nameVi: 'Đô la Mỹ', nameEn: 'US Dollar', symbol: '$' },
  { code: 'EUR', nameVi: 'Euro', nameEn: 'Euro', symbol: '€' },
  { code: 'GBP', nameVi: 'Bảng Anh', nameEn: 'British Pound', symbol: '£' },
  { code: 'JPY', nameVi: 'Yên Nhật', nameEn: 'Japanese Yen', symbol: '¥' },
  { code: 'KRW', nameVi: 'Won Hàn Quốc', nameEn: 'South Korean Won', symbol: '₩' },
  { code: 'AUD', nameVi: 'Đô la Úc', nameEn: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', nameVi: 'Đô la Canada', nameEn: 'Canadian Dollar', symbol: 'C$' },
  { code: 'SGD', nameVi: 'Đô la Singapore', nameEn: 'Singapore Dollar', symbol: 'S$' },
  { code: 'CNY', nameVi: 'Nhân dân tệ', nameEn: 'Chinese Yuan', symbol: '¥' },
  { code: 'THB', nameVi: 'Bạt Thái', nameEn: 'Thai Baht', symbol: '฿' },
  { code: 'MYR', nameVi: 'Ringgit Malaysia', nameEn: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'IDR', nameVi: 'Rupiah Indonesia', nameEn: 'Indonesian Rupiah', symbol: 'Rp' },
  { code: 'PHP', nameVi: 'Peso Philippines', nameEn: 'Philippine Peso', symbol: '₱' },
  { code: 'TWD', nameVi: 'Tân Đài tệ', nameEn: 'New Taiwan Dollar', symbol: 'NT$' },
  { code: 'HKD', nameVi: 'Đô la Hồng Kông', nameEn: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'NZD', nameVi: 'Đô la New Zealand', nameEn: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'CHF', nameVi: 'Franc Thụy Sĩ', nameEn: 'Swiss Franc', symbol: 'CHF' },
  { code: 'INR', nameVi: 'Rupee Ấn Độ', nameEn: 'Indian Rupee', symbol: '₹' },
  { code: 'RUB', nameVi: 'Rúp Nga', nameEn: 'Russian Ruble', symbol: '₽' },
  { code: 'BRL', nameVi: 'Real Brazil', nameEn: 'Brazilian Real', symbol: 'R$' },
  { code: 'ZAR', nameVi: 'Rand Nam Phi', nameEn: 'South African Rand', symbol: 'R' },
  { code: 'SEK', nameVi: 'Krona Thụy Điển', nameEn: 'Swedish Krona', symbol: 'kr' },
  { code: 'NOK', nameVi: 'Krone Na Uy', nameEn: 'Norwegian Krone', symbol: 'kr' },
  { code: 'DKK', nameVi: 'Krone Đan Mạch', nameEn: 'Danish Krone', symbol: 'kr' },
  { code: 'PLN', nameVi: 'Zloty Ba Lan', nameEn: 'Polish Zloty', symbol: 'zł' },
  { code: 'CZK', nameVi: 'Koruna Séc', nameEn: 'Czech Koruna', symbol: 'Kč' },
  { code: 'HUF', nameVi: 'Forint Hungary', nameEn: 'Hungarian Forint', symbol: 'Ft' },
  { code: 'TRY', nameVi: 'Lira Thổ Nhĩ Kỳ', nameEn: 'Turkish Lira', symbol: '₺' },
  { code: 'AED', nameVi: 'Dirham UAE', nameEn: 'UAE Dirham', symbol: 'AED' },
  { code: 'SAR', nameVi: 'Riyal Ả Rập Xê Út', nameEn: 'Saudi Riyal', symbol: 'SAR' },
  { code: 'QAR', nameVi: 'Riyal Qatar', nameEn: 'Qatari Riyal', symbol: 'QAR' },
  { code: 'KWD', nameVi: 'Dinar Kuwait', nameEn: 'Kuwaiti Dinar', symbol: 'KWD' },
  { code: 'VUV', nameVi: 'Vatu Vanuatu', nameEn: 'Vanuatu Vatu', symbol: 'VT' },
  { code: 'LAK', nameVi: 'Kíp Lào', nameEn: 'Lao Kip', symbol: '₭' },
  { code: 'KHR', nameVi: 'Riel Campuchia', nameEn: 'Cambodian Riel', symbol: '៛' },
  { code: 'MMK', nameVi: 'Kyat Myanmar', nameEn: 'Myanmar Kyat', symbol: 'K' },
  { code: 'MXN', nameVi: 'Peso Mexico', nameEn: 'Mexican Peso', symbol: 'Mex$' },
  { code: 'ARS', nameVi: 'Peso Argentina', nameEn: 'Argentine Peso', symbol: 'AR$' },
  { code: 'CLP', nameVi: 'Peso Chile', nameEn: 'Chilean Peso', symbol: 'CLP$' },
  { code: 'COP', nameVi: 'Peso Colombia', nameEn: 'Colombian Peso', symbol: 'COL$' },
  { code: 'ILS', nameVi: 'Shekel Israel', nameEn: 'Israeli Shekel', symbol: '₪' },
  { code: 'EGP', nameVi: 'Bảng Ai Cập', nameEn: 'Egyptian Pound', symbol: 'E£' },
  { code: 'NGN', nameVi: 'Naira Nigeria', nameEn: 'Nigerian Naira', symbol: '₦' },
  { code: 'KES', nameVi: 'Shilling Kenya', nameEn: 'Kenyan Shilling', symbol: 'KSh' },
  { code: 'PKR', nameVi: 'Rupee Pakistan', nameEn: 'Pakistani Rupee', symbol: '₨' },
  { code: 'BDT', nameVi: 'Taka Bangladesh', nameEn: 'Bangladeshi Taka', symbol: '৳' },
];

export interface AttendanceWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  courseSection?: string | null;
  isStudent?: boolean;
  initialTab?: number;
  initialSessionId?: string | null;
  onTabChange?: (tab: number) => void;
  onSessionChange?: (sessionId: string | null) => void;
}

interface ClassSession {
  id: string;
  session_number: number;
  title: string;
  session_date: string;
  start_time: string;
  end_time: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  google_calendar_event_id?: string | null;
  notes?: string | null;
  presentCount?: number;
  absentCount?: number;
  lateCount?: number;
  totalMarked?: number;
}

interface AttendanceRecord {
  id?: string;
  session_id: string;
  student_id: string;
  student_name?: string | null;
  student_email?: string | null;
  status: 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE' | 'EARLY_LEAVE' | 'NOT_MARKED';
  absence_reason?: string | null;
  charge_tuition?: boolean;
  tuition_amount?: number;
}

interface LeaveRequest {
  id: string;
  student_id: string;
  student_name?: string | null;
  student_email?: string | null;
  session_id: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  review_note?: string | null;
  created_at: string;
  class_sessions?: {
    session_number: number;
    session_date: string;
    title: string;
  } | null;
}

interface StudentTuitionItem {
  student_id: string;
  student_name: string;
  student_email: string;
  avatar_url?: string | null;
  fee_per_session: number;
  currency?: string;
  has_custom_fee?: boolean;
  totalChargedSessions?: number;
  totalTuition?: number;
}

export default function AttendanceWorkspaceModal({
  isOpen,
  onClose,
  courseId,
  courseTitle,
  courseSection = '',
  isStudent = false,
  initialTab,
  initialSessionId,
  onTabChange,
  onSessionChange,
}: AttendanceWorkspaceModalProps) {
  const { lang, showSnackbar } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Active Tab: 0=Sessions, 1=Mark Attendance, 2=Leave Requests, 3=Tuition, 4=Export Sheet
  const [activeTab, setActiveTabState] = useState<number>(initialTab ?? 0);

  function setActiveTab(tab: number) {
    setActiveTabState(tab);
    onTabChange?.(tab);
  }

  useEffect(() => {
    if (initialTab !== undefined && initialTab !== activeTab) {
      setActiveTabState(initialTab);
    }
  }, [initialTab]);

  const [loadingConfig, setLoadingConfig] = useState(false);
  const [attendanceConfig, setAttendanceConfig] = useState<any>(null);
  const [stats, setStats] = useState({
    totalSessions: 0,
    heldSessions: 0,
    upcomingSessions: 0,
    cancelledSessions: 0,
    pendingLeaveCount: 0,
  });

  // Sessions State
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [deleteSessionConfirm, setDeleteSessionConfirm] = useState<ClassSession | null>(null);

  // Add Session Dialog
  const [showAddSessionModal, setShowAddSessionModal] = useState(false);
  const [addSessionDate, setAddSessionDate] = useState<DatePickerValue | null>(null);
  const [addSessionDatePickerOpen, setAddSessionDatePickerOpen] = useState(false);
  const [addStartTime, setAddStartTime] = useState('08:00');
  const [addStartTimePickerOpen, setAddStartTimePickerOpen] = useState(false);
  const [addEndTime, setAddEndTime] = useState('09:30');
  const [addEndTimePickerOpen, setAddEndTimePickerOpen] = useState(false);
  const [addCustomTitle, setAddCustomTitle] = useState('');
  const [addNotes, setAddNotes] = useState('');
  const [isSubmittingSession, setIsSubmittingSession] = useState(false);

  // Edit Session Dialog (Teacher Only)
  const [editingSession, setEditingSession] = useState<ClassSession | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSessionDate, setEditSessionDate] = useState<DatePickerValue | null>(null);
  const [editSessionDatePickerOpen, setEditSessionDatePickerOpen] = useState(false);
  const [editStartTime, setEditStartTime] = useState('08:00');
  const [editStartTimePickerOpen, setEditStartTimePickerOpen] = useState(false);
  const [editEndTime, setEditEndTime] = useState('09:30');
  const [editEndTimePickerOpen, setEditEndTimePickerOpen] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [isSubmittingEditSession, setIsSubmittingEditSession] = useState(false);

  // Calendar Sync State
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [calendarNeedReauth, setCalendarNeedReauth] = useState(false);

  // Marking Attendance State
  const [selectedSessionId, setSelectedSessionIdState] = useState<string | null>(initialSessionId || null);

  function setSelectedSessionId(sessId: string | null) {
    setSelectedSessionIdState(sessId);
    onSessionChange?.(sessId);
  }

  useEffect(() => {
    if (initialSessionId && initialSessionId !== selectedSessionId) {
      setSelectedSessionIdState(initialSessionId);
    }
  }, [initialSessionId]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [isSavingRecords, setIsSavingRecords] = useState(false);

  // Absence Reason Modal (for marking EXCUSED_ABSENCE)
  const [reasonModalStudentId, setReasonModalStudentId] = useState<string | null>(null);
  const [tempReasonText, setTempReasonText] = useState('');

  // Leave Requests State
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loadingLeaveRequests, setLoadingLeaveRequests] = useState(false);
  const [showCreateLeaveModal, setShowCreateLeaveModal] = useState(false);
  const [leaveStudentId, setLeaveStudentId] = useState('');
  const [leaveSessionId, setLeaveSessionId] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  // Edit & Delete Leave Request State
  const [editingLeaveRequest, setEditingLeaveRequest] = useState<LeaveRequest | null>(null);
  const [editLeaveReason, setEditLeaveReason] = useState('');
  const [editLeaveSessionId, setEditLeaveSessionId] = useState('');
  const [editLeaveStatus, setEditLeaveStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [isSavingEditLeave, setIsSavingEditLeave] = useState(false);
  const [deleteLeaveConfirm, setDeleteLeaveConfirm] = useState<LeaveRequest | null>(null);
  const [isDeletingLeave, setIsDeletingLeave] = useState(false);

  // Tuition State (Teachers only - individual per-student fees & currencies)
  const [tuitionStudents, setTuitionStudents] = useState<StudentTuitionItem[]>([]);
  const [activeCurrencyIndex, setActiveCurrencyIndex] = useState<number | null>(null);
  const [currencySearch, setCurrencySearch] = useState('');
  const currencyDropdownRef = useRef<HTMLDivElement>(null);
  const [loadingTuition, setLoadingTuition] = useState(false);
  const [isSavingTuition, setIsSavingTuition] = useState(false);

  // Export Sheet State (Teachers only)
  const [exportFromDate, setExportFromDate] = useState<DatePickerValue | null>(null);
  const [exportToDate, setExportToDate] = useState<DatePickerValue | null>(null);
  const [exportDatePickerTarget, setExportDatePickerTarget] = useState<'from' | 'to' | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportResultUrl, setExportResultUrl] = useState<string | null>(null);

  // 1. Fetch Config & Sessions
  const loadConfig = useCallback(async () => {
    if (!courseId) return;
    setLoadingConfig(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/config`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load attendance config');
      setAttendanceConfig(data.activity || null);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      console.error('loadConfig error:', err);
    } finally {
      setLoadingConfig(false);
    }
  }, [courseId]);

  const loadSessions = useCallback(async () => {
    if (!courseId) return;
    setLoadingSessions(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/sessions`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load sessions');
      const sessionList: ClassSession[] = data.sessions || [];
      setSessions(sessionList);

      // Auto-select initial session or first non-cancelled session
      const targetId = (initialSessionId && sessionList.some((s) => s.id === initialSessionId))
        ? initialSessionId
        : (selectedSessionId && sessionList.some((s) => s.id === selectedSessionId))
          ? selectedSessionId
          : (sessionList.find((s) => s.status === 'SCHEDULED')?.id ||
             sessionList.find((s) => s.status === 'COMPLETED')?.id ||
             sessionList[0]?.id || null);
      if (targetId && targetId !== selectedSessionId) {
        setSelectedSessionId(targetId);
      }
    } catch (err: any) {
      console.error('loadSessions error:', err);
    } finally {
      setLoadingSessions(false);
    }
  }, [courseId, selectedSessionId]);

  // 2. Fetch Records for Selected Session
  const loadRecords = useCallback(async (sessionId: string) => {
    if (!courseId || !sessionId) return;
    setLoadingRecords(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/sessions/${sessionId}/records`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load attendance records');
      setAttendanceRecords(data.records || []);
    } catch (err: any) {
      console.error('loadRecords error:', err);
    } finally {
      setLoadingRecords(false);
    }
  }, [courseId]);

  // 3. Fetch Leave Requests
  const loadLeaveRequests = useCallback(async () => {
    if (!courseId) return;
    setLoadingLeaveRequests(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/leave-requests`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load leave requests');
      setLeaveRequests(data.requests || []);
    } catch (err: any) {
      console.error('loadLeaveRequests error:', err);
    } finally {
      setLoadingLeaveRequests(false);
    }
  }, [courseId]);

  // 4. Fetch Tuition (Teacher only)
  const loadTuition = useCallback(async () => {
    if (!courseId || isStudent) return;
    setLoadingTuition(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/tuition`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load tuition');
      const loaded: StudentTuitionItem[] = (data.students || []).map((s: any) => ({
        student_id: s.student_id || s.studentId || '',
        student_name: s.student_name || s.name || (lang === 'vi' ? 'Học sinh' : 'Student'),
        student_email: s.student_email || s.email || '',
        avatar_url: s.avatar_url || s.avatarUrl || null,
        fee_per_session: Number(s.fee_per_session !== undefined ? s.fee_per_session : s.feePerSession) || 0,
        currency: (s.currency ? String(s.currency).trim().toUpperCase() : 'VND') || 'VND',
        has_custom_fee: Boolean(s.has_custom_fee ?? s.hasCustomFee),
        totalChargedSessions: s.total_charged_sessions !== undefined ? s.total_charged_sessions : s.totalChargedSessions !== undefined ? s.totalChargedSessions : s.chargedSessions || 0,
        totalTuition: s.total_tuition !== undefined ? s.total_tuition : s.totalTuition || 0,
      }));
      setTuitionStudents(loaded);
    } catch (err: any) {
      console.error('loadTuition error:', err);
    } finally {
      setLoadingTuition(false);
    }
  }, [courseId, isStudent, lang]);

  // Trigger loading when modal opens
  useEffect(() => {
    if (isOpen) {
      loadConfig();
      loadSessions();
      loadLeaveRequests();
      if (!isStudent) {
        loadTuition();
      }
    }
  }, [isOpen, loadConfig, loadSessions, loadLeaveRequests, loadTuition, isStudent]);

  // Re-fetch tuition when switching to tab 3
  useEffect(() => {
    if (isOpen && activeTab === 3 && !isStudent) {
      loadTuition();
    }
  }, [isOpen, activeTab, isStudent, loadTuition]);

  // Close currency suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(event.target as Node)) {
        setActiveCurrencyIndex(null);
      }
    }
    if (activeCurrencyIndex !== null) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeCurrencyIndex]);

  // Filtered currencies for auto-suggest
  const filteredCurrencies = useMemo(() => {
    const q = currencySearch.trim().toLowerCase();
    if (!q) return COMMON_CURRENCIES;

    const startsWithCode = COMMON_CURRENCIES.filter((c) =>
      c.code.toLowerCase().startsWith(q)
    );
    const startsWithName = COMMON_CURRENCIES.filter(
      (c) =>
        !c.code.toLowerCase().startsWith(q) &&
        (c.nameVi.toLowerCase().startsWith(q) || c.nameEn.toLowerCase().startsWith(q))
    );
    const includesAny = COMMON_CURRENCIES.filter(
      (c) =>
        !c.code.toLowerCase().startsWith(q) &&
        !c.nameVi.toLowerCase().startsWith(q) &&
        !c.nameEn.toLowerCase().startsWith(q) &&
        (c.code.toLowerCase().includes(q) ||
          c.nameVi.toLowerCase().includes(q) ||
          c.nameEn.toLowerCase().includes(q))
    );

    return [...startsWithCode, ...startsWithName, ...includesAny];
  }, [currencySearch]);

  // Load records when selectedSessionId changes
  useEffect(() => {
    if (selectedSessionId && (activeTab === 1 || isStudent)) {
      loadRecords(selectedSessionId);
    }
  }, [selectedSessionId, activeTab, loadRecords, isStudent]);

  // Sync All Sessions to Google Calendar (Teacher Only)
  async function handleSyncCalendar() {
    setIsSyncingCalendar(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/sessions/sync-calendar`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.needReauth) {
        setCalendarNeedReauth(true);
        showSnackbar(
          lang === 'vi'
            ? 'Cần cấp quyền Google Calendar để tự động đồng bộ lịch của lớp'
            : 'Google Calendar permission required to sync sessions',
          'warning',
          lang === 'vi' ? 'Cấp quyền ngay' : 'Grant Permission',
          () => {
            window.location.href = '/api/auth/google?role=teacher';
          }
        );
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Lỗi đồng bộ Calendar');

      showSnackbar(
        lang === 'vi'
          ? `Đã đồng bộ ${data.syncedCount || 0} buổi học lên Google Calendar của lớp!`
          : `Synced ${data.syncedCount || 0} sessions to course Google Calendar!`,
        'success'
      );
      setCalendarNeedReauth(false);
      await loadSessions();
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSyncingCalendar(false);
    }
  }

  // Create New Session (Teacher Only - Optimistic UI)
  async function handleAddSession() {
    if (!addSessionDate) {
      showSnackbar(lang === 'vi' ? 'Vui lòng chọn ngày học' : 'Please select a session date', 'warning');
      return;
    }
    const dateStr = `${addSessionDate.year}-${String(addSessionDate.month).padStart(2, '0')}-${String(
      addSessionDate.day
    ).padStart(2, '0')}`;

    const tempId = `temp-${Date.now()}`;
    const nextSessionNumber = sessions.length + 1;
    const optimisticSession: ClassSession = {
      id: tempId,
      session_number: nextSessionNumber,
      title: addCustomTitle.trim() || (lang === 'vi' ? `Buổi ${nextSessionNumber}` : `Session ${nextSessionNumber}`),
      session_date: dateStr,
      start_time: addStartTime,
      end_time: addEndTime,
      status: 'SCHEDULED',
      notes: addNotes.trim() || null,
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      totalMarked: 0,
    };
    const prevSessions = [...sessions];

    // 1. OPTIMISTIC UPDATE: add to UI immediately and close modal
    setSessions((prev) => [...prev, optimisticSession]);
    setShowAddSessionModal(false);
    const savedCustomTitle = addCustomTitle;
    const savedNotes = addNotes;
    const savedSessionDate = addSessionDate;
    setAddCustomTitle('');
    setAddNotes('');
    setAddSessionDate(null);

    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionDate: dateStr,
          startTime: addStartTime,
          endTime: addEndTime,
          customTitle: savedCustomTitle.trim() || undefined,
          notes: savedNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi thêm buổi học');

      // Update the temporary session with the server ID
      if (data.session?.id) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === tempId
              ? { ...s, id: data.session.id, google_calendar_event_id: data.session.google_calendar_event_id }
              : s
          )
        );
      }

      if (data.calendarNeedReauth) {
        setCalendarNeedReauth(true);
        showSnackbar(
          lang === 'vi'
            ? 'Đã tạo buổi học nhưng cần cấp quyền Google Calendar để đồng bộ vào lịch'
            : 'Session created, but Google Calendar permission required to sync',
          'warning',
          lang === 'vi' ? 'Cấp quyền ngay' : 'Grant Permission',
          () => {
            window.location.href = '/api/auth/google?role=teacher';
          }
        );
      } else {
        showSnackbar(
          lang === 'vi'
            ? 'Đã thêm buổi học và đồng bộ lên Google Calendar của lớp!'
            : 'Session added and synced to Google Calendar!',
          'success'
        );
      }

      loadConfig();
      if (!isStudent) {
        loadTuition();
      }
    } catch (err: any) {
      // 2. ROLLBACK: remove optimistic session and restore inputs
      setSessions(prevSessions);
      setAddCustomTitle(savedCustomTitle);
      setAddNotes(savedNotes);
      setAddSessionDate(savedSessionDate);
      showSnackbar(err.message, 'error');
    }
  }

  // Open Edit Session Dialog
  function handleOpenEditSession(sessionItem: ClassSession) {
    setEditingSession(sessionItem);
    setEditTitle(sessionItem.title || '');
    setEditSessionDate(parseDateString(sessionItem.session_date));
    setEditStartTime(sessionItem.start_time || '08:00');
    setEditEndTime(sessionItem.end_time || '09:30');
    setEditNotes(sessionItem.notes || '');
  }

  // Save Edited Session (Teacher Only - Optimistic UI)
  async function handleSaveEditSession() {
    if (!editingSession || !editSessionDate) return;

    const targetId = editingSession.id;
    const dateStr = `${editSessionDate.year}-${String(editSessionDate.month).padStart(2, '0')}-${String(editSessionDate.day).padStart(2, '0')}`;
    const titleStr = editTitle.trim() || editingSession.title;
    const startStr = editStartTime || '08:00';
    const endStr = editEndTime || '09:30';
    const notesStr = editNotes.trim();

    const prevSessions = [...sessions];

    // 1. OPTIMISTIC UPDATE: update local sessions list instantly and close modal
    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetId
          ? {
              ...s,
              title: titleStr,
              session_date: dateStr,
              start_time: startStr,
              end_time: endStr,
              notes: notesStr || null,
            }
          : s
      )
    );
    setEditingSession(null);

    try {
      setIsSubmittingEditSession(true);
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/sessions/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titleStr,
          sessionDate: dateStr,
          startTime: startStr,
          endTime: endStr,
          notes: notesStr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi cập nhật buổi học');

      // Update session with live server record (including google_calendar_event_id)
      if (data.session) {
        setSessions((prev) =>
          prev.map((s) => (s.id === targetId ? { ...s, ...data.session } : s))
        );
      }

      showSnackbar(
        lang === 'vi'
          ? 'Đã điều chỉnh buổi học & đồng bộ Google Calendar!'
          : 'Session updated & synced to Google Calendar!',
        'success'
      );
      loadConfig();
      if (!isStudent) {
        loadTuition();
      }
    } catch (err: any) {
      // 2. ROLLBACK: restore previous sessions on error
      setSessions(prevSessions);
      showSnackbar(err.message || 'Lỗi điều chỉnh buổi học', 'error');
    } finally {
      setIsSubmittingEditSession(false);
    }
  }

  // Update Session Status (Teacher Only - Optimistic UI)
  async function handleUpdateSessionStatus(sessionItem: ClassSession, newStatus: string) {
    const previousStatus = sessionItem.status;
    const previousCalId = sessionItem.google_calendar_event_id;
    if (previousStatus === newStatus) return;

    // 1. OPTIMISTIC UPDATE: update local state instantly
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionItem.id
          ? {
              ...s,
              status: newStatus as any,
              google_calendar_event_id: newStatus === 'CANCELLED' ? null : s.google_calendar_event_id,
            }
          : s
      )
    );

    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/attendance/sessions/${sessionItem.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi cập nhật trạng thái buổi học');

      // If API returned updated session (e.g. newly restored google_calendar_event_id), sync to local state
      if (data.session) {
        setSessions((prev) =>
          prev.map((s) => (s.id === sessionItem.id ? { ...s, ...data.session } : s))
        );
      }

      showSnackbar(
        lang === 'vi'
          ? newStatus === 'CANCELLED'
            ? 'Đã huỷ buổi học & xoá sự kiện trên Google Calendar!'
            : previousStatus === 'CANCELLED'
            ? 'Đã khôi phục buổi học & tạo lại sự kiện trên Google Calendar!'
            : 'Đã cập nhật trạng thái buổi học!'
          : newStatus === 'CANCELLED'
          ? 'Session cancelled & Google Calendar event deleted!'
          : previousStatus === 'CANCELLED'
          ? 'Session restored & Google Calendar event created!'
          : 'Session status updated!',
        'success'
      );
      loadConfig();
      if (!isStudent) {
        loadTuition();
      }
    } catch (err: any) {
      // 2. ROLLBACK: revert back to previous status and calendar ID on error
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionItem.id
            ? { ...s, status: previousStatus, google_calendar_event_id: previousCalId }
            : s
        )
      );
      showSnackbar(err.message, 'error');
    }
  }

  // Delete Session (Teacher Only)
  function handleDeleteSession(sessionItem: ClassSession) {
    setDeleteSessionConfirm(sessionItem);
  }

  async function executeDeleteSession(sessionId: string) {
    const previousSessions = [...sessions];
    const previousSelected = selectedSessionId;

    // 1. OPTIMISTIC UPDATE: remove session immediately
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (selectedSessionId === sessionId) {
      setSelectedSessionId(null);
    }
    setDeleteSessionConfirm(null);

    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/attendance/sessions/${sessionId}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi xoá buổi học');
      showSnackbar(lang === 'vi' ? 'Đã xoá buổi học thành công!' : 'Session deleted successfully!', 'success');
      loadConfig();
      if (!isStudent) {
        loadTuition();
      }
    } catch (err: any) {
      // 2. ROLLBACK
      setSessions(previousSessions);
      setSelectedSessionId(previousSelected);
      showSnackbar(err.message, 'error');
    }
  }

  // Attendance Record Changes
  function handleStatusChange(studentId: string, status: AttendanceRecord['status']) {
    setAttendanceRecords((prev) =>
      prev.map((r) => {
        if (r.student_id !== studentId) return r;
        return {
          ...r,
          status,
        };
      })
    );

    if (status === 'EXCUSED_ABSENCE') {
      const current = attendanceRecords.find((r) => r.student_id === studentId);
      setReasonModalStudentId(studentId);
      setTempReasonText(current?.absence_reason || '');
    }
  }

  function handleSaveReason() {
    if (!reasonModalStudentId) return;
    setAttendanceRecords((prev) =>
      prev.map((r) => {
        if (r.student_id !== reasonModalStudentId) return r;
        return {
          ...r,
          absence_reason: tempReasonText.trim() || null,
        };
      })
    );
    setReasonModalStudentId(null);
    setTempReasonText('');
  }

  async function handleTuitionToggle(studentId: string, charge: boolean) {
    const currentRecord = attendanceRecords.find((r) => r.student_id === studentId);
    const wasCharged = currentRecord ? currentRecord.charge_tuition !== false : true;
    const prevAttendanceRecords = [...attendanceRecords];
    const prevTuitionStudents = [...tuitionStudents];

    // 1. OPTIMISTIC UPDATE: Update attendanceRecords locally
    setAttendanceRecords((prev) =>
      prev.map((r) => {
        if (r.student_id !== studentId) return r;
        return {
          ...r,
          charge_tuition: charge,
        };
      })
    );

    // 2. Immediately update Accrued tuition for this student
    if (wasCharged !== charge) {
      const diff = charge ? 1 : -1;
      setTuitionStudents((prev) =>
        prev.map((std) => {
          if (std.student_id !== studentId) return std;
          const nextCharged = Math.max(0, (std.totalChargedSessions || 0) + diff);
          const fee = std.fee_per_session !== undefined ? Number(std.fee_per_session) : 0;
          return {
            ...std,
            totalChargedSessions: nextCharged,
            totalTuition: nextCharged * fee,
          };
        })
      );
    }

    // 3. Auto-save this session's charge_tuition to backend DB
    if (selectedSessionId) {
      try {
        const res = await fetch(
          `/api/classroom/courses/${courseId}/attendance/sessions/${selectedSessionId}/records`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentId,
              chargeTuition: charge,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Lỗi lưu cập nhật tính học phí');
        if (data.totalChargedSessions !== undefined) {
          setTuitionStudents((prev) =>
            prev.map((std) => {
              if (std.student_id !== studentId) return std;
              return {
                ...std,
                totalChargedSessions: data.totalChargedSessions,
                totalTuition: data.totalTuition,
              };
            })
          );
        }
      } catch (err: any) {
        // Rollback on failure
        setAttendanceRecords(prevAttendanceRecords);
        setTuitionStudents(prevTuitionStudents);
        showSnackbar(err.message || 'Lỗi cập nhật tính học phí', 'error');
      }
    }
  }

  // Mark all present
  function handleMarkAllPresent() {
    setAttendanceRecords((prev) =>
      prev.map((r) => ({
        ...r,
        status: 'PRESENT',
        charge_tuition: r.charge_tuition !== false,
      }))
    );
  }

  // Save Attendance & Sync Grade to Google Classroom
  async function handleSaveAttendance() {
    if (!selectedSessionId) return;
    setIsSavingRecords(true);
    try {
      const payload = {
        records: attendanceRecords.map((r) => ({
          studentId: r.student_id,
          studentName: r.student_name,
          studentEmail: r.student_email,
          status: r.status,
          absenceReason: r.absence_reason,
          chargeTuition: r.charge_tuition !== false,
        })),
      };

      const res = await fetch(
        `/api/classroom/courses/${courseId}/attendance/sessions/${selectedSessionId}/records`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi lưu điểm danh');

      showSnackbar(
        lang === 'vi'
          ? 'Đã lưu điểm danh & đồng bộ điểm chuyên cần (thang 100) lên Google Classroom!'
          : 'Attendance saved and synced to Google Classroom grades (100 scale)!',
        'success'
      );
      await loadSessions();
      await loadConfig();
      if (!isStudent) {
        await loadTuition();
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSavingRecords(false);
    }
  }

  // Student or Teacher Submits Leave Request
  async function handleSubmitLeaveRequest() {
    if (!isStudent && !leaveStudentId) {
      showSnackbar(lang === 'vi' ? 'Vui lòng chọn học sinh xin nghỉ' : 'Please select a student', 'warning');
      return;
    }
    if (!leaveSessionId) {
      showSnackbar(lang === 'vi' ? 'Vui lòng chọn buổi học xin nghỉ' : 'Please select a session', 'warning');
      return;
    }
    if (!leaveReason.trim()) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập lý do xin nghỉ' : 'Please enter a reason', 'warning');
      return;
    }

    const selectedStd = tuitionStudents.find((s) => s.student_id === leaveStudentId);
    const targetSession = sessions.find((s) => s.id === leaveSessionId);
    const tempId = `temp-leave-${Date.now()}`;
    const prevLeaveRequests = [...leaveRequests];
    const savedLeaveStudentId = leaveStudentId;
    const savedLeaveSessionId = leaveSessionId;
    const savedLeaveReason = leaveReason;

    const optimisticLeave: LeaveRequest = {
      id: tempId,
      session_id: leaveSessionId,
      student_id: !isStudent ? leaveStudentId : 'current-student',
      student_name: !isStudent ? selectedStd?.student_name || 'Học sinh' : 'Tôi',
      student_email: !isStudent ? selectedStd?.student_email || '' : '',
      reason: leaveReason.trim(),
      status: !isStudent ? 'APPROVED' : 'PENDING',
      created_at: new Date().toISOString(),
      class_sessions: targetSession
        ? {
            session_number: targetSession.session_number,
            session_date: targetSession.session_date,
            title: targetSession.title,
          }
        : null,
    };

    // 1. OPTIMISTIC UPDATE: add immediately & close modal
    setLeaveRequests((prev) => [optimisticLeave, ...prev]);
    setShowCreateLeaveModal(false);
    setLeaveStudentId('');
    setLeaveSessionId('');
    setLeaveReason('');

    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/leave-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: savedLeaveSessionId,
          reason: savedLeaveReason.trim(),
          studentId: !isStudent ? savedLeaveStudentId : undefined,
          studentName: !isStudent ? selectedStd?.student_name : undefined,
          studentEmail: !isStudent ? selectedStd?.student_email : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi gửi đơn xin nghỉ phép');

      if (data.leaveRequest?.id) {
        setLeaveRequests((prev) =>
          prev.map((r) => (r.id === tempId ? { ...r, id: data.leaveRequest.id } : r))
        );
      }

      showSnackbar(
        !isStudent
          ? (lang === 'vi' ? 'Đã tạo và duyệt đơn nghỉ phép cho học sinh thành công!' : 'Leave request created and approved!')
          : (lang === 'vi' ? 'Đã gửi đơn xin nghỉ phép! Giáo viên sẽ xem xét và phản hồi.' : 'Leave request submitted successfully!'),
        'success'
      );
      loadConfig();
      if (selectedSessionId === savedLeaveSessionId) {
        loadRecords(savedLeaveSessionId);
      }
    } catch (err: any) {
      // Rollback on error
      setLeaveRequests(prevLeaveRequests);
      setLeaveStudentId(savedLeaveStudentId);
      setLeaveSessionId(savedLeaveSessionId);
      setLeaveReason(savedLeaveReason);
      showSnackbar(err.message, 'error');
    }
  }

  // Teacher Review Leave Request (Approve / Reject) - Optimistic UI
  async function handleReviewLeaveRequest(requestId: string, status: 'APPROVED' | 'REJECTED') {
    const prevLeaveRequests = [...leaveRequests];
    const prevAttendanceRecords = [...attendanceRecords];
    const targetReq = leaveRequests.find((r) => r.id === requestId);

    // 1. OPTIMISTIC UPDATE: update leave request state immediately
    setLeaveRequests((prev) =>
      prev.map((req) => (req.id === requestId ? { ...req, status } : req))
    );

    // If approving and currently viewing that session, mark student as EXCUSED_ABSENCE optimistically
    if (status === 'APPROVED' && targetReq && selectedSessionId === targetReq.session_id) {
      setAttendanceRecords((prev) =>
        prev.map((r) =>
          r.student_id === targetReq.student_id
            ? { ...r, status: 'EXCUSED_ABSENCE', absence_reason: targetReq.reason }
            : r
        )
      );
    }

    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/attendance/leave-requests/${requestId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi cập nhật đơn nghỉ phép');

      showSnackbar(
        status === 'APPROVED'
          ? lang === 'vi'
            ? 'Đã duyệt đơn xin nghỉ (tự động chuyển trạng thái Vắng có phép)!'
            : 'Leave request approved!'
          : lang === 'vi'
          ? 'Đã từ chối đơn xin nghỉ phép.'
          : 'Leave request rejected.',
        'success'
      );
      loadConfig();
      loadSessions();
      if (selectedSessionId) loadRecords(selectedSessionId);
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setLeaveRequests(prevLeaveRequests);
      setAttendanceRecords(prevAttendanceRecords);
      showSnackbar(err.message, 'error');
    }
  }

  // Open Edit Leave Request Modal
  function openEditLeaveRequestModal(req: LeaveRequest) {
    setEditingLeaveRequest(req);
    setEditLeaveReason(req.reason);
    setEditLeaveSessionId(req.session_id);
    setEditLeaveStatus(req.status);
  }

  // Save Edit Leave Request - Optimistic UI
  async function handleSaveEditLeaveRequest() {
    if (!editingLeaveRequest) return;
    if (!editLeaveReason.trim()) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập lý do xin nghỉ' : 'Please enter a reason', 'warning');
      return;
    }
    if (!editLeaveSessionId) {
      showSnackbar(lang === 'vi' ? 'Vui lòng chọn buổi học' : 'Please select a session', 'warning');
      return;
    }

    const prevLeaveRequests = [...leaveRequests];
    const targetId = editingLeaveRequest.id;
    const nextReason = editLeaveReason.trim();
    const nextSessionId = editLeaveSessionId;
    const nextStatus = !isStudent ? editLeaveStatus : editingLeaveRequest.status;

    // 1. OPTIMISTIC UPDATE: update item immediately & close modal
    setLeaveRequests((prev) =>
      prev.map((r) =>
        r.id === targetId
          ? {
              ...r,
              reason: nextReason,
              session_id: nextSessionId,
              status: nextStatus,
            }
          : r
      )
    );
    setEditingLeaveRequest(null);

    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/attendance/leave-requests/${targetId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reason: nextReason,
            sessionId: nextSessionId,
            status: !isStudent ? nextStatus : undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi cập nhật đơn xin nghỉ');

      showSnackbar(
        lang === 'vi' ? 'Đã cập nhật đơn xin nghỉ thành công!' : 'Leave request updated successfully!',
        'success'
      );
      loadConfig();
      loadSessions();
      if (!isStudent) {
        loadTuition();
      }
      if (selectedSessionId) {
        loadRecords(selectedSessionId);
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setLeaveRequests(prevLeaveRequests);
      showSnackbar(err.message, 'error');
    }
  }

  // Delete Leave Request - Optimistic UI
  async function handleDeleteLeaveRequest() {
    if (!deleteLeaveConfirm) return;
    const target = deleteLeaveConfirm;
    const prevLeaveRequests = [...leaveRequests];
    const targetSessId = target.session_id;

    // 1. OPTIMISTIC UPDATE: remove from list and close confirmation immediately
    setLeaveRequests((prev) => prev.filter((r) => r.id !== target.id));
    setDeleteLeaveConfirm(null);

    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/attendance/leave-requests/${target.id}`,
        {
          method: 'DELETE',
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi xoá đơn xin nghỉ');

      showSnackbar(
        lang === 'vi' ? 'Đã xoá đơn xin nghỉ phép thành công!' : 'Leave request deleted successfully!',
        'success'
      );
      loadSessions();
      loadConfig();
      if (!isStudent) {
        loadTuition();
      }
      if (selectedSessionId && selectedSessionId === targetSessId) {
        loadRecords(targetSessId);
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setLeaveRequests(prevLeaveRequests);
      showSnackbar(err.message, 'error');
    }
  }

  // Save Tuition Configuration (Teacher Only)
  async function handleSaveTuition() {
    setIsSavingTuition(true);
    try {
      const studentFees = tuitionStudents.map((s) => ({
        studentId: s.student_id,
        student_id: s.student_id,
        studentName: s.student_name,
        student_name: s.student_name,
        studentEmail: s.student_email,
        student_email: s.student_email,
        feePerSession: Number(s.fee_per_session) || 0,
        fee_per_session: Number(s.fee_per_session) || 0,
        currency: (s.currency ? String(s.currency).trim().toUpperCase() : 'VND') || 'VND',
      }));

      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/tuition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentFees,
          customFees: studentFees,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi lưu cấu hình học phí');

      showSnackbar(
        lang === 'vi' ? 'Đã lưu cấu hình học phí thành công!' : 'Tuition configuration saved successfully!',
        'success'
      );
      await loadTuition();
      await loadConfig();
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSavingTuition(false);
    }
  }

  // Export Google Sheet (Teacher Only)
  async function handleExportSheet() {
    const fromDateStr = exportFromDate
      ? `${exportFromDate.year}-${String(exportFromDate.month).padStart(2, '0')}-${String(exportFromDate.day).padStart(2, '0')}`
      : null;
    const toDateStr = exportToDate
      ? `${exportToDate.year}-${String(exportToDate.month).padStart(2, '0')}-${String(exportToDate.day).padStart(2, '0')}`
      : null;

    setIsExporting(true);
    setExportResultUrl(null);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/export-sheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromDate: fromDateStr,
          toDate: toDateStr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi xuất Google Sheet');

      setExportResultUrl(data.spreadsheetUrl);
      showSnackbar(
        lang === 'vi' ? 'Đã xuất Google Sheet thành công!' : 'Google Sheet exported successfully!',
        'success',
        lang === 'vi' ? 'Mở Sheet' : 'Open Sheet',
        () => window.open(data.spreadsheetUrl, '_blank')
      );
    } catch (err: any) {
      console.error('Export sheet error:', err);
      showSnackbar(err.message || 'Lỗi xuất Google Sheet', 'error');
    } finally {
      setIsExporting(false);
    }
  }

  if (!isOpen) return null;

  const selectedSession = sessions.find((s) => s.id === selectedSessionId);

  return (
    <>
      <MdDialog
        open={isOpen}
        onClose={onClose}
        className="w-full max-w-4xl"
      >
        {/* Header Bar */}
        <div slot="headline" className="w-full">
          <div className="flex items-center justify-between gap-4 pb-2">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 text-[var(--app-primary)] flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">fact_check</span>
              </div>
              <div>
                <h3 className="md-typescale-title-large font-bold text-[var(--app-title)] truncate">
                  {lang === 'vi' ? 'Điểm danh & Chuyên cần' : 'Attendance & Participation'}
                </h3>
                <p className="md-typescale-body-small text-[var(--app-text-secondary)] truncate">
                  {courseTitle} {courseSection ? `• ${courseSection}` : ''}
                </p>
              </div>
            </div>

            <MdIconButton onClick={onClose}>
              <span className="material-symbols-outlined">close</span>
            </MdIconButton>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)]">
              <span className="material-symbols-outlined text-sm">event</span>
              <span>{lang === 'vi' ? `Tổng: ${stats.totalSessions} buổi` : `Total: ${stats.totalSessions}`}</span>
            </span>
            <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-500/10 text-green-700 dark:text-green-400">
              <span className="material-symbols-outlined text-sm">check_circle</span>
              <span>{lang === 'vi' ? `Đã học: ${stats.heldSessions}` : `Completed: ${stats.heldSessions}`}</span>
            </span>
            <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400">
              <span className="material-symbols-outlined text-sm">schedule</span>
              <span>{lang === 'vi' ? `Sắp tới: ${stats.upcomingSessions}` : `Upcoming: ${stats.upcomingSessions}`}</span>
            </span>
            {stats.cancelledSessions > 0 && (
              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-700 dark:text-red-400">
                <span className="material-symbols-outlined text-sm">cancel</span>
                <span>{lang === 'vi' ? `Đã huỷ: ${stats.cancelledSessions}` : `Cancelled: ${stats.cancelledSessions}`}</span>
              </span>
            )}
            {!isStudent && stats.pendingLeaveCount > 0 && (
              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-700 dark:text-amber-400 animate-pulse">
                <span className="material-symbols-outlined text-sm">pending_actions</span>
                <span>{lang === 'vi' ? `${stats.pendingLeaveCount} đơn xin nghỉ chờ duyệt` : `${stats.pendingLeaveCount} pending leave`}</span>
              </span>
            )}
          </div>

          {/* Navigation Tabs (MD3 Specification) */}
          <MdTabs
            activeTabIndex={activeTab}
            onChange={(e: any) => {
              if (typeof e.target.activeTabIndex === 'number') {
                setActiveTab(e.target.activeTabIndex);
              }
            }}
            className="w-full mt-3"
          >
            <MdPrimaryTab onClick={() => setActiveTab(0)}>
              <span className="material-symbols-outlined" slot="icon">calendar_month</span>
              {lang === 'vi' ? 'Buổi học' : 'Sessions'}
            </MdPrimaryTab>

            {!isStudent && (
              <MdPrimaryTab onClick={() => setActiveTab(1)}>
                <span className="material-symbols-outlined" slot="icon">how_to_reg</span>
                {lang === 'vi' ? 'Điểm danh' : 'Mark Attendance'}
              </MdPrimaryTab>
            )}

            <MdPrimaryTab onClick={() => setActiveTab(isStudent ? 1 : 2)}>
              <span className="material-symbols-outlined" slot="icon">edit_calendar</span>
              {lang === 'vi' ? 'Xin nghỉ phép' : 'Leave Requests'}
            </MdPrimaryTab>

            {!isStudent && (
              <MdPrimaryTab onClick={() => setActiveTab(3)}>
                <span className="material-symbols-outlined" slot="icon">payments</span>
                {lang === 'vi' ? 'Học phí' : 'Tuition'}
              </MdPrimaryTab>
            )}

            {!isStudent && (
              <MdPrimaryTab onClick={() => setActiveTab(4)}>
                <span className="material-symbols-outlined" slot="icon">table_chart</span>
                {lang === 'vi' ? 'Xuất Sheet' : 'Export Sheet'}
              </MdPrimaryTab>
            )}
          </MdTabs>
        </div>

        {/* Tab Content */}
        <div slot="content" className="py-4 min-h-[420px] max-h-[65vh] overflow-y-auto">
          {loadingConfig || loadingSessions ? (
            <FullPageLoader label={lang === 'vi' ? 'Đang tải dữ liệu điểm danh...' : 'Loading attendance data...'} />
          ) : (
            <>
              {/* TAB 0: SESSIONS LIST */}
              {activeTab === 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="md-typescale-title-medium font-bold text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Danh sách buổi học' : 'Course Sessions'}
                    </h4>
                    {!isStudent && (
                      <div className="flex flex-wrap items-center gap-2">
                        <MdOutlinedButton
                          onClick={handleSyncCalendar}
                          disabled={isSyncingCalendar || sessions.length === 0}
                        >
                          <span className="material-symbols-outlined" slot="icon">
                            {isSyncingCalendar ? 'sync' : 'event_repeat'}
                          </span>
                          <span>
                            {isSyncingCalendar
                              ? (lang === 'vi' ? 'Đang đồng bộ...' : 'Syncing...')
                              : (lang === 'vi' ? 'Đồng bộ Google Calendar' : 'Sync Calendar')}
                          </span>
                        </MdOutlinedButton>

                        <MdFilledButton
                          onClick={() => setShowAddSessionModal(true)}
                          style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                        >
                          <span className="material-symbols-outlined" slot="icon">add</span>
                          <span>{lang === 'vi' ? 'Thêm buổi học' : 'Add Session'}</span>
                        </MdFilledButton>
                      </div>
                    )}
                  </div>

                  {calendarNeedReauth && !isStudent && (
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
                      <div className="flex items-center space-x-2.5 text-amber-900 dark:text-amber-200">
                        <span className="material-symbols-outlined text-2xl text-amber-600 dark:text-amber-400">calendar_month</span>
                        <div>
                          <p className="font-bold">
                            {lang === 'vi' ? 'Cần cấp quyền truy cập Google Calendar' : 'Google Calendar Permission Needed'}
                          </p>
                          <p className="text-xs text-amber-800 dark:text-amber-300">
                            {lang === 'vi'
                              ? 'Cấp quyền để tự động tạo và đồng bộ sự kiện vào lịch lớp học (người tạo là Giáo viên).'
                              : 'Grant access to automatically create and sync class sessions to Google Calendar.'}
                          </p>
                        </div>
                      </div>
                      <MdFilledButton
                        href="/api/auth/google?role=teacher"
                        style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                      >
                        <span className="material-symbols-outlined" slot="icon">lock_open</span>
                        <span>{lang === 'vi' ? 'Cấp quyền ngay' : 'Grant Now'}</span>
                      </MdFilledButton>
                    </div>
                  )}

                  {sessions.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-[var(--app-border)] rounded-2xl text-[var(--app-text-secondary)] space-y-2">
                      <span className="material-symbols-outlined text-4xl">event_busy</span>
                      <p className="md-typescale-body-medium">
                        {lang === 'vi' ? 'Chưa có buổi học nào được tạo.' : 'No sessions created yet.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sessions.map((item) => {
                        const statusColors: { [key: string]: string } = {
                          SCHEDULED: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
                          COMPLETED: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
                          CANCELLED: 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20',
                        };

                        const statusLabels: { [key: string]: string } = {
                          SCHEDULED: lang === 'vi' ? 'Chưa bắt đầu' : 'Scheduled',
                          COMPLETED: lang === 'vi' ? 'Đã kết thúc' : 'Completed',
                          CANCELLED: lang === 'vi' ? 'Đã huỷ' : 'Cancelled',
                        };

                        return (
                          <div
                            key={item.id}
                            className={`p-4 rounded-2xl border transition-all ${
                              item.status === 'CANCELLED'
                                ? 'border-red-200 bg-red-50/30 dark:bg-red-950/20 opacity-80'
                                : 'border-[var(--app-border)] bg-[var(--app-card-bg)] hover:border-[var(--app-title)]/40'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-start space-x-3 min-w-0">
                                <div className="w-12 h-12 rounded-xl bg-[var(--md-sys-color-surface-container)] flex flex-col items-center justify-center shrink-0 border border-[var(--app-border)] font-bold">
                                  {item.status === 'CANCELLED' ? (
                                    <>
                                      <span className="material-symbols-outlined text-red-500 text-lg">event_busy</span>
                                      <span className="text-[10px] text-red-500 font-semibold">{lang === 'vi' ? 'Huỷ' : 'Off'}</span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="text-[10px] uppercase text-[var(--app-text-secondary)]">
                                        {lang === 'vi' ? 'Buổi' : 'S#'}
                                      </span>
                                      <span className="text-base text-[var(--app-primary)]">{item.session_number}</span>
                                    </>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h5 className="md-typescale-title-small font-bold text-[var(--app-text-primary)] truncate">
                                      {item.title}
                                    </h5>
                                    <span
                                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                        statusColors[item.status]
                                      }`}
                                    >
                                      {statusLabels[item.status]}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-[var(--app-text-secondary)]">
                                    <span className="flex items-center space-x-1">
                                      <span className="material-symbols-outlined text-sm">calendar_today</span>
                                      <span>{formatDate(item.session_date)}</span>
                                    </span>
                                    <span className="flex items-center space-x-1">
                                      <span className="material-symbols-outlined text-sm">schedule</span>
                                      <span>{formatTime(item.start_time)} - {formatTime(item.end_time)}</span>
                                    </span>
                                    {item.google_calendar_event_id ? (
                                      <span className="inline-flex items-center space-x-1 text-green-700 dark:text-green-400 font-semibold bg-green-50 dark:bg-green-950/40 px-2 py-0.5 rounded-full border border-green-200 dark:border-green-900/40 text-[11px]">
                                        <span className="material-symbols-outlined text-xs">event_available</span>
                                        <span>Google Calendar</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center space-x-1 text-amber-700 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900/40 text-[11px]">
                                        <span className="material-symbols-outlined text-xs">event_busy</span>
                                        <span>{lang === 'vi' ? 'Chưa đồng bộ Calendar' : 'Not on Calendar'}</span>
                                      </span>
                                    )}
                                  </div>

                                  {item.notes && (
                                    <p className="text-xs text-[var(--app-text-secondary)] mt-1.5 italic">
                                      {item.notes}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                                {!isStudent && (
                                  <>
                                    <MdFilledButton
                                      onClick={() => {
                                        setSelectedSessionId(item.id);
                                        setActiveTab(1);
                                      }}
                                      style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                                    >
                                      <span className="material-symbols-outlined" slot="icon">how_to_reg</span>
                                      <span>{lang === 'vi' ? 'Điểm danh' : 'Mark'}</span>
                                    </MdFilledButton>

                                    {/* Status Switcher (MD3 Filled Select) */}
                                    <div className="w-36 sm:w-44">
                                      <MdFilledSelect
                                        label={lang === 'vi' ? 'Trạng thái' : 'Status'}
                                        value={item.status}
                                        onChange={(e: any) => handleUpdateSessionStatus(item, e.target.value)}
                                        style={{ width: '100%' }}
                                      >
                                        <MdSelectOption value="SCHEDULED" selected={item.status === 'SCHEDULED'}>
                                          <div slot="headline">{lang === 'vi' ? 'Chưa bắt đầu' : 'Scheduled'}</div>
                                        </MdSelectOption>
                                        <MdSelectOption value="COMPLETED" selected={item.status === 'COMPLETED'}>
                                          <div slot="headline">{lang === 'vi' ? 'Đã kết thúc' : 'Completed'}</div>
                                        </MdSelectOption>
                                        <MdSelectOption value="CANCELLED" selected={item.status === 'CANCELLED'}>
                                          <div slot="headline">{lang === 'vi' ? 'Đã huỷ' : 'Cancelled'}</div>
                                        </MdSelectOption>
                                      </MdFilledSelect>
                                    </div>

                                    <MdIconButton
                                      onClick={() => handleOpenEditSession(item)}
                                      title={lang === 'vi' ? 'Điều chỉnh buổi học' : 'Edit session'}
                                    >
                                      <span className="material-symbols-outlined text-[var(--app-primary)]">edit</span>
                                    </MdIconButton>

                                    <MdIconButton onClick={() => handleDeleteSession(item)} title={lang === 'vi' ? 'Xoá buổi học' : 'Delete session'}>
                                      <span className="material-symbols-outlined text-red-500">delete</span>
                                    </MdIconButton>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 1: MARK ATTENDANCE (Teacher Only) */}
              {activeTab === 1 && !isStudent && (
                <div className="space-y-4">
                  {/* Session Selector Banner */}
                  <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-[280px] sm:min-w-[340px]">
                      <MdFilledSelect
                        label={lang === 'vi' ? 'Buổi học cần điểm danh' : 'Session to Mark'}
                        value={selectedSessionId || ''}
                        onChange={(e: any) => setSelectedSessionId(e.target.value)}
                        style={{ width: '100%' }}
                      >
                        <span className="material-symbols-outlined" slot="leading-icon">
                          calendar_month
                        </span>
                        {sessions.map((s) => (
                          <MdSelectOption
                            key={s.id}
                            value={s.id}
                            selected={selectedSessionId === s.id}
                          >
                            <div slot="headline">
                              {s.status === 'CANCELLED'
                                ? `[${lang === 'vi' ? 'ĐÃ HUỶ' : 'CANCELLED'}] ${s.title}`
                                : (lang === 'vi' ? `Buổi #${s.session_number}: ${s.title}` : `Session #${s.session_number}: ${s.title}`)}
                            </div>
                            <div slot="supporting-text">
                              {formatDate(s.session_date)} ({formatTime(s.start_time)} - {formatTime(s.end_time)})
                            </div>
                          </MdSelectOption>
                        ))}
                      </MdFilledSelect>
                    </div>

                    <div className="flex items-center space-x-2">
                      <MdTextButton onClick={handleMarkAllPresent}>
                        <span className="material-symbols-outlined" slot="icon">done_all</span>
                        <span>{lang === 'vi' ? 'Tất cả Có mặt' : 'All Present'}</span>
                      </MdTextButton>

                      <MdFilledButton
                        onClick={handleSaveAttendance}
                        disabled={isSavingRecords || attendanceRecords.length === 0}
                        style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                      >
                        <span className="material-symbols-outlined" slot="icon">cloud_sync</span>
                        <span>{isSavingRecords ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...') : (lang === 'vi' ? 'Lưu & Đồng bộ điểm' : 'Save & Sync Grade')}</span>
                      </MdFilledButton>
                    </div>
                  </div>

                  {/* Student Attendance List */}
                  {loadingRecords ? (
                    <FullPageLoader label={lang === 'vi' ? 'Đang tải danh sách học sinh...' : 'Loading students...'} />
                  ) : attendanceRecords.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-[var(--app-border)] rounded-2xl text-[var(--app-text-secondary)]">
                      <p className="md-typescale-body-medium">
                        {lang === 'vi' ? 'Không có học sinh nào trong khoá học.' : 'No students found.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {attendanceRecords.map((r) => {
                        const isPresent = r.status === 'PRESENT';
                        const isExcused = r.status === 'EXCUSED_ABSENCE';
                        const isUnexcused = r.status === 'UNEXCUSED_ABSENCE';
                        const isLate = r.status === 'LATE';
                        const isEarly = r.status === 'EARLY_LEAVE';

                        return (
                          <div
                            key={r.student_id}
                            className="p-3.5 sm:p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] hover:border-[var(--app-title)]/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
                          >
                            {/* Student info */}
                            <div className="flex items-center space-x-3 min-w-0">
                              <div className="w-10 h-10 rounded-full bg-[var(--app-primary)]/10 text-[var(--app-primary)] font-bold flex items-center justify-center shrink-0">
                                {(r.student_name || r.student_email || 'U')[0].toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <h5 className="font-bold text-sm text-[var(--app-text-primary)] truncate">
                                  {r.student_name || (lang === 'vi' ? 'Học sinh' : 'Student')}
                                </h5>
                                <p className="text-xs text-[var(--app-text-secondary)] truncate">
                                  {r.student_email}
                                </p>
                                {r.absence_reason && (
                                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5 truncate">
                                    <span className="font-semibold">{lang === 'vi' ? 'Lý do: ' : 'Reason: '}</span>
                                    {r.absence_reason}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Status selection chips (MD3 Filter Chips) */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <MdChipSet className="flex-wrap">
                                <MdFilterChip
                                  label={lang === 'vi' ? 'Có mặt' : 'Present'}
                                  selected={isPresent}
                                  onClick={() => handleStatusChange(r.student_id, 'PRESENT')}
                                >
                                  <span className="material-symbols-outlined" slot="icon">check</span>
                                </MdFilterChip>

                                <MdFilterChip
                                  label={lang === 'vi' ? 'Vắng' : 'Absent'}
                                  selected={isExcused || isUnexcused}
                                  onClick={() => handleStatusChange(r.student_id, 'EXCUSED_ABSENCE')}
                                >
                                  <span className="material-symbols-outlined" slot="icon">event_busy</span>
                                </MdFilterChip>

                                <MdFilterChip
                                  label={lang === 'vi' ? 'Đi trễ' : 'Late'}
                                  selected={isLate}
                                  onClick={() => handleStatusChange(r.student_id, 'LATE')}
                                >
                                  <span className="material-symbols-outlined" slot="icon">schedule</span>
                                </MdFilterChip>

                                <MdFilterChip
                                  label={lang === 'vi' ? 'Về sớm' : 'Early'}
                                  selected={isEarly}
                                  onClick={() => handleStatusChange(r.student_id, 'EARLY_LEAVE')}
                                >
                                  <span className="material-symbols-outlined" slot="icon">logout</span>
                                </MdFilterChip>
                              </MdChipSet>
                            </div>

                            {/* Tuition Toggle Switch (MD3 Switch - Teacher Only) */}
                            {!isStudent && (
                              <div className="flex items-center space-x-2 shrink-0 border-t md:border-t-0 md:border-l border-[var(--app-border)] pt-2 md:pt-0 md:pl-4">
                                <div className="flex flex-col items-end text-right">
                                  <span className="md-typescale-label-small font-semibold text-[var(--app-text-secondary)]">
                                    {lang === 'vi' ? 'Tính học phí:' : 'Charge:'}
                                  </span>
                                </div>
                                <MdSwitch
                                  selected={r.charge_tuition !== false}
                                  onChange={(e: any) => handleTuitionToggle(r.student_id, e.target.selected)}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: LEAVE REQUESTS */}
              {((!isStudent && activeTab === 2) || (isStudent && activeTab === 1)) && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="md-typescale-title-medium font-bold text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Đơn xin nghỉ phép' : 'Leave Requests'}
                    </h4>
                    <MdFilledButton
                      onClick={() => {
                        setLeaveStudentId('');
                        setLeaveSessionId(selectedSessionId || '');
                        setLeaveReason('');
                        setShowCreateLeaveModal(true);
                      }}
                      style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                    >
                      <span className="material-symbols-outlined" slot="icon">add</span>
                      <span>
                        {isStudent
                          ? (lang === 'vi' ? 'Xin nghỉ phép' : 'Request Leave')
                          : (lang === 'vi' ? 'Tạo đơn nghỉ học' : 'Add Leave Request')}
                      </span>
                    </MdFilledButton>
                  </div>

                  {loadingLeaveRequests ? (
                    <FullPageLoader label={lang === 'vi' ? 'Đang tải đơn xin nghỉ...' : 'Loading leave requests...'} />
                  ) : leaveRequests.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-[var(--app-border)] rounded-2xl text-[var(--app-text-secondary)] space-y-2">
                      <span className="material-symbols-outlined text-4xl">event_available</span>
                      <p className="md-typescale-body-medium">
                        {lang === 'vi' ? 'Chưa có đơn xin nghỉ phép nào.' : 'No leave requests submitted.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {leaveRequests.map((req) => {
                        const statusBadge = {
                          PENDING: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20',
                          APPROVED: 'bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20',
                          REJECTED: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20',
                        }[req.status];

                        const statusText = {
                          PENDING: lang === 'vi' ? 'Chờ duyệt' : 'Pending',
                          APPROVED: lang === 'vi' ? 'Đã duyệt' : 'Approved',
                          REJECTED: lang === 'vi' ? 'Từ chối' : 'Rejected',
                        }[req.status];

                        return (
                          <div
                            key={req.id}
                            className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-2"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="space-y-0.5">
                                <div className="flex items-center space-x-2">
                                  <span className="font-bold text-sm text-[var(--app-text-primary)]">
                                    {req.student_name || req.student_email}
                                  </span>
                                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadge}`}>
                                    {statusText}
                                  </span>
                                </div>
                                <p className="text-xs text-[var(--app-text-secondary)]">
                                  {lang === 'vi' ? 'Buổi học: ' : 'Session: '}
                                  <span className="font-semibold text-[var(--app-text-primary)]">
                                    {req.class_sessions?.title || (lang === 'vi' ? 'Buổi học' : 'Session')} ({formatDate(req.class_sessions?.session_date)})
                                  </span>
                                  {req.created_at && (
                                    <span className="ml-2 text-[11px] text-[var(--app-text-secondary)]">
                                      • {formatDateTime(req.created_at)}
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center space-x-1">
                                {!isStudent && req.status === 'PENDING' && (
                                  <>
                                    <MdFilledButton
                                      onClick={() => handleReviewLeaveRequest(req.id, 'APPROVED')}
                                      style={{ backgroundColor: '#10b981', color: '#ffffff' }}
                                    >
                                      <span className="material-symbols-outlined" slot="icon">check</span>
                                      <span>{lang === 'vi' ? 'Duyệt' : 'Approve'}</span>
                                    </MdFilledButton>
                                    <MdTextButton
                                      onClick={() => handleReviewLeaveRequest(req.id, 'REJECTED')}
                                    >
                                      <span className="material-symbols-outlined text-red-500" slot="icon">close</span>
                                      <span className="text-red-500">{lang === 'vi' ? 'Từ chối' : 'Reject'}</span>
                                    </MdTextButton>
                                  </>
                                )}

                                {(!isStudent || req.status === 'PENDING') && (
                                  <MdIconButton
                                    onClick={() => openEditLeaveRequestModal(req)}
                                    title={lang === 'vi' ? 'Chỉnh sửa đơn' : 'Edit request'}
                                  >
                                    <span className="material-symbols-outlined text-sm">edit</span>
                                  </MdIconButton>
                                )}

                                {(!isStudent || req.status === 'PENDING') && (
                                  <MdIconButton
                                    onClick={() => setDeleteLeaveConfirm(req)}
                                    title={lang === 'vi' ? 'Xoá đơn' : 'Delete request'}
                                  >
                                    <span className="material-symbols-outlined text-sm text-red-500">delete</span>
                                  </MdIconButton>
                                )}
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container)] text-xs text-[var(--app-text-primary)]">
                              <span className="font-semibold">{lang === 'vi' ? 'Lý do: ' : 'Reason: '}</span>
                              {req.reason}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: TUITION CONFIGURATION (Teacher Only - Per Student Rate) */}
              {activeTab === 3 && !isStudent && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[var(--app-border)]">
                    <div>
                      <h5 className="md-typescale-title-medium font-bold text-[var(--app-title)]">
                        {lang === 'vi' ? 'Học phí từng học sinh' : 'Individual Student Rates'}
                      </h5>
                      <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                        {lang === 'vi' ? 'Mỗi học sinh có mức học phí riêng cho từng buổi học.' : 'Each student has their own tuition rate per session.'}
                      </p>
                    </div>
                    {tuitionStudents.length > 0 && (
                      <MdFilledButton
                        onClick={handleSaveTuition}
                        disabled={isSavingTuition}
                        style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                      >
                        <span className="material-symbols-outlined" slot="icon">save</span>
                        <span>{isSavingTuition ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...') : (lang === 'vi' ? 'Lưu học phí' : 'Save Rates')}</span>
                      </MdFilledButton>
                    )}
                  </div>

                  {/* Student Custom Fees Table */}
                  <div className="space-y-3">

                    {loadingTuition ? (
                      <FullPageLoader label={lang === 'vi' ? 'Đang tải học phí...' : 'Loading tuition fees...'} />
                    ) : tuitionStudents.length === 0 ? (
                      <div className="p-8 rounded-2xl border border-dashed border-[var(--app-border)] bg-[var(--app-card-bg)] text-center space-y-2">
                        <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">school</span>
                        <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Chưa có học sinh nào trong lớp học này.' : 'No students found in this class.'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {tuitionStudents.map((std, idx) => {
                          const stdCurrency = std.currency || 'VND';
                          const isVND = stdCurrency === 'VND';
                          const formattedAccrued = std.totalTuition !== undefined
                            ? (isVND ? std.totalTuition.toLocaleString('vi-VN') : std.totalTuition.toLocaleString('en-US'))
                            : '0';

                          return (
                            <div
                              key={std.student_id || idx}
                              className={`p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] flex flex-col md:flex-row md:items-center justify-between gap-4 md-elevation-1 ${
                                activeCurrencyIndex === idx ? 'relative z-20' : 'relative z-0'
                              }`}
                            >
                              <div className="flex items-center space-x-3 min-w-0 flex-1">
                                {std.avatar_url ? (
                                  <img
                                    src={std.avatar_url}
                                    alt={std.student_name}
                                    className="w-10 h-10 rounded-full object-cover ring-1 ring-[var(--app-border)] shrink-0"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-[var(--app-primary)]/10 text-[var(--app-primary)] flex items-center justify-center font-bold text-sm shrink-0">
                                    {std.student_name ? std.student_name.charAt(0).toUpperCase() : 'H'}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <h6 className="font-bold text-sm text-[var(--app-text-primary)] truncate">
                                    {std.student_name}
                                  </h6>
                                  <p className="text-xs text-[var(--app-text-secondary)] truncate">
                                    {std.student_email || '—'}
                                  </p>
                                  {std.totalTuition !== undefined && (
                                    <p className="text-xs font-semibold text-[var(--app-primary)] mt-1">
                                      {lang === 'vi'
                                        ? `Đã tích luỹ: ${formattedAccrued} ${stdCurrency} (${std.totalChargedSessions || 0} buổi)`
                                        : `Accrued: ${formattedAccrued} ${stdCurrency} (${std.totalChargedSessions || 0} sessions)`}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                                {/* MD3 Combobox: Filled Select appearance + Text Field input */}
                                <div
                                  className="relative w-full sm:w-56"
                                  ref={activeCurrencyIndex === idx ? currencyDropdownRef : null}
                                >
                                  <MdFilledTextField
                                    label={lang === 'vi' ? 'Loại tiền tệ' : 'Currency'}
                                    value={stdCurrency}
                                    onInput={(e: any) => {
                                      const val = e.target.value.toUpperCase();
                                      setCurrencySearch(val);
                                      setTuitionStudents((prev) =>
                                        prev.map((s, i) => (i === idx ? { ...s, currency: val } : s))
                                      );
                                      setActiveCurrencyIndex(idx);
                                    }}
                                    onFocus={() => {
                                      setActiveCurrencyIndex(idx);
                                      setCurrencySearch('');
                                    }}
                                    onClick={() => {
                                      setActiveCurrencyIndex(idx);
                                    }}
                                    className="w-full"
                                  >
                                    <span
                                      className={`material-symbols-outlined text-[var(--app-text-secondary)] text-xl cursor-pointer select-none transition-transform duration-200 ${
                                        activeCurrencyIndex === idx ? 'rotate-180' : ''
                                      }`}
                                      slot="trailing-icon"
                                      onClick={(e: any) => {
                                        e.stopPropagation();
                                        if (activeCurrencyIndex === idx) {
                                          setActiveCurrencyIndex(null);
                                        } else {
                                          setActiveCurrencyIndex(idx);
                                          setCurrencySearch('');
                                        }
                                      }}
                                    >
                                      arrow_drop_down
                                    </span>
                                  </MdFilledTextField>

                                  {/* MD3 Dropdown Menu (Matches MdFilledSelect options style exactly) */}
                                  {activeCurrencyIndex === idx && (
                                    <div
                                      className="absolute left-0 top-full mt-1 w-full min-w-[260px] sm:min-w-[280px] rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-2xl md-elevation-3 py-1.5 z-50 overflow-hidden max-h-60 overflow-y-auto"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {filteredCurrencies.length > 0 ? (
                                        filteredCurrencies.map((c) => {
                                          const isSelected = c.code === stdCurrency;
                                          return (
                                            <MdMenuItem
                                              key={c.code}
                                              selected={isSelected}
                                              onClick={() => {
                                                setTuitionStudents((prev) =>
                                                  prev.map((s, i) => (i === idx ? { ...s, currency: c.code } : s))
                                                );
                                                setActiveCurrencyIndex(null);
                                              }}
                                            >
                                              <div slot="headline" className="md-typescale-body-large font-bold text-[var(--app-text-primary)]">
                                                {c.code} {c.symbol ? `(${c.symbol})` : ''}
                                              </div>
                                              <div slot="supporting-text" className="md-typescale-body-small text-[var(--app-text-secondary)] truncate">
                                                {lang === 'vi' ? c.nameVi : c.nameEn}
                                              </div>
                                              {isSelected && (
                                                <span className="material-symbols-outlined text-[var(--app-primary)] text-sm" slot="end">
                                                  check
                                                </span>
                                              )}
                                            </MdMenuItem>
                                          );
                                        })
                                      ) : (
                                        <div className="py-3 px-4 text-center space-y-0.5">
                                          <p className="md-typescale-body-large text-[var(--app-text-primary)] font-bold">
                                            {stdCurrency}
                                          </p>
                                          <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                                            {lang === 'vi' ? `Dùng "${stdCurrency}" làm đơn vị tiền tệ` : `Use "${stdCurrency}" as currency`}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Fee per session for this student */}
                                <div className="w-full sm:w-48">
                                  <MdFilledTextField
                                    label={lang === 'vi' ? 'Học phí / buổi' : 'Fee / session'}
                                    type="number"
                                    value={String(std.fee_per_session ?? 0)}
                                    onInput={(e: any) => {
                                      const val = Number(e.target.value) || 0;
                                      setTuitionStudents((prev) =>
                                        prev.map((s, i) => {
                                          if (i !== idx) return s;
                                          const charged = s.totalChargedSessions !== undefined ? s.totalChargedSessions : 0;
                                          return {
                                            ...s,
                                            fee_per_session: val,
                                            has_custom_fee: true,
                                            totalTuition: charged * val,
                                          };
                                        })
                                      );
                                    }}
                                    className="w-full"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Save Action at bottom of student list */}
                        <div className="pt-2 flex justify-end">
                          <MdFilledButton
                            onClick={handleSaveTuition}
                            disabled={isSavingTuition}
                            style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                          >
                            <span className="material-symbols-outlined" slot="icon">save</span>
                            <span>{isSavingTuition ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...') : (lang === 'vi' ? 'Lưu tất cả học phí' : 'Save all tuition')}</span>
                          </MdFilledButton>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: EXPORT GOOGLE SHEET (Teacher Only) */}
              {activeTab === 4 && !isStudent && (
                <div className="space-y-5">
                  <div className="p-6 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-4">
                    <div className="flex items-center space-x-3 text-[var(--app-primary)]">
                      <span className="material-symbols-outlined text-3xl">table_chart</span>
                      <div>
                        <h5 className="md-typescale-title-medium font-bold text-[var(--app-title)]">
                          {lang === 'vi' ? 'Xuất dữ liệu Điểm danh & Học phí' : 'Export Attendance & Tuition'}
                        </h5>
                        <p className="text-xs text-[var(--app-text-secondary)]">
                          {lang === 'vi'
                            ? 'Tự động tạo Google Sheet chứa bảng điểm danh ma trận chi tiết và bảng tổng hợp học phí.'
                            : 'Generates a Google Sheet with attendance matrix and tuition summaries.'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-[var(--app-text-secondary)]">
                            {lang === 'vi' ? 'Từ ngày' : 'From Date'}
                          </label>
                          {exportFromDate && (
                            <button
                              type="button"
                              onClick={() => setExportFromDate(null)}
                              className="text-[11px] text-[var(--app-primary)] hover:underline font-semibold"
                            >
                              {lang === 'vi' ? 'Xoá lọc' : 'Clear'}
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setExportDatePickerTarget('from')}
                          className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-sm font-semibold text-left text-[var(--app-text-primary)] flex items-center justify-between"
                        >
                          <span>
                            {exportFromDate
                              ? formatDate(exportFromDate)
                              : lang === 'vi'
                              ? 'Tất cả từ đầu (bỏ trống)'
                              : 'All from beginning (empty)'}
                          </span>
                          <span className="material-symbols-outlined text-sm">calendar_today</span>
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-[var(--app-text-secondary)]">
                            {lang === 'vi' ? 'Đến ngày' : 'To Date'}
                          </label>
                          {exportToDate && (
                            <button
                              type="button"
                              onClick={() => setExportToDate(null)}
                              className="text-[11px] text-[var(--app-primary)] hover:underline font-semibold"
                            >
                              {lang === 'vi' ? 'Xoá lọc' : 'Clear'}
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setExportDatePickerTarget('to')}
                          className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-sm font-semibold text-left text-[var(--app-text-primary)] flex items-center justify-between"
                        >
                          <span>
                            {exportToDate
                              ? formatDate(exportToDate)
                              : lang === 'vi'
                              ? 'Tất cả đến hiện tại (bỏ trống)'
                              : 'All up to present (empty)'}
                          </span>
                          <span className="material-symbols-outlined text-sm">calendar_today</span>
                        </button>
                      </div>
                    </div>

                    <div className="pt-2">
                      <MdFilledButton
                        onClick={handleExportSheet}
                        disabled={isExporting}
                        style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                      >
                        <span className="material-symbols-outlined" slot="icon">file_download</span>
                        <span>{isExporting ? (lang === 'vi' ? 'Đang tạo Google Sheet...' : 'Exporting...') : (lang === 'vi' ? 'Tạo Google Sheet ngay' : 'Create Google Sheet')}</span>
                      </MdFilledButton>
                    </div>

                    {exportResultUrl && (
                      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 mt-4">
                        <div className="flex items-center space-x-2 text-emerald-700 dark:text-emerald-400">
                          <span className="material-symbols-outlined">check_circle</span>
                          <span className="text-xs font-bold">
                            {lang === 'vi' ? 'Google Sheet đã được tạo thành công!' : 'Google Sheet created successfully!'}
                          </span>
                        </div>
                        <MdFilledButton
                          onClick={() => window.open(exportResultUrl, '_blank')}
                          style={{ backgroundColor: '#10b981', color: '#ffffff' }}
                        >
                          <span className="material-symbols-outlined" slot="icon">open_in_new</span>
                          <span>{lang === 'vi' ? 'Mở Google Sheet' : 'Open Sheet'}</span>
                        </MdFilledButton>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div slot="actions" className="flex items-center space-x-2">
          <MdTextButton onClick={onClose}>
            {lang === 'vi' ? 'Đóng' : 'Close'}
          </MdTextButton>
        </div>
      </MdDialog>

      {/* MODAL: ADD SESSION */}
      {showAddSessionModal && (
        <MdDialog
          open={showAddSessionModal}
          onClose={() => setShowAddSessionModal(false)}
          zIndex={120}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-[var(--app-primary)]">add_circle</span>
            <span>{lang === 'vi' ? 'Thêm buổi học mới' : 'Add New Session'}</span>
          </div>

          <div slot="content" className="space-y-4 py-2">
            <div>
              <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1">
                {lang === 'vi' ? 'Ngày học' : 'Session Date'} *
              </label>
              <button
                type="button"
                onClick={() => setAddSessionDatePickerOpen(true)}
                className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-sm font-semibold text-left text-[var(--app-text-primary)] flex items-center justify-between hover:border-[var(--app-title)]/40 transition-colors"
              >
                <span>
                  {addSessionDate
                    ? formatDate(addSessionDate)
                    : lang === 'vi'
                    ? 'Chọn ngày học'
                    : 'Select session date'}
                </span>
                <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">calendar_today</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1">
                  {lang === 'vi' ? 'Giờ bắt đầu' : 'Start Time'}
                </label>
                <button
                  type="button"
                  onClick={() => setAddStartTimePickerOpen(true)}
                  className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-sm font-semibold text-left text-[var(--app-text-primary)] flex items-center justify-between hover:border-[var(--app-title)]/40 transition-colors"
                >
                  <span className="font-mono text-base font-bold text-[var(--app-text-primary)]">{addStartTime}</span>
                  <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">schedule</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1">
                  {lang === 'vi' ? 'Giờ kết thúc' : 'End Time'}
                </label>
                <button
                  type="button"
                  onClick={() => setAddEndTimePickerOpen(true)}
                  className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-sm font-semibold text-left text-[var(--app-text-primary)] flex items-center justify-between hover:border-[var(--app-title)]/40 transition-colors"
                >
                  <span className="font-mono text-base font-bold text-[var(--app-text-primary)]">{addEndTime}</span>
                  <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">schedule</span>
                </button>
              </div>
            </div>

            <MdFilledTextField
              label={lang === 'vi' ? 'Tiêu đề buổi học (mặc định [Tên lớp] - [Section])' : 'Session Title'}
              value={addCustomTitle}
              onInput={(e: any) => setAddCustomTitle(e.target.value)}
              className="w-full"
            />

            <MdFilledTextField
              label={lang === 'vi' ? 'Ghi chú nội dung buổi học' : 'Session Notes'}
              value={addNotes}
              onInput={(e: any) => setAddNotes(e.target.value)}
              className="w-full"
              type="textarea"
              rows={2}
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setShowAddSessionModal(false)}>
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton
              onClick={handleAddSession}
              disabled={isSubmittingSession}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">check</span>
              <span>{isSubmittingSession ? (lang === 'vi' ? 'Đang thêm...' : 'Adding...') : (lang === 'vi' ? 'Thêm & Đồng bộ Calendar' : 'Add & Sync Calendar')}</span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* DATE PICKER MODAL FOR ADD SESSION (PORTALED TO BODY WITH Z-INDEX 200) */}
      {mounted && addSessionDatePickerOpen && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          style={{ zIndex: 200 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddSessionDatePickerOpen(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <MdDatePicker
              value={addSessionDate}
              onChange={(val) => {
                setAddSessionDate(val);
                setAddSessionDatePickerOpen(false);
              }}
              onClose={() => setAddSessionDatePickerOpen(false)}
              title={lang === 'vi' ? 'Chọn ngày học' : 'Select session date'}
              lang={lang}
            />
          </div>
        </div>,
        document.body
      )}

      {/* TIME PICKER MODAL FOR START TIME (PORTALED TO BODY WITH Z-INDEX 200) */}
      {mounted && addStartTimePickerOpen && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          style={{ zIndex: 200 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddStartTimePickerOpen(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <MdTimePicker
              value={parseTimeString(addStartTime)}
              onChange={(val) => {
                if (val) {
                  setAddStartTime(`${String(val.hours).padStart(2, '0')}:${String(val.minutes).padStart(2, '0')}`);
                }
                setAddStartTimePickerOpen(false);
              }}
              onClose={() => setAddStartTimePickerOpen(false)}
              title={lang === 'vi' ? 'Chọn giờ bắt đầu' : 'Select start time'}
              lang={lang}
            />
          </div>
        </div>,
        document.body
      )}

      {/* TIME PICKER MODAL FOR END TIME (PORTALED TO BODY WITH Z-INDEX 200) */}
      {mounted && addEndTimePickerOpen && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          style={{ zIndex: 200 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddEndTimePickerOpen(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <MdTimePicker
              value={parseTimeString(addEndTime)}
              onChange={(val) => {
                if (val) {
                  setAddEndTime(`${String(val.hours).padStart(2, '0')}:${String(val.minutes).padStart(2, '0')}`);
                }
                setAddEndTimePickerOpen(false);
              }}
              onClose={() => setAddEndTimePickerOpen(false)}
              title={lang === 'vi' ? 'Chọn giờ kết thúc' : 'Select end time'}
              lang={lang}
            />
          </div>
        </div>,
        document.body
      )}

      {/* DATE PICKER MODAL FOR EXPORT (PORTALED TO BODY WITH Z-INDEX 200) */}
      {mounted && exportDatePickerTarget && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          style={{ zIndex: 200 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setExportDatePickerTarget(null);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <MdDatePicker
              value={exportDatePickerTarget === 'from' ? exportFromDate : exportToDate}
              onChange={(val) => {
                if (exportDatePickerTarget === 'from') setExportFromDate(val);
                else setExportToDate(val);
                setExportDatePickerTarget(null);
              }}
              onClose={() => setExportDatePickerTarget(null)}
              title={exportDatePickerTarget === 'from' ? (lang === 'vi' ? 'Chọn ngày bắt đầu' : 'Select from date') : (lang === 'vi' ? 'Chọn ngày kết thúc' : 'Select to date')}
              lang={lang}
            />
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: ABSENCE REASON PROMPT */}
      {Boolean(reasonModalStudentId) && (
        <MdDialog
          open={Boolean(reasonModalStudentId)}
          onClose={() => setReasonModalStudentId(null)}
          zIndex={120}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-amber-500">edit_note</span>
            <span>{lang === 'vi' ? 'Lý do vắng (Tùy chọn)' : 'Absence Reason (Optional)'}</span>
          </div>

          <div slot="content" className="py-2">
            <MdFilledTextField
              label={lang === 'vi' ? 'Nhập lý do vắng (tùy chọn)' : 'Enter absence reason (optional)'}
              value={tempReasonText}
              onInput={(e: any) => setTempReasonText(e.target.value)}
              className="w-full"
              type="textarea"
              rows={3}
              autoFocus
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setReasonModalStudentId(null)}>
              {lang === 'vi' ? 'Bỏ qua' : 'Skip'}
            </MdTextButton>
            <MdFilledButton
              onClick={handleSaveReason}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">check</span>
              <span>{lang === 'vi' ? 'Lưu lý do' : 'Save Reason'}</span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* MODAL: CREATE LEAVE REQUEST (STUDENT OR TEACHER) */}
      {showCreateLeaveModal && (
        <MdDialog
          open={showCreateLeaveModal}
          onClose={() => setShowCreateLeaveModal(false)}
          zIndex={120}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-[var(--app-primary)]">edit_calendar</span>
            <span>
              {isStudent
                ? (lang === 'vi' ? 'Gửi đơn xin nghỉ phép' : 'Submit Leave Request')
                : (lang === 'vi' ? 'Tạo đơn nghỉ học cho học sinh' : 'Add Leave Request for Student')}
            </span>
          </div>

          <div slot="content" className="space-y-4 py-2 min-w-[280px] sm:min-w-[420px]">
            {!isStudent && (
              <div>
                <MdFilledSelect
                  label={lang === 'vi' ? 'Chọn học sinh nghỉ học' : 'Select Student'}
                  value={leaveStudentId}
                  onChange={(e: any) => setLeaveStudentId(e.target.value)}
                  style={{ width: '100%' }}
                  required
                >
                  <span className="material-symbols-outlined" slot="leading-icon">
                    person
                  </span>
                  <MdSelectOption value="">
                    <div slot="headline">{lang === 'vi' ? '— Chọn học sinh —' : '— Select student —'}</div>
                  </MdSelectOption>
                  {(tuitionStudents.length > 0
                    ? tuitionStudents
                    : attendanceRecords.map((r) => ({
                        student_id: r.student_id,
                        student_name: r.student_name,
                        student_email: r.student_email,
                      }))
                  ).map((std) => (
                    <MdSelectOption key={std.student_id} value={std.student_id} selected={leaveStudentId === std.student_id}>
                      <div slot="headline">{std.student_name || std.student_email}</div>
                    </MdSelectOption>
                  ))}
                </MdFilledSelect>
              </div>
            )}

            <div>
              <MdFilledSelect
                label={lang === 'vi' ? 'Chọn buổi học xin nghỉ' : 'Select Session'}
                value={leaveSessionId}
                onChange={(e: any) => setLeaveSessionId(e.target.value)}
                style={{ width: '100%' }}
                required
              >
                <span className="material-symbols-outlined" slot="leading-icon">
                  event_repeat
                </span>
                <MdSelectOption value="">
                  <div slot="headline">{lang === 'vi' ? '— Chọn buổi học —' : '— Select session —'}</div>
                </MdSelectOption>
                {sessions
                  .filter((s) => s.status !== 'CANCELLED')
                  .map((s) => (
                    <MdSelectOption key={s.id} value={s.id} selected={leaveSessionId === s.id}>
                      <div slot="headline">
                        {lang === 'vi' ? `Buổi #${s.session_number}: ${s.title}` : `Session #${s.session_number}: ${s.title}`}
                      </div>
                      <div slot="supporting-text">
                        {formatDate(s.session_date)} ({formatTime(s.start_time)} - {formatTime(s.end_time)})
                      </div>
                    </MdSelectOption>
                  ))}
              </MdFilledSelect>
            </div>

            <MdFilledTextField
              label={lang === 'vi' ? 'Lý do xin nghỉ' : 'Reason for leave'}
              value={leaveReason}
              onInput={(e: any) => setLeaveReason(e.target.value)}
              className="w-full"
              type="textarea"
              rows={3}
              required
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setShowCreateLeaveModal(false)}>
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton
              onClick={handleSubmitLeaveRequest}
              disabled={isSubmittingLeave || (!isStudent && !leaveStudentId) || !leaveSessionId || !leaveReason.trim()}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">
                {!isStudent ? 'check' : 'send'}
              </span>
              <span>
                {isSubmittingLeave
                  ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...')
                  : (!isStudent
                    ? (lang === 'vi' ? 'Tạo & Duyệt đơn' : 'Create & Approve')
                    : (lang === 'vi' ? 'Gửi đơn' : 'Submit Request'))}
              </span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* MODAL: EDIT LEAVE REQUEST */}
      {editingLeaveRequest && (
        <MdDialog
          open={Boolean(editingLeaveRequest)}
          onClose={() => setEditingLeaveRequest(null)}
          zIndex={130}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-[var(--app-primary)]">edit_calendar</span>
            <span>{lang === 'vi' ? 'Chỉnh sửa đơn xin nghỉ phép' : 'Edit Leave Request'}</span>
          </div>

          <div slot="content" className="space-y-4 py-2 min-w-[280px] sm:min-w-[420px]">
            <div>
              <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1">
                {lang === 'vi' ? 'Học sinh' : 'Student'}
              </label>
              <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container)] text-sm font-semibold text-[var(--app-text-primary)]">
                {editingLeaveRequest.student_name || editingLeaveRequest.student_email}
              </div>
            </div>

            {!isStudent && (
              <div>
                <MdFilledSelect
                  label={lang === 'vi' ? 'Trạng thái đơn' : 'Status'}
                  value={editLeaveStatus}
                  onChange={(e: any) => setEditLeaveStatus(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <MdSelectOption value="PENDING" selected={editLeaveStatus === 'PENDING'}>
                    <div slot="headline">{lang === 'vi' ? 'Chờ duyệt' : 'Pending'}</div>
                  </MdSelectOption>
                  <MdSelectOption value="APPROVED" selected={editLeaveStatus === 'APPROVED'}>
                    <div slot="headline">{lang === 'vi' ? 'Đã duyệt (Vắng có phép)' : 'Approved (Excused)'}</div>
                  </MdSelectOption>
                  <MdSelectOption value="REJECTED" selected={editLeaveStatus === 'REJECTED'}>
                    <div slot="headline">{lang === 'vi' ? 'Từ chối' : 'Rejected'}</div>
                  </MdSelectOption>
                </MdFilledSelect>
              </div>
            )}

            <div>
              <MdFilledSelect
                label={lang === 'vi' ? 'Chọn buổi học xin nghỉ' : 'Select Session'}
                value={editLeaveSessionId}
                onChange={(e: any) => setEditLeaveSessionId(e.target.value)}
                style={{ width: '100%' }}
                required
              >
                <span className="material-symbols-outlined" slot="leading-icon">
                  event_repeat
                </span>
                {sessions
                  .filter((s) => s.status !== 'CANCELLED')
                  .map((s) => (
                    <MdSelectOption key={s.id} value={s.id} selected={editLeaveSessionId === s.id}>
                      <div slot="headline">
                        {lang === 'vi' ? `Buổi #${s.session_number}: ${s.title}` : `Session #${s.session_number}: ${s.title}`}
                      </div>
                      <div slot="supporting-text">
                        {formatDate(s.session_date)} ({formatTime(s.start_time)} - {formatTime(s.end_time)})
                      </div>
                    </MdSelectOption>
                  ))}
              </MdFilledSelect>
            </div>

            <MdFilledTextField
              label={lang === 'vi' ? 'Lý do xin nghỉ' : 'Reason for leave'}
              value={editLeaveReason}
              onInput={(e: any) => setEditLeaveReason(e.target.value)}
              className="w-full"
              type="textarea"
              rows={3}
              required
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setEditingLeaveRequest(null)}>
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton
              onClick={handleSaveEditLeaveRequest}
              disabled={isSavingEditLeave || !editLeaveSessionId || !editLeaveReason.trim()}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">save</span>
              <span>
                {isSavingEditLeave
                  ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...')
                  : (lang === 'vi' ? 'Lưu thay đổi' : 'Save Changes')}
              </span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* MODAL: CONFIRM DELETE LEAVE REQUEST */}
      {deleteLeaveConfirm && (
        <MdDialog
          open={Boolean(deleteLeaveConfirm)}
          onClose={() => setDeleteLeaveConfirm(null)}
          zIndex={130}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-red-500">warning</span>
            <span>{lang === 'vi' ? 'Xoá đơn xin nghỉ phép' : 'Delete Leave Request'}</span>
          </div>
          <div slot="content" className="py-2 text-sm text-[var(--app-text-primary)] space-y-2">
            <p>
              {lang === 'vi'
                ? `Bạn có chắc chắn muốn xoá đơn xin nghỉ phép của ${deleteLeaveConfirm.student_name || deleteLeaveConfirm.student_email}?`
                : `Are you sure you want to delete the leave request for ${deleteLeaveConfirm.student_name || deleteLeaveConfirm.student_email}?`}
            </p>
            <p className="text-xs text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Lưu ý: Nếu đơn đã được duyệt trước đó, trạng thái điểm danh của buổi học tương ứng sẽ được tự động hoàn tác về Chưa đánh dấu.'
                : 'Note: If this request was approved, the attendance record for the session will be automatically reverted to Unmarked.'}
            </p>
          </div>
          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setDeleteLeaveConfirm(null)}>
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton
              onClick={handleDeleteLeaveRequest}
              disabled={isDeletingLeave}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">delete</span>
              <span>
                {isDeletingLeave
                  ? (lang === 'vi' ? 'Đang xoá...' : 'Deleting...')
                  : (lang === 'vi' ? 'Xoá đơn' : 'Delete')}
              </span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* MD3 CONFIRM DELETE SESSION DIALOG */}
      {deleteSessionConfirm && (
        <MdDialog
          open={Boolean(deleteSessionConfirm)}
          onClose={() => setDeleteSessionConfirm(null)}
          zIndex={130}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-red-500">warning</span>
            <span>{lang === 'vi' ? 'Xoá buổi học' : 'Delete Session'}</span>
          </div>
          <div slot="content" className="py-2 text-sm text-[var(--app-text-primary)]">
            {lang === 'vi'
              ? `Bạn có chắc chắn muốn xoá buổi học "${deleteSessionConfirm.title}" (${formatDate(deleteSessionConfirm.session_date)})? Sự kiện trên Google Calendar cũng sẽ được xoá.`
              : `Are you sure you want to delete session "${deleteSessionConfirm.title}" (${formatDate(deleteSessionConfirm.session_date)})? The Google Calendar event will also be deleted.`}
          </div>
          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setDeleteSessionConfirm(null)}>
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton
              onClick={() => {
                const sId = deleteSessionConfirm.id;
                setDeleteSessionConfirm(null);
                executeDeleteSession(sId);
              }}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              <span className="material-symbols-outlined" slot="icon">delete</span>
              <span>{lang === 'vi' ? 'Xoá' : 'Delete'}</span>
            </MdFilledButton>
          </div>
        </MdDialog>
      )}
    </>
  );
}
