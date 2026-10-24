'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { isLightColor } from '@/lib/color';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdFilledTextField,
  MdCircularProgress,
  MdDivider,
  MdMenuItem,
  MdDialog,
  MdFilledSelect,
  MdSelectOption,
} from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import MdContainedLoading from '@/components/md3/MdContainedLoading';

interface TemplateTopic {
  id: string;
  template_course_id: string;
  name: string;
  order_index: number;
  created_at: string;
}

interface TemplateActivity {
  id: string;
  template_course_id: string;
  template_topic_id: string | null;
  title: string;
  description: string;
  work_type: 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL';
  max_points: number;
  grade_category_name?: string | null;
  due_days_offset: number;
  session_number?: number;
  mod_type?: string | null;
  content_payload?: any;
  order_index: number;
  created_at: string;
}

interface TemplateCourse {
  id: string;
  title: string;
  code?: string | null;
  section?: string | null;
  description_heading?: string | null;
  description?: string | null;
  theme_color?: string | null;
  grade_categories?: Array<{ name: string; weight: number }>;
  created_by?: string | null;
  is_public?: boolean;
  created_at: string;
  updated_at: string;
  created_by_user?: {
    id: string;
    name: string;
    email: string;
    avatar_url?: string | null;
  } | null;
  template_topics?: TemplateTopic[];
  template_activities?: TemplateActivity[];
}

const DEPLOY_LEVEL_PRESETS = ['A1', 'A2', 'B1', 'B2', 'C1', 'Sơ cấp', 'Trung cấp', 'Cao cấp'];

const COLOR_PRESETS = [
  '#ab2124', // Brand Red
  '#ffc000', // Brand Yellow
  '#1967d2', // Google Classroom Blue
  '#1e8e3e', // Google Classroom Green
  '#e37400', // Google Classroom Orange
  '#8430ce', // Purple
  '#007b83', // Teal
  '#b06000', // Amber
  '#d93025', // Carmine
  '#5f6368', // Slate Gray
];

const TEMPLATE_TAB_INDEX_TO_NAME: Record<number, string> = {
  0: 'stream',
  1: 'classwork',
  2: 'settings',
};

const TEMPLATE_TAB_NAME_TO_INDEX: Record<string, number> = {
  stream: 0,
  classwork: 1,
  settings: 2,
};

function TemplateClassesContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const routeTemplateId = (params?.id as string) || searchParams.get('id') || searchParams.get('templateId') || null;

  const updateUrl = useCallback((updates: Record<string, string | null>) => {
    if (typeof window === 'undefined') return;
    const currentParams = new URLSearchParams(window.location.search);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === undefined) {
        currentParams.delete(key);
      } else {
        currentParams.set(key, val);
      }
    });
    const basePath = routeTemplateId ? `/template-classes/${routeTemplateId}` : window.location.pathname;
    const queryString = currentParams.toString();
    const nextUrl = queryString ? `${basePath}?${queryString}` : basePath;
    window.history.replaceState(null, '', nextUrl);
  }, [routeTemplateId]);
  const {
    authStatus,
    loadingAuth,
    t,
    lang,
    isDark,
    loadCourses,
    setSelectedCourse,
    setCourseLevel,
    showSnackbar,
  } = useApp();

  const [templateCourses, setTemplateCourses] = useState<TemplateCourse[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateCourse | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  // Active Tab inside Template Workspace: 0 = Stream, 1 = Classwork, 2 = Settings
  const [activeTabIndex, setActiveTabIndex] = useState<number>(1);

  // Filters inside Classwork Tab
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('ALL');
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showTopicFilterMenu, setShowTopicFilterMenu] = useState(false);
  const [showTypeFilterMenu, setShowTypeFilterMenu] = useState(false);
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [expandedActivities, setExpandedActivities] = useState<Set<string>>(new Set());

  // Sync template from URL route or query param
  useEffect(() => {
    if (routeTemplateId) {
      if (selectedTemplate?.id !== routeTemplateId) {
        const found = templateCourses.find((c) => c.id === routeTemplateId);
        if (found) {
          setSelectedTemplate(found);
        } else if (!loadingTemplates) {
          fetch(`/api/templates/courses/${routeTemplateId}`)
            .then((res) => res.json())
            .then((data) => {
              if (data.template) setSelectedTemplate(data.template);
            })
            .catch((err) => console.warn('Failed to load template from route:', err));
        }
      }
    } else if (!params?.id && selectedTemplate) {
      setSelectedTemplate(null);
    }
  }, [routeTemplateId, templateCourses, loadingTemplates, selectedTemplate, params?.id]);

  // Sync tab & filters from URL search params
  useEffect(() => {
    if (!selectedTemplate) return;

    // Tab
    const tabName = searchParams.get('tab');
    if (tabName && TEMPLATE_TAB_NAME_TO_INDEX[tabName] !== undefined) {
      const idx = TEMPLATE_TAB_NAME_TO_INDEX[tabName];
      if (activeTabIndex !== idx) {
        setActiveTabIndex(idx);
      }
    }

    // Topic filter
    const topicParam = searchParams.get('topic');
    if (topicParam) {
      setSelectedTopicFilter(topicParam);
    }

    // Type filter
    const typeParam = searchParams.get('type');
    if (typeParam) {
      setSelectedTypeFilter(typeParam);
    }
  }, [searchParams, selectedTemplate]);

  // Create Template Course Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [tmplTitle, setTmplTitle] = useState('');
  const [tmplCode, setTmplCode] = useState('');
  const [tmplSection, setTmplSection] = useState('');
  const [tmplDescription, setTmplDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Deploy Configuration Modal State
  const [deployModal, setDeployModal] = useState<{
    isOpen: boolean;
    step: 'CUSTOMIZE' | 'ACCEPT_AND_CONFIG';
    template: TemplateCourse | null;
    name: string;
    section: string;
    level: string;
    room: string;
    description: string;
    createdCourse: any | null;
  }>({
    isOpen: false,
    step: 'CUSTOMIZE',
    template: null,
    name: '',
    section: '',
    level: 'A1',
    room: '',
    description: '',
    createdCourse: null,
  });
  const [isDeploying, setIsDeploying] = useState(false);

  // Topic Modal State (Create & Edit)
  const [topicModal, setTopicModal] = useState<{
    isOpen: boolean;
    isEdit: boolean;
    topicId: string | null;
    name: string;
  }>({
    isOpen: false,
    isEdit: false,
    topicId: null,
    name: '',
  });

  // Activity Modal State (Create & Edit)
  const [activityModal, setActivityModal] = useState<{
    isOpen: boolean;
    isEdit: boolean;
    activityId: string | null;
    workType: 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL';
    title: string;
    description: string;
    maxPoints: number;
    gradeCategoryName: string;
    templateTopicId: string | null;
    dueDaysOffset: number;
    sessionNumber: number;
  }>({
    isOpen: false,
    isEdit: false,
    activityId: null,
    workType: 'ASSIGNMENT',
    title: '',
    description: '',
    maxPoints: 100,
    gradeCategoryName: '',
    templateTopicId: null,
    dueDaysOffset: 1,
    sessionNumber: 1,
  });

  // Settings Tab State
  const [settingsTitle, setSettingsTitle] = useState('');
  const [settingsSection, setSettingsSection] = useState('');
  const [settingsCode, setSettingsCode] = useState('');
  const [settingsHeading, setSettingsHeading] = useState('');
  const [settingsDescription, setSettingsDescription] = useState('');
  const [settingsThemeColor, setSettingsThemeColor] = useState('#ab2124');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Confirmation Dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Close menus on outside click
  useEffect(() => {
    function handleDocClick() {
      setShowCreateMenu(false);
      setShowTopicFilterMenu(false);
      setShowTypeFilterMenu(false);
      setOpenMenuKey(null);
    }
    window.addEventListener('click', handleDocClick);
    return () => window.removeEventListener('click', handleDocClick);
  }, []);

  // Load template courses on authenticated
  useEffect(() => {
    if (authStatus.authenticated) {
      loadTemplateCourses();
    }
  }, [authStatus.authenticated]);

  // Sync settings inputs when selectedTemplate changes
  useEffect(() => {
    if (selectedTemplate) {
      setSettingsTitle(selectedTemplate.title || '');
      setSettingsSection(selectedTemplate.section || '');
      setSettingsCode(selectedTemplate.code || '');
      setSettingsHeading(selectedTemplate.description_heading || '');
      setSettingsDescription(selectedTemplate.description || '');
      setSettingsThemeColor(selectedTemplate.theme_color || '#ab2124');
    }
  }, [selectedTemplate]);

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

  // Open Template Course Workspace
  async function handleOpenTemplateWorkspace(tmpl: TemplateCourse) {
    setSelectedTemplate(tmpl);
    setLoadingWorkspace(true);
    setActiveTabIndex(1); // Default to Classwork tab
    router.push(`/template-classes/${tmpl.id}?tab=classwork`);
    try {
      const res = await fetch(`/api/templates/courses/${tmpl.id}`);
      const data = await res.json();
      if (res.ok && data.template) {
        setSelectedTemplate(data.template);
      }
    } catch (err) {
      console.warn('Failed to refresh template workspace:', err);
    } finally {
      setLoadingWorkspace(false);
    }
  }

  function handleBackToTemplates() {
    setSelectedTemplate(null);
    router.push('/template-classes');
  }

  function handleTabChange(idx: number) {
    setActiveTabIndex(idx);
    const tabName = TEMPLATE_TAB_INDEX_TO_NAME[idx] || 'classwork';
    updateUrl({ tab: tabName });
  }

  function handleTopicFilterChange(topicId: string) {
    setSelectedTopicFilter(topicId);
    updateUrl({ topic: topicId === 'ALL' ? null : topicId });
  }

  function handleTypeFilterChange(type: string) {
    setSelectedTypeFilter(type);
    updateUrl({ type: type === 'ALL' ? null : type });
  }

  // Refresh current template workspace details
  async function refreshWorkspace(courseId: string) {
    try {
      const res = await fetch(`/api/templates/courses/${courseId}`);
      const data = await res.json();
      if (res.ok && data.template) {
        setSelectedTemplate(data.template);
        // Also update list in background
        setTemplateCourses((prev) =>
          prev.map((c) => (c.id === courseId ? data.template : c))
        );
      }
    } catch (err) {
      console.warn('Failed to refresh template:', err);
    }
  }

  // CREATE TEMPLATE COURSE
  async function handleCreateTemplate(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const titleTrimmed = tmplTitle.trim();
    if (!titleTrimmed) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng nhập tên khóa học mẫu' : 'Please enter a template class title',
        'error'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/templates/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titleTrimmed,
          code: tmplCode.trim() || undefined,
          section: tmplSection.trim() || undefined,
          description: tmplDescription.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create template');

      setShowCreateModal(false);
      setTmplTitle('');
      setTmplCode('');
      setTmplSection('');
      setTmplDescription('');
      showSnackbar(
        lang === 'vi' ? 'Đã tạo khóa học mẫu thành công!' : 'Template created successfully!',
        'success'
      );
      await loadTemplateCourses();
      if (data.template) {
        handleOpenTemplateWorkspace(data.template);
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  // SAVE SETTINGS - Optimistic UI
  async function handleSaveSettings(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedTemplate) return;

    const titleTrimmed = settingsTitle.trim();
    if (!titleTrimmed) {
      showSnackbar(
        lang === 'vi' ? 'Tên khóa học mẫu không được để trống' : 'Title cannot be empty',
        'error'
      );
      return;
    }

    const prevTemplate = selectedTemplate;
    const prevList = [...templateCourses];

    const optimisticUpdatedTemplate: TemplateCourse = {
      ...selectedTemplate,
      title: titleTrimmed,
      section: settingsSection.trim() || null,
      code: settingsCode.trim() || null,
      description_heading: settingsHeading.trim() || null,
      description: settingsDescription.trim() || null,
      theme_color: settingsThemeColor,
    };

    // 1. OPTIMISTIC UPDATE: update local state immediately
    setSelectedTemplate(optimisticUpdatedTemplate);
    setTemplateCourses((prev) =>
      prev.map((c) => (c.id === selectedTemplate.id ? optimisticUpdatedTemplate : c))
    );

    try {
      const res = await fetch(`/api/templates/courses/${selectedTemplate.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titleTrimmed,
          section: settingsSection.trim() || null,
          code: settingsCode.trim() || null,
          description_heading: settingsHeading.trim() || null,
          description: settingsDescription.trim() || null,
          theme_color: settingsThemeColor,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings');

      if (data.template) {
        setSelectedTemplate(data.template);
        setTemplateCourses((prev) =>
          prev.map((c) => (c.id === data.template.id ? data.template : c))
        );
      }
      showSnackbar(
        lang === 'vi' ? 'Đã lưu cài đặt khóa học mẫu!' : 'Template settings saved!',
        'success'
      );
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setSelectedTemplate(prevTemplate);
      setTemplateCourses(prevList);
      showSnackbar(err.message, 'error');
    }
  }

  // DELETE TEMPLATE COURSE - Optimistic UI
  function confirmDeleteTemplateCourse() {
    if (!selectedTemplate) return;
    setConfirmDialog({
      open: true,
      title: lang === 'vi' ? 'Xóa khóa học mẫu' : 'Delete Template Course',
      message:
        lang === 'vi'
          ? `Bạn có chắc chắn muốn xóa khóa học mẫu "${selectedTemplate.title}"? Toàn bộ chủ đề và hoạt động sẽ bị xóa khỏi Supabase.`
          : `Are you sure you want to delete template course "${selectedTemplate.title}"? All topics and activities will be permanently removed.`,
      onConfirm: async () => {
        const targetId = selectedTemplate.id;
        const prevTemplate = selectedTemplate;
        const prevList = [...templateCourses];

        // 1. OPTIMISTIC UPDATE: clear selection, remove from list and close dialog immediately
        setSelectedTemplate(null);
        setTemplateCourses((prev) => prev.filter((c) => c.id !== targetId));
        setConfirmDialog({ open: false, title: '', message: '', onConfirm: () => {} });

        try {
          const res = await fetch(`/api/templates/courses/${targetId}`, {
            method: 'DELETE',
          });
          if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Failed to delete template');
          }
          showSnackbar(
            lang === 'vi' ? 'Đã xóa khóa học mẫu thành công' : 'Template course deleted',
            'success'
          );
        } catch (err: any) {
          // 2. ROLLBACK ON ERROR
          setSelectedTemplate(prevTemplate);
          setTemplateCourses(prevList);
          showSnackbar(err.message, 'error');
        }
      },
    });
  }

  // TOPIC ACTIONS
  function openCreateTopicModal() {
    setTopicModal({
      isOpen: true,
      isEdit: false,
      topicId: null,
      name: '',
    });
  }

  function openEditTopicModal(topic: TemplateTopic) {
    setTopicModal({
      isOpen: true,
      isEdit: true,
      topicId: topic.id,
      name: topic.name || '',
    });
  }

  async function handleSaveTopic(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedTemplate) return;
    const nameTrimmed = topicModal.name.trim();
    if (!nameTrimmed) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập tên chủ đề' : 'Please enter topic name', 'error');
      return;
    }

    const prevTemplate = selectedTemplate;
    const isEdit = topicModal.isEdit;
    const targetTopicId = topicModal.topicId;
    const tempId = `temp-tp-${Date.now()}`;

    // 1. OPTIMISTIC UPDATE: update/create in selectedTemplate immediately and close modal
    if (isEdit && targetTopicId) {
      setSelectedTemplate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          template_topics: (prev.template_topics || []).map((tp) =>
            tp.id === targetTopicId ? { ...tp, name: nameTrimmed } : tp
          ),
        };
      });
    } else {
      const optimisticTopic: TemplateTopic = {
        id: tempId,
        template_course_id: selectedTemplate.id,
        name: nameTrimmed,
        order_index: (selectedTemplate.template_topics?.length || 0) + 1,
        created_at: new Date().toISOString(),
      };
      setSelectedTemplate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          template_topics: [...(prev.template_topics || []), optimisticTopic],
        };
      });
    }

    setTopicModal((prev) => ({ ...prev, isOpen: false }));

    try {
      if (isEdit && targetTopicId) {
        const res = await fetch(
          `/api/templates/courses/${selectedTemplate.id}/topics/${targetTopicId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: nameTrimmed }),
          }
        );
        if (!res.ok) throw new Error('Failed to update topic');
        showSnackbar(lang === 'vi' ? 'Đã cập nhật chủ đề!' : 'Topic updated!', 'success');
      } else {
        const res = await fetch(`/api/templates/courses/${selectedTemplate.id}/topics`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: nameTrimmed }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create topic');
        if (data.topic?.id) {
          setSelectedTemplate((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              template_topics: (prev.template_topics || []).map((tp) =>
                tp.id === tempId ? { ...tp, id: data.topic.id } : tp
              ),
            };
          });
        }
        showSnackbar(lang === 'vi' ? 'Đã tạo chủ đề mới!' : 'Topic created!', 'success');
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setSelectedTemplate(prevTemplate);
      showSnackbar(err.message, 'error');
    }
  }

  function confirmDeleteTopic(topic: TemplateTopic) {
    if (!selectedTemplate) return;
    setConfirmDialog({
      open: true,
      title: lang === 'vi' ? 'Xóa chủ đề mẫu' : 'Delete Topic',
      message:
        lang === 'vi'
          ? `Bạn có chắc chắn muốn xóa chủ đề "${topic.name}"? Các hoạt động trong chủ đề này sẽ được chuyển sang mục Chưa phân loại.`
          : `Are you sure you want to delete topic "${topic.name}"? Activities inside will become unassigned.`,
      onConfirm: async () => {
        const prevTemplate = selectedTemplate;

        // 1. OPTIMISTIC UPDATE: remove topic and unassign activities immediately
        setSelectedTemplate((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            template_topics: (prev.template_topics || []).filter((tp) => tp.id !== topic.id),
            template_activities: (prev.template_activities || []).map((act) =>
              act.template_topic_id === topic.id ? { ...act, template_topic_id: null } : act
            ),
          };
        });
        setConfirmDialog({ open: false, title: '', message: '', onConfirm: () => {} });

        try {
          const res = await fetch(
            `/api/templates/courses/${selectedTemplate.id}/topics/${topic.id}`,
            { method: 'DELETE' }
          );
          if (!res.ok) throw new Error('Failed to delete topic');
          showSnackbar(lang === 'vi' ? 'Đã xóa chủ đề' : 'Topic deleted', 'success');
        } catch (err: any) {
          // 2. ROLLBACK ON ERROR
          setSelectedTemplate(prevTemplate);
          showSnackbar(err.message, 'error');
        }
      },
    });
  }

  // ACTIVITY ACTIONS
  function openCreateActivityModal(workType: 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL', defaultTopicId?: string) {
    setActivityModal({
      isOpen: true,
      isEdit: false,
      activityId: null,
      workType,
      title: '',
      description: '',
      maxPoints: workType === 'MATERIAL' ? 0 : 100,
      gradeCategoryName: '',
      templateTopicId: defaultTopicId || (selectedTopicFilter !== 'ALL' && selectedTopicFilter !== 'NO_TOPIC' ? selectedTopicFilter : null),
      dueDaysOffset: 1,
      sessionNumber: 1,
    });
  }

  function openEditActivityModal(act: TemplateActivity) {
    const sNum = act.session_number ?? act.due_days_offset ?? 1;
    setActivityModal({
      isOpen: true,
      isEdit: true,
      activityId: act.id,
      workType: act.work_type,
      title: act.title,
      description: act.description || '',
      maxPoints: act.max_points || 0,
      gradeCategoryName: act.grade_category_name || '',
      templateTopicId: act.template_topic_id || null,
      dueDaysOffset: sNum,
      sessionNumber: sNum,
    });
  }

  async function handleSaveActivity(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedTemplate) return;
    const titleTrimmed = activityModal.title.trim();
    if (!titleTrimmed) {
      showSnackbar(
        lang === 'vi' ? 'Tiêu đề hoạt động không được để trống' : 'Title cannot be empty',
        'error'
      );
      return;
    }

    const sNum = Math.max(1, activityModal.sessionNumber || activityModal.dueDaysOffset || 1);
    const categoryName = activityModal.workType === 'MATERIAL' ? null : (activityModal.gradeCategoryName || null);
    const prevTemplate = selectedTemplate;
    const isEdit = activityModal.isEdit;
    const targetActivityId = activityModal.activityId;
    const tempId = `temp-act-${Date.now()}`;

    // 1. OPTIMISTIC UPDATE: update/create activity immediately and close modal
    if (isEdit && targetActivityId) {
      setSelectedTemplate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          template_activities: (prev.template_activities || []).map((act) =>
            act.id === targetActivityId
              ? {
                  ...act,
                  title: titleTrimmed,
                  description: activityModal.description,
                  work_type: activityModal.workType,
                  max_points: activityModal.workType === 'MATERIAL' ? 0 : activityModal.maxPoints,
                  grade_category_name: categoryName,
                  template_topic_id: activityModal.templateTopicId || null,
                  due_days_offset: sNum,
                  session_number: sNum,
                }
              : act
          ),
        };
      });
    } else {
      const optimisticActivity: TemplateActivity = {
        id: tempId,
        template_course_id: selectedTemplate.id,
        title: titleTrimmed,
        description: activityModal.description,
        work_type: activityModal.workType,
        max_points: activityModal.workType === 'MATERIAL' ? 0 : activityModal.maxPoints,
        grade_category_name: categoryName,
        template_topic_id: activityModal.templateTopicId || null,
        due_days_offset: sNum,
        session_number: sNum,
        order_index: (selectedTemplate.template_activities?.length || 0) + 1,
        created_at: new Date().toISOString(),
      };
      setSelectedTemplate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          template_activities: [...(prev.template_activities || []), optimisticActivity],
        };
      });
    }

    setActivityModal((prev) => ({ ...prev, isOpen: false }));

    try {
      if (isEdit && targetActivityId) {
        const res = await fetch(
          `/api/templates/courses/${selectedTemplate.id}/activities/${targetActivityId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: titleTrimmed,
              description: activityModal.description,
              work_type: activityModal.workType,
              max_points: activityModal.workType === 'MATERIAL' ? 0 : activityModal.maxPoints,
              grade_category_name: categoryName,
              template_topic_id: activityModal.templateTopicId || null,
              due_days_offset: sNum,
              session_number: sNum,
            }),
          }
        );
        if (!res.ok) throw new Error('Failed to update activity');
        showSnackbar(lang === 'vi' ? 'Đã cập nhật hoạt động!' : 'Activity updated!', 'success');
      } else {
        const res = await fetch(
          `/api/templates/courses/${selectedTemplate.id}/activities`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: titleTrimmed,
              description: activityModal.description,
              work_type: activityModal.workType,
              max_points: activityModal.workType === 'MATERIAL' ? 0 : activityModal.maxPoints,
              grade_category_name: categoryName,
              template_topic_id: activityModal.templateTopicId || null,
              due_days_offset: sNum,
              session_number: sNum,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create activity');
        if (data.activity?.id) {
          setSelectedTemplate((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              template_activities: (prev.template_activities || []).map((act) =>
                act.id === tempId ? { ...act, id: data.activity.id } : act
              ),
            };
          });
        }
        showSnackbar(lang === 'vi' ? 'Đã tạo hoạt động mới!' : 'Activity created!', 'success');
      }
    } catch (err: any) {
      // 2. ROLLBACK ON ERROR
      setSelectedTemplate(prevTemplate);
      showSnackbar(err.message, 'error');
    }
  }

  function confirmDeleteActivity(act: TemplateActivity) {
    if (!selectedTemplate) return;
    setConfirmDialog({
      open: true,
      title: lang === 'vi' ? 'Xóa hoạt động mẫu' : 'Delete Activity',
      message:
        lang === 'vi'
          ? `Bạn có chắc chắn muốn xóa hoạt động "${act.title}" khỏi khóa học mẫu?`
          : `Are you sure you want to delete activity "${act.title}"?`,
      onConfirm: async () => {
        const prevTemplate = selectedTemplate;

        // 1. OPTIMISTIC UPDATE: remove activity immediately and close dialog
        setSelectedTemplate((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            template_activities: (prev.template_activities || []).filter((a) => a.id !== act.id),
          };
        });
        setConfirmDialog({ open: false, title: '', message: '', onConfirm: () => {} });

        try {
          const res = await fetch(
            `/api/templates/courses/${selectedTemplate.id}/activities/${act.id}`,
            { method: 'DELETE' }
          );
          if (!res.ok) throw new Error('Failed to delete activity');
          showSnackbar(lang === 'vi' ? 'Đã xóa hoạt động' : 'Activity deleted', 'success');
        } catch (err: any) {
          // 2. ROLLBACK ON ERROR
          setSelectedTemplate(prevTemplate);
          showSnackbar(err.message, 'error');
        }
      },
    });
  }

  // DEPLOY MODAL ACTIONS
  function openDeployModal(tmpl: TemplateCourse) {
    setDeployModal({
      isOpen: true,
      step: 'CUSTOMIZE',
      template: tmpl,
      name: tmpl.title || '',
      section: tmpl.section || '',
      level: tmpl.code || 'A1',
      room: '',
      description: tmpl.description || '',
      createdCourse: null,
    });
  }

  // Step 2: Start Deploy - creates course, then guides user to accept in Google Classroom
  async function handleStartDeploy() {
    if (!deployModal.template) return;
    const templateId = deployModal.template.id;
    const tmpl = deployModal.template;

    setIsDeploying(true);
    try {
      const res = await fetch('/api/templates/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'CREATE_COURSE',
          templateId,
          name: deployModal.name.trim() || tmpl.title,
          section: deployModal.section.trim(),
          level: deployModal.level.trim(),
          room: deployModal.room.trim(),
          description: deployModal.description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to deploy template');

      if (data.course?.id && deployModal.level) {
        setCourseLevel(data.course.id, deployModal.level.trim());
      }

      // Step 3: Transition to ACCEPT_AND_CONFIG so user can accept the course on Google Classroom
      setDeployModal((prev) => ({
        ...prev,
        step: 'ACCEPT_AND_CONFIG',
        createdCourse: data.course,
      }));
      setIsDeploying(false);
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      setIsDeploying(false);
    }
  }

  // Step 4: Create draft activities after grade categories step
  async function handleCreateDraftActivities() {
    if (!deployModal.template || !deployModal.createdCourse?.id) return;
    const templateId = deployModal.template.id;
    const courseId = deployModal.createdCourse.id;

    setIsDeploying(true);
    try {
      const res = await fetch('/api/templates/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'CREATE_ACTIVITIES',
          templateId,
          courseId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create activities');

      setSelectedCourse(deployModal.createdCourse);
      showSnackbar(
        lang === 'vi'
          ? 'Đã triển khai khóa học và tạo các hoạt động bản nháp thành công!'
          : 'Course deployed and draft activities created successfully!',
        'success'
      );
      setDeployModal((prev) => ({ ...prev, isOpen: false }));
      await loadCourses();
      router.push('/classes');
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsDeploying(false);
    }
  }

  // Toggle activity accordion expand
  function toggleActivityExpand(actId: string) {
    setExpandedActivities((prev) => {
      const next = new Set(prev);
      if (next.has(actId)) next.delete(actId);
      else next.add(actId);
      return next;
    });
  }

  // Filtered topics and activities
  const topics = useMemo(() => {
    return selectedTemplate?.template_topics || [];
  }, [selectedTemplate]);

  const allActivities = useMemo(() => {
    return selectedTemplate?.template_activities || [];
  }, [selectedTemplate]);

  const filteredActivities = useMemo(() => {
    return allActivities.filter((act) => {
      if (selectedTypeFilter !== 'ALL' && act.work_type !== selectedTypeFilter) {
        return false;
      }
      return true;
    });
  }, [allActivities, selectedTypeFilter]);

  const unassignedActivities = useMemo(() => {
    const knownTopicIds = new Set(topics.map((tp) => tp.id));
    return filteredActivities.filter(
      (act) => !act.template_topic_id || !knownTopicIds.has(act.template_topic_id)
    );
  }, [filteredActivities, topics]);

  const activeThemeColor = selectedTemplate?.theme_color || (isDark ? '#ffc000' : '#ab2124');
  const isLightBanner = isLightColor(activeThemeColor);
  const bannerTextColor = isLightBanner ? '#000000' : '#ffffff';

  if (loadingAuth) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang tải thông tin...' : 'Loading...'} />;
  }

  if (!authStatus.authenticated) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto my-auto py-20">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4 shadow-sm">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <h2 className="text-xl font-bold mb-2">{t.signInWithGoogle}</h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6">
          {lang === 'vi'
            ? 'Vui lòng đăng nhập để xem và quản lý danh sách khóa học mẫu.'
            : 'Please sign in to view and manage template classes.'}
        </p>
        <Link href="/api/auth/google" className="no-underline">
          <MdFilledButton>
            <span className="material-symbols-outlined" slot="icon">login</span>
            <span>{t.signInWithGoogle}</span>
          </MdFilledButton>
        </Link>
      </div>
    );
  }

  if (authStatus.user?.role === 'student') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto my-auto py-20">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4 shadow-sm">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <h2 className="md-typescale-title-large font-bold mb-2">{t.teacherOnlyFeature}</h2>
        <p className="md-typescale-body-small text-[var(--app-text-secondary)] mb-6">
          {lang === 'vi'
            ? 'Trang Khóa học mẫu chỉ dành riêng cho tài khoản Giáo viên.'
            : 'Template Classes page is restricted to Teacher accounts.'}
        </p>
        <Link href="/classes" className="no-underline">
          <MdFilledButton>
            <span className="material-symbols-outlined" slot="icon">arrow_back</span>
            <span>{t.allClasses}</span>
          </MdFilledButton>
        </Link>
      </div>
    );
  }

  // ==========================================
  // RENDER ACTIVITY CARD COMPONENT
  // ==========================================
  function renderActivityCard(act: TemplateActivity) {
    const isExpanded = expandedActivities.has(act.id);
    const isMaterial = act.work_type === 'MATERIAL';
    const isQuiz = act.work_type === 'QUIZ';
    const isQuestion = act.work_type === 'QUESTION';

    const iconName = isMaterial ? 'bookmark' : isQuiz ? 'quiz' : isQuestion ? 'help' : 'assignment';
    const iconColor = isMaterial ? '#1e8e3e' : isQuiz ? '#8430ce' : isQuestion ? '#e37400' : '#1a73e8';
    const iconBg = isMaterial
      ? 'rgba(30, 142, 62, 0.12)'
      : isQuiz
      ? 'rgba(132, 48, 206, 0.12)'
      : isQuestion
      ? 'rgba(227, 116, 0, 0.12)'
      : 'rgba(26, 115, 232, 0.12)';

    return (
      <div
        key={act.id}
        className="border border-[var(--app-border)] bg-[var(--app-card-bg)] rounded-2xl hover:border-[var(--app-title)]/40 transition-all overflow-hidden"
      >
        <div
          className="p-3.5 sm:p-4 flex items-center justify-between cursor-pointer hover:bg-[var(--md-sys-color-surface-container)]/40 transition-colors"
          onClick={() => toggleActivityExpand(act.id)}
        >
          <div className="flex items-center space-x-3.5 min-w-0 flex-1">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: iconBg, color: iconColor }}
            >
              <span className="material-symbols-outlined text-xl">{iconName}</span>
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-sm text-[var(--app-text-primary)] truncate">
                {act.title}
              </h4>
              <p className="text-xs text-[var(--app-text-secondary)] truncate mt-0.5">
                {act.description || (lang === 'vi' ? 'Không có mô tả' : 'No description')}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0 ml-3">
            {act.grade_category_name && (
              <span className="hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--app-primary)]/10 text-[var(--app-primary)] border border-[var(--app-primary)]/20">
                {act.grade_category_name}
              </span>
            )}
            <span className="hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] border border-[var(--app-border)]">
              {lang === 'vi' ? `Buổi học #${act.session_number ?? act.due_days_offset ?? 1}` : `Session #${act.session_number ?? act.due_days_offset ?? 1}`}
            </span>
            {!isMaterial && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)]">
                {act.max_points ? `${act.max_points} đ` : (lang === 'vi' ? 'Không chấm điểm' : 'Ungraded')}
              </span>
            )}

            {/* 3-dots Menu */}
            <div className="relative">
              <MdIconButton
                onClick={(e: any) => {
                  e.stopPropagation();
                  setOpenMenuKey(openMenuKey === `act-${act.id}` ? null : `act-${act.id}`);
                }}
              >
                <span className="material-symbols-outlined text-lg">more_vert</span>
              </MdIconButton>

              {openMenuKey === `act-${act.id}` && (
                <div
                  className="absolute right-0 mt-1 w-40 bg-[var(--app-card-bg)] rounded-xl border border-[var(--app-border)] py-1 shadow-lg z-50 md-elevation-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MdMenuItem
                    onClick={() => {
                      setOpenMenuKey(null);
                      openEditActivityModal(act);
                    }}
                  >
                    <span className="material-symbols-outlined text-sm" slot="start">edit</span>
                    <div slot="headline" className="text-xs">{lang === 'vi' ? 'Chỉnh sửa' : 'Edit'}</div>
                  </MdMenuItem>
                  <MdMenuItem
                    onClick={() => {
                      setOpenMenuKey(null);
                      confirmDeleteActivity(act);
                    }}
                  >
                    <span className="material-symbols-outlined text-sm text-red-500" slot="start">delete</span>
                    <div slot="headline" className="text-xs text-red-500">{lang === 'vi' ? 'Xóa' : 'Delete'}</div>
                  </MdMenuItem>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Expanded Description Accordion */}
        {isExpanded && (
          <div className="p-4 pt-3 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-lowest)] space-y-3">
            <div>
              <p className="text-xs uppercase font-bold tracking-wider text-[var(--app-text-secondary)] mb-1">
                {lang === 'vi' ? 'Hướng dẫn & Chi tiết hoạt động' : 'Activity Instructions'}
              </p>
              <p className="text-sm text-[var(--app-text-primary)] whitespace-pre-wrap">
                {act.description || (lang === 'vi' ? 'Chưa có nội dung mô tả hoặc hướng dẫn.' : 'No description provided.')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-[var(--app-text-secondary)] border-t border-[var(--app-border)]/50">
              {act.grade_category_name && (
                <div className="flex items-center space-x-1.5 text-[var(--app-primary)] font-medium">
                  <span className="material-symbols-outlined text-sm">category</span>
                  <span>{act.grade_category_name}</span>
                </div>
              )}
              <div className="flex items-center space-x-1.5">
                <span className="material-symbols-outlined text-sm">event_repeat</span>
                <span>{lang === 'vi' ? `Mở vào buổi học thứ ${act.session_number ?? act.due_days_offset ?? 1} (Điểm danh)` : `Opens on session #${act.session_number ?? act.due_days_offset ?? 1}`}</span>
              </div>
              {!isMaterial && (
                <div className="flex items-center space-x-1.5">
                  <span className="material-symbols-outlined text-sm">grade</span>
                  <span>{lang === 'vi' ? `Thang điểm: ${act.max_points} điểm` : `Max points: ${act.max_points}`}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW A: TEMPLATE COURSES GRID
  // ==========================================
  if (!selectedTemplate) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
        {/* Unified Page Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">layers</span>
              <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
                {t.templateClassesTitle}
              </h1>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <MdFilledButton onClick={() => setShowCreateModal(true)}>
              <span className="material-symbols-outlined" slot="icon">add</span>
              <span>{t.createTemplateCourse}</span>
            </MdFilledButton>
          </div>
        </div>

        {/* Templates List */}
        {loadingTemplates ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[320px] rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] animate-pulse md-elevation-1" />
            ))}
          </div>
        ) : templateCourses.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center max-w-md mx-auto space-y-3 md-elevation-1">
            <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] opacity-40 block mx-auto">dashboard_customize</span>
            <h3 className="md-typescale-title-medium font-bold text-[var(--app-title)]">{t.noTemplatesFound}</h3>
            <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
              {t.templateClassesSubtitle}
            </p>
            <div className="pt-2">
              <MdFilledButton onClick={() => setShowCreateModal(true)}>
                <span className="material-symbols-outlined" slot="icon">add</span>
                <span>{t.createTemplateCourse}</span>
              </MdFilledButton>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {templateCourses.map((tmpl) => {
              const topicCount = tmpl.template_topics?.length || 0;
              const actCount = tmpl.template_activities?.length || 0;
              const cardColor = tmpl.theme_color || (isDark ? '#ffc000' : '#ab2124');
              const isLight = isLightColor(cardColor);
              const textColor = isLight ? '#000000' : '#ffffff';
              const creatorAvatar = tmpl.created_by_user?.avatar_url || authStatus.user?.picture || null;
              const creatorName = tmpl.created_by_user?.name || authStatus.user?.name || 'Teacher';

              return (
                <div
                  key={tmpl.id}
                  onClick={() => handleOpenTemplateWorkspace(tmpl)}
                  className="group rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] md-elevation-1 hover:md-elevation-3 hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between h-[320px] cursor-pointer"
                >
                  {/* Card Top Banner - Exact Anatomy Matching Classes Header */}
                  <div
                    className="h-[128px] p-5 relative transition-colors flex flex-col justify-between"
                    style={{ backgroundColor: cardColor, color: textColor }}
                  >
                    <div className="pr-12">
                      <h3 className="md-typescale-title-medium font-bold line-clamp-2" style={{ color: textColor }}>
                        {tmpl.title}
                      </h3>
                      <p className="md-typescale-body-small truncate mt-1" style={{ color: textColor, opacity: 0.85 }}>
                        {[tmpl.section, tmpl.code, tmpl.description_heading].filter(Boolean).join(' • ') || (lang === 'vi' ? 'Tiếng Việt' : 'Vietnamese')}
                      </p>
                    </div>

                    {/* Creator Avatar overlapping banner */}
                    <div className="absolute right-4 -bottom-6">
                      {creatorAvatar ? (
                        <img
                          src={creatorAvatar}
                          alt={creatorName}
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
                          creatorAvatar ? 'hidden' : ''
                        }`}
                      >
                        {creatorName.charAt(0) || 'T'}
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 pt-8 flex-1 flex flex-col justify-between overflow-hidden">
                    <div className="space-y-2 md-typescale-body-small text-[var(--app-text-secondary)]">
                      <div className="flex items-center space-x-2">
                        <span className="material-symbols-outlined text-base">topic</span>
                        <span className="truncate">
                          {topicCount} {lang === 'vi' ? 'chủ đề' : 'topics'} • {actCount} {lang === 'vi' ? 'hoạt động' : 'activities'}
                        </span>
                      </div>
                      {tmpl.code ? (
                        <div className="flex items-center space-x-2 font-mono text-xs">
                          <span className="material-symbols-outlined text-base">pin</span>
                          <span className="truncate">Code: <strong>{tmpl.code}</strong></span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2 opacity-60">
                          <span className="material-symbols-outlined text-base">class</span>
                          <span className="truncate">{lang === 'vi' ? 'Khóa học mẫu' : 'Template Class'}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div
                    className="h-14 px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="md-typescale-label-small text-[var(--app-text-secondary)] font-medium">
                      {topicCount} {lang === 'vi' ? 'chủ đề' : 'topics'}
                    </span>
                    <MdFilledButton
                      onClick={() => openDeployModal(tmpl)}
                    >
                      <span className="material-symbols-outlined" slot="icon">rocket_launch</span>
                      <span>Deploy</span>
                    </MdFilledButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODAL 1: CREATE TEMPLATE COURSE */}
        <MdDialog
          open={showCreateModal}
          onClose={() => {
            if (!isSubmitting) setShowCreateModal(false);
          }}
        >
          <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
            <span className="material-symbols-outlined text-[var(--app-primary)]">add_circle</span>
            <span>{t.createTemplateCourse}</span>
          </div>

          <div slot="content" className="py-2 space-y-4 min-w-[280px] sm:min-w-[420px]">
            <form onSubmit={handleCreateTemplate} id="create-tmpl-form" className="space-y-4">
              <MdFilledTextField
                label={lang === 'vi' ? 'Tên khóa học mẫu' : 'Template course title'}
                value={tmplTitle}
                onInput={(e: any) => setTmplTitle(e.target.value)}
                className="w-full block"
                required
                disabled={isSubmitting}
                autoFocus
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MdFilledTextField
                  label={lang === 'vi' ? 'Mã mẫu (vd: VWR-A1)' : 'Template code'}
                  value={tmplCode}
                  onInput={(e: any) => setTmplCode(e.target.value)}
                  className="w-full block"
                  disabled={isSubmitting}
                />
                <MdFilledTextField
                  label={lang === 'vi' ? 'Thời lượng / Phần (vd: 10 Tuần)' : 'Section'}
                  value={tmplSection}
                  onInput={(e: any) => setTmplSection(e.target.value)}
                  className="w-full block"
                  disabled={isSubmitting}
                />
              </div>
              <MdFilledTextField
                label={lang === 'vi' ? 'Mô tả tóm tắt' : 'Description'}
                value={tmplDescription}
                onInput={(e: any) => setTmplDescription(e.target.value)}
                className="w-full block"
                type="textarea"
                rows={3}
                disabled={isSubmitting}
              />
            </form>
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setShowCreateModal(false)} disabled={isSubmitting}>
              {t.cancel}
            </MdTextButton>
            <MdFilledButton
              onClick={handleCreateTemplate}
              disabled={isSubmitting || !tmplTitle.trim()}
              style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
            >
              {isSubmitting ? (
                <>
                  <MdCircularProgress indeterminate className="w-4 h-4 mr-2" />
                  {lang === 'vi' ? 'Đang tạo...' : 'Creating...'}
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined" slot="icon">check</span>
                  {lang === 'vi' ? 'Tạo khóa học mẫu' : 'Create Template'}
                </>
              )}
            </MdFilledButton>
          </div>
        </MdDialog>

        {/* MODAL 2: DEPLOY MODAL (DIRECT FROM LIST & WORKSPACE) */}
        <MdDialog
          open={deployModal.isOpen}
          onClose={() => {
            if (!isDeploying) {
              if (deployModal.step === 'ACCEPT_AND_CONFIG') {
                loadCourses();
              }
              setDeployModal((prev) => ({ ...prev, isOpen: false }));
            }
          }}
        >
          {deployModal.step === 'CUSTOMIZE' ? (
            <>
              <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
                <span className="material-symbols-outlined text-[var(--app-primary)]">rocket_launch</span>
                <span>{lang === 'vi' ? 'Triển khai lên Google Classroom' : 'Deploy to Google Classroom'}</span>
              </div>

              <div slot="content" className="py-2 space-y-4 min-w-[280px] sm:min-w-[420px]">
                <p className="text-xs text-[var(--app-text-secondary)]">
                  {lang === 'vi'
                    ? 'Hệ thống sẽ tự động tạo một lớp học mới trên Google Classroom và dựng toàn bộ chủ đề, bài tập dưới dạng bản nháp.'
                    : 'This will create a new Google Classroom course and instantiate topics and activities as drafts.'}
                </p>

                <div className="space-y-4">
                  <MdFilledTextField
                    label={lang === 'vi' ? 'Tên lớp học' : 'Course Name'}
                    value={deployModal.name}
                    onInput={(e: any) => setDeployModal({ ...deployModal, name: e.target.value })}
                    className="w-full block"
                    required
                    disabled={isDeploying}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MdFilledTextField
                      label={lang === 'vi' ? 'Phần / Ca học' : 'Section'}
                      value={deployModal.section}
                      onInput={(e: any) => setDeployModal({ ...deployModal, section: e.target.value })}
                      className="w-full block"
                      disabled={isDeploying}
                    />
                    <MdFilledTextField
                      label={lang === 'vi' ? 'Phòng học' : 'Room'}
                      value={deployModal.room}
                      onInput={(e: any) => setDeployModal({ ...deployModal, room: e.target.value })}
                      className="w-full block"
                      disabled={isDeploying}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-2">
                      {lang === 'vi' ? 'Trình độ khóa học (Đề cương)' : 'Course Level'}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {DEPLOY_LEVEL_PRESETS.map((lvl) => (
                        <button
                          type="button"
                          key={lvl}
                          onClick={() => setDeployModal({ ...deployModal, level: lvl })}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-all border ${
                            deployModal.level === lvl
                              ? 'bg-[var(--app-primary)] text-[var(--md-sys-color-on-primary)] border-[var(--app-primary)]'
                              : 'bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container-high)]'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <MdFilledTextField
                    label={lang === 'vi' ? 'Mô tả khóa học' : 'Course Description'}
                    value={deployModal.description}
                    onInput={(e: any) => setDeployModal({ ...deployModal, description: e.target.value })}
                    className="w-full block"
                    type="textarea"
                    rows={2}
                    disabled={isDeploying}
                  />
                </div>
              </div>

              <div slot="actions" className="flex items-center space-x-2">
                <MdTextButton
                  onClick={() => setDeployModal((prev) => ({ ...prev, isOpen: false }))}
                  disabled={isDeploying}
                >
                  {t.cancel}
                </MdTextButton>
                <MdFilledButton
                  onClick={handleStartDeploy}
                  disabled={isDeploying || !deployModal.name.trim()}
                  style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                >
                  {isDeploying ? (
                    <>
                      <MdCircularProgress indeterminate className="w-4 h-4 mr-2" />
                      {lang === 'vi' ? 'Đang tạo lớp...' : 'Deploying...'}
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined" slot="icon">rocket_launch</span>
                      {lang === 'vi' ? 'Tạo khóa học' : 'Create Course'}
                    </>
                  )}
                </MdFilledButton>
              </div>
            </>
          ) : (
            <>
              <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
                <span className="material-symbols-outlined text-[var(--app-primary)]">task_alt</span>
                <span>{lang === 'vi' ? 'Đã tạo lớp học thành công' : 'Course Created Successfully'}</span>
              </div>

              <div slot="content" className="py-2 space-y-4 min-w-[280px] sm:min-w-[500px]">
                {/* Course created info banner */}
                <div className="p-3.5 rounded-xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                  <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">
                    <span className="material-symbols-outlined text-sm">check_circle</span>
                    <span>{lang === 'vi' ? 'Khóa học đã được tạo trên Google Classroom' : 'Course created in Google Classroom'}</span>
                  </div>
                  <p className="text-sm font-bold text-[var(--app-text-primary)]">
                    {deployModal.createdCourse?.name || deployModal.name}
                    {deployModal.createdCourse?.section ? ` - ${deployModal.createdCourse.section}` : (deployModal.section ? ` - ${deployModal.section}` : '')}
                  </p>
                </div>

                {/* Section 1: Accept course in Google Classroom */}
                <div className="p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-2.5">
                  <div className="flex items-start space-x-2.5">
                    <span className="material-symbols-outlined text-[var(--app-primary)] text-xl shrink-0 mt-0.5">how_to_reg</span>
                    <div>
                      <h4 className="text-xs font-bold text-[var(--app-text-primary)]">
                        {lang === 'vi' ? '1. Chấp nhận (Accept) lớp học trên Google Classroom' : '1. Accept Course in Google Classroom'}
                      </h4>
                      <p className="text-xs text-[var(--app-text-secondary)] mt-1 leading-relaxed">
                        {lang === 'vi'
                          ? 'Với tài khoản Google cá nhân (@gmail.com), Google Classroom mặc định tạo lớp ở trạng thái Nháp. Bạn cần mở Google Classroom và nhấn nút "Chấp nhận" (Accept) trên thẻ lớp học để kích hoạt.'
                          : 'For personal Google accounts, the course is created in Provisioned/Draft state. Please open Google Classroom and click "Accept" to activate it.'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-1">
                    <MdFilledButton
                      onClick={() => {
                        const link = deployModal.createdCourse?.alternateLink || `https://classroom.google.com/c/${deployModal.createdCourse?.id}`;
                        window.open(link, '_blank');
                      }}
                      className="w-full"
                      style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                    >
                      <span className="material-symbols-outlined text-sm" slot="icon">open_in_new</span>
                      <span>{lang === 'vi' ? 'Mở Google Classroom để Chấp nhận (Accept)' : 'Open Google Classroom to Accept'}</span>
                    </MdFilledButton>
                  </div>
                </div>

                {/* Section 2: Grade categories (if any) */}
                {(deployModal.template?.grade_categories || []).length > 0 && (
                  <div className="p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-2.5">
                    <div className="flex items-start space-x-2.5">
                      <span className="material-symbols-outlined text-[var(--app-primary)] text-xl shrink-0 mt-0.5">category</span>
                      <div>
                        <h4 className="text-xs font-bold text-[var(--app-text-primary)]">
                          {lang === 'vi' ? '2. Cấu hình Danh mục điểm (Tuỳ chọn)' : '2. Configure Grade Categories (Optional)'}
                        </h4>
                        <p className="text-xs text-[var(--app-text-secondary)] mt-1 leading-relaxed">
                          {lang === 'vi'
                            ? 'Google Classroom API không hỗ trợ tự động tạo Danh mục điểm. Bạn có thể cấu hình các danh mục điểm sau trong phần Cài đặt lớp học:'
                            : 'Google Classroom API cannot auto-create grade categories. You can configure the following categories in Settings:'}
                        </p>
                      </div>
                    </div>

                    {/* Grade Categories Table */}
                    <div className="overflow-hidden rounded-xl border border-[var(--app-border)]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)] font-semibold border-b border-[var(--app-border)]">
                          <tr>
                            <th className="px-3.5 py-2">{lang === 'vi' ? 'Tên danh mục điểm' : 'Category Name'}</th>
                            <th className="px-3.5 py-2 text-right">{lang === 'vi' ? 'Trọng số (%)' : 'Weight (%)'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--app-border)]">
                          {(deployModal.template?.grade_categories || []).map((cat, idx) => (
                            <tr key={idx} className="hover:bg-[var(--md-sys-color-surface-container)]/50 transition-colors">
                              <td className="px-3.5 py-1.5 font-medium text-[var(--app-text-primary)]">{cat.name}</td>
                              <td className="px-3.5 py-1.5 text-right font-semibold text-[var(--app-primary)]">
                                {cat.weight ? `${cat.weight}%` : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="pt-1">
                      <MdOutlinedButton
                        onClick={() => {
                          if (deployModal.createdCourse?.id) {
                            window.open(`https://classroom.google.com/c/${deployModal.createdCourse.id}/settings`, '_blank');
                          }
                        }}
                        className="w-full"
                      >
                        <span className="material-symbols-outlined text-sm" slot="icon">open_in_new</span>
                        <span>{lang === 'vi' ? 'Mở Cài đặt lớp học (Grade Categories)' : 'Open Course Settings'}</span>
                      </MdOutlinedButton>
                    </div>
                  </div>
                )}
              </div>

              <div slot="actions" className="flex items-center space-x-2">
                <MdTextButton
                  onClick={() => {
                    setDeployModal((prev) => ({ ...prev, isOpen: false }));
                    loadCourses();
                    router.push('/classes');
                  }}
                  disabled={isDeploying}
                >
                  {lang === 'vi' ? 'Để sau' : 'Later'}
                </MdTextButton>
                <MdFilledButton
                  onClick={handleCreateDraftActivities}
                  disabled={isDeploying}
                  style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                >
                  {isDeploying ? (
                    <>
                      <MdCircularProgress indeterminate className="w-4 h-4 mr-2" />
                      {lang === 'vi' ? 'Đang tạo bài tập...' : 'Creating activities...'}
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined" slot="icon">arrow_forward</span>
                      {lang === 'vi' ? 'Tiếp tục: Tạo hoạt động (Bản nháp)' : 'Continue: Create Activities (Draft)'}
                    </>
                  )}
                </MdFilledButton>
              </div>
            </>
          )}
        </MdDialog>
      </div>
    );
  }

  // ==========================================
  // VIEW B: TEMPLATE COURSE WORKSPACE
  // ==========================================
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Top Workspace Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--app-border)] mb-6">
        <div className="flex items-center space-x-3 min-w-0">
          <MdIconButton onClick={handleBackToTemplates} title={lang === 'vi' ? 'Quay lại danh sách' : 'Back to list'}>
            <span className="material-symbols-outlined">arrow_back</span>
          </MdIconButton>
          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">layers</span>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--app-title)] truncate">
                {selectedTemplate.title}
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shrink-0">
                {lang === 'vi' ? 'Khóa học mẫu' : 'Template'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <MdFilledButton onClick={() => openDeployModal(selectedTemplate)}>
            <span className="material-symbols-outlined" slot="icon">rocket_launch</span>
            <span>{lang === 'vi' ? 'Triển khai lên Classroom' : 'Deploy to Classroom'}</span>
          </MdFilledButton>
        </div>
      </div>

      {loadingWorkspace ? (
        <MdContainedLoading label={lang === 'vi' ? 'Đang tải dữ liệu khóa học mẫu...' : 'Loading template...'} />
      ) : (
        <div className="space-y-6">
          {/* Hero Banner */}
          <div
            className="p-6 sm:p-8 rounded-3xl relative transition-colors shadow-sm overflow-hidden"
            style={{ backgroundColor: activeThemeColor, color: bannerTextColor }}
          >
            <div className="pr-12 max-w-3xl">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: bannerTextColor }}>
                {selectedTemplate.title}
              </h1>
              <p className="mt-2 text-sm sm:text-base font-medium opacity-90" style={{ color: bannerTextColor }}>
                {[selectedTemplate.section, selectedTemplate.code, selectedTemplate.description_heading].filter(Boolean).join(' • ') || (lang === 'vi' ? 'Giáo trình mẫu' : 'Course Curriculum Template')}
              </p>
              {selectedTemplate.description && (
                <p className="mt-3 text-xs sm:text-sm line-clamp-2 opacity-80" style={{ color: bannerTextColor }}>
                  {selectedTemplate.description}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md"
                style={{
                  backgroundColor: isLightBanner ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.18)',
                  color: bannerTextColor,
                }}
              >
                {topics.length} {lang === 'vi' ? 'Chủ đề' : 'Topics'}
              </span>
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md"
                style={{
                  backgroundColor: isLightBanner ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.18)',
                  color: bannerTextColor,
                }}
              >
                {allActivities.length} {lang === 'vi' ? 'Hoạt động & Bài tập' : 'Activities'}
              </span>
            </div>
          </div>

          {/* MD3 Tabs Bar */}
          <div className="border-b border-[var(--app-border)]">
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => handleTabChange(1)}
                className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors ${
                  activeTabIndex === 1
                    ? 'border-[var(--app-primary)] text-[var(--app-primary)]'
                    : 'border-transparent text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
                }`}
              >
                <span className="material-symbols-outlined text-lg">assignment</span>
                <span>{t.tabClasswork}</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabChange(0)}
                className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors ${
                  activeTabIndex === 0
                    ? 'border-[var(--app-primary)] text-[var(--app-primary)]'
                    : 'border-transparent text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
                }`}
              >
                <span className="material-symbols-outlined text-lg">dashboard</span>
                <span>{t.tabStream}</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabChange(2)}
                className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors ${
                  activeTabIndex === 2
                    ? 'border-[var(--app-primary)] text-[var(--app-primary)]'
                    : 'border-transparent text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
                }`}
              >
                <span className="material-symbols-outlined text-lg">settings</span>
                <span>{t.tabSettings}</span>
              </button>
            </div>
          </div>

          {/* TAB CONTENTS */}
          <div className="pt-2">
            {/* ========================================== */}
            {/* TAB 1: CLASSWORK (CORE FEATURE) */}
            {/* ========================================== */}
            {activeTabIndex === 1 && (
              <div className="space-y-6">
                {/* Toolbar Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
                  {/* Create Button with Menu */}
                  <div className="relative inline-block">
                    <MdFilledButton
                      onClick={(e: any) => {
                        e.stopPropagation();
                        setShowCreateMenu(!showCreateMenu);
                      }}
                    >
                      <span className="material-symbols-outlined" slot="icon">add</span>
                      {lang === 'vi' ? 'Tạo' : 'Create'}
                    </MdFilledButton>

                    {showCreateMenu && (
                      <div
                        className="absolute left-0 mt-2 w-64 bg-[var(--app-card-bg)] rounded-2xl md-elevation-3 border border-[var(--app-border)] py-1.5 z-50 overflow-hidden shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MdMenuItem
                          onClick={() => {
                            setShowCreateMenu(false);
                            openCreateActivityModal('ASSIGNMENT');
                          }}
                        >
                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">assignment</span>
                          <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.assignment}</div>
                        </MdMenuItem>
                        <MdMenuItem
                          onClick={() => {
                            setShowCreateMenu(false);
                            openCreateActivityModal('QUIZ');
                          }}
                        >
                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">quiz</span>
                          <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.quizAssignment}</div>
                        </MdMenuItem>
                        <MdMenuItem
                          onClick={() => {
                            setShowCreateMenu(false);
                            openCreateActivityModal('QUESTION');
                          }}
                        >
                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">help</span>
                          <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.question}</div>
                        </MdMenuItem>
                        <MdMenuItem
                          onClick={() => {
                            setShowCreateMenu(false);
                            openCreateActivityModal('MATERIAL');
                          }}
                        >
                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">bookmark</span>
                          <div slot="headline" className="md-typescale-label-large text-[var(--app-text-primary)]">{t.material}</div>
                        </MdMenuItem>
                        <MdDivider />
                        <MdMenuItem
                          onClick={() => {
                            setShowCreateMenu(false);
                            openCreateTopicModal();
                          }}
                        >
                          <span className="material-symbols-outlined text-[var(--app-primary)]" slot="start">topic</span>
                          <div slot="headline" className="md-typescale-label-large font-bold text-[var(--app-primary)]">{t.topic}</div>
                        </MdMenuItem>
                      </div>
                    )}
                  </div>

                  {/* Filter Dropdowns */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Topic Filter */}
                    <div className="relative inline-block">
                      <MdOutlinedButton
                        onClick={(e: any) => {
                          e.stopPropagation();
                          setShowTopicFilterMenu(!showTopicFilterMenu);
                          setShowTypeFilterMenu(false);
                        }}
                      >
                        <span className="material-symbols-outlined" slot="icon">filter_list</span>
                        <span className="truncate">
                          {selectedTopicFilter === 'ALL'
                            ? (lang === 'vi' ? 'Tất cả chủ đề' : 'All topics')
                            : selectedTopicFilter === 'NO_TOPIC'
                            ? (lang === 'vi' ? 'Chưa phân loại' : 'Unassigned')
                            : topics.find((tp) => tp.id === selectedTopicFilter)?.name || ''}
                        </span>
                      </MdOutlinedButton>

                      {showTopicFilterMenu && (
                        <div
                          className="absolute right-0 sm:left-0 mt-2 w-64 bg-[var(--app-card-bg)] rounded-2xl md-elevation-3 border border-[var(--app-border)] py-1.5 z-50 shadow-xl max-h-80 overflow-y-auto"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MdMenuItem
                            onClick={() => {
                              handleTopicFilterChange('ALL');
                              setShowTopicFilterMenu(false);
                            }}
                          >
                            <div slot="headline" className="text-xs font-semibold">
                              {lang === 'vi' ? 'Tất cả chủ đề' : 'All topics'} ({allActivities.length})
                            </div>
                          </MdMenuItem>
                          {unassignedActivities.length > 0 && (
                            <MdMenuItem
                              onClick={() => {
                                handleTopicFilterChange('NO_TOPIC');
                                setShowTopicFilterMenu(false);
                              }}
                            >
                              <div slot="headline" className="text-xs">
                                {lang === 'vi' ? 'Chưa phân loại' : 'Unassigned'} ({unassignedActivities.length})
                              </div>
                            </MdMenuItem>
                          )}
                          <MdDivider />
                          {topics.map((tp) => {
                            const count = allActivities.filter((a) => a.template_topic_id === tp.id).length;
                            return (
                              <MdMenuItem
                                key={tp.id}
                                onClick={() => {
                                  handleTopicFilterChange(tp.id);
                                  setShowTopicFilterMenu(false);
                                }}
                              >
                                <div slot="headline" className="text-xs truncate">
                                  {tp.name} ({count})
                                </div>
                              </MdMenuItem>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Type Filter */}
                    <div className="relative inline-block">
                      <MdOutlinedButton
                        onClick={(e: any) => {
                          e.stopPropagation();
                          setShowTypeFilterMenu(!showTypeFilterMenu);
                          setShowTopicFilterMenu(false);
                        }}
                      >
                        <span className="material-symbols-outlined" slot="icon">category</span>
                        <span className="truncate">
                          {selectedTypeFilter === 'ALL'
                            ? (lang === 'vi' ? 'Tất cả loại' : 'All types')
                            : selectedTypeFilter === 'ASSIGNMENT'
                            ? t.assignment
                            : selectedTypeFilter === 'QUIZ'
                            ? t.quizAssignment
                            : selectedTypeFilter === 'QUESTION'
                            ? t.question
                            : t.material}
                        </span>
                      </MdOutlinedButton>

                      {showTypeFilterMenu && (
                        <div
                          className="absolute right-0 mt-2 w-48 bg-[var(--app-card-bg)] rounded-2xl md-elevation-3 border border-[var(--app-border)] py-1.5 z-50 shadow-xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MdMenuItem onClick={() => { handleTypeFilterChange('ALL'); setShowTypeFilterMenu(false); }}>
                            <div slot="headline" className="text-xs">{lang === 'vi' ? 'Tất cả loại' : 'All types'}</div>
                          </MdMenuItem>
                          <MdMenuItem onClick={() => { handleTypeFilterChange('ASSIGNMENT'); setShowTypeFilterMenu(false); }}>
                            <div slot="headline" className="text-xs">{t.assignment}</div>
                          </MdMenuItem>
                          <MdMenuItem onClick={() => { handleTypeFilterChange('QUIZ'); setShowTypeFilterMenu(false); }}>
                            <div slot="headline" className="text-xs">{t.quizAssignment}</div>
                          </MdMenuItem>
                          <MdMenuItem onClick={() => { handleTypeFilterChange('QUESTION'); setShowTypeFilterMenu(false); }}>
                            <div slot="headline" className="text-xs">{t.question}</div>
                          </MdMenuItem>
                          <MdMenuItem onClick={() => { handleTypeFilterChange('MATERIAL'); setShowTypeFilterMenu(false); }}>
                            <div slot="headline" className="text-xs">{t.material}</div>
                          </MdMenuItem>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Topics & Activities List */}
                {topics.length === 0 && unassignedActivities.length === 0 ? (
                  <div className="py-16 px-6 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center max-w-md mx-auto space-y-3 md-elevation-1">
                    <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] opacity-40 block mx-auto">assignment_add</span>
                    <h3 className="md-typescale-title-medium font-bold text-[var(--app-title)]">
                      {lang === 'vi' ? 'Chưa có hoạt động nào trong mẫu này' : 'No activities yet'}
                    </h3>
                    <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
                      {lang === 'vi'
                        ? 'Khóa học mẫu chưa có chủ đề hoặc bài tập nào. Hãy bắt đầu xây dựng giáo trình bằng cách nhấn nút bên dưới.'
                        : 'Start building this template curriculum by adding topics and activities.'}
                    </p>
                    <div className="pt-2 flex justify-center space-x-3">
                      <MdOutlinedButton onClick={openCreateTopicModal}>
                        <span className="material-symbols-outlined" slot="icon">topic</span>
                        <span>{lang === 'vi' ? 'Tạo chủ đề' : 'Add Topic'}</span>
                      </MdOutlinedButton>
                      <MdFilledButton onClick={() => openCreateActivityModal('ASSIGNMENT')}>
                        <span className="material-symbols-outlined" slot="icon">assignment</span>
                        <span>{lang === 'vi' ? 'Tạo bài tập' : 'Add Assignment'}</span>
                      </MdFilledButton>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {/* Render Topics */}
                    {(selectedTopicFilter === 'ALL'
                      ? topics
                      : topics.filter((tp) => tp.id === selectedTopicFilter)
                    ).map((tp) => {
                      const topicActivities = filteredActivities.filter(
                        (act) => act.template_topic_id === tp.id
                      );

                      return (
                        <div key={tp.id} className="space-y-4">
                          {/* Topic Section Header */}
                          <div
                            className="flex items-center justify-between pb-3 border-b-2"
                            style={{ borderColor: activeThemeColor }}
                          >
                            <div className="flex items-center space-x-3 min-w-0">
                              <h3 className="text-xl sm:text-2xl font-bold truncate" style={{ color: activeThemeColor }}>
                                {tp.name}
                              </h3>
                              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] shrink-0">
                                {topicActivities.length}
                              </span>
                            </div>

                            {/* Topic 3-dots Menu */}
                            <div className="relative">
                              <MdIconButton
                                onClick={(e: any) => {
                                  e.stopPropagation();
                                  setOpenMenuKey(openMenuKey === `topic-${tp.id}` ? null : `topic-${tp.id}`);
                                }}
                              >
                                <span className="material-symbols-outlined">more_vert</span>
                              </MdIconButton>

                              {openMenuKey === `topic-${tp.id}` && (
                                <div
                                  className="absolute right-0 mt-1 w-48 bg-[var(--app-card-bg)] rounded-xl border border-[var(--app-border)] py-1 shadow-lg z-50 md-elevation-3"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MdMenuItem
                                    onClick={() => {
                                      setOpenMenuKey(null);
                                      openCreateActivityModal('ASSIGNMENT', tp.id);
                                    }}
                                  >
                                    <span className="material-symbols-outlined text-sm" slot="start">add</span>
                                    <div slot="headline" className="text-xs">{lang === 'vi' ? 'Thêm hoạt động' : 'Add activity'}</div>
                                  </MdMenuItem>
                                  <MdMenuItem
                                    onClick={() => {
                                      setOpenMenuKey(null);
                                      openEditTopicModal(tp);
                                    }}
                                  >
                                    <span className="material-symbols-outlined text-sm" slot="start">edit</span>
                                    <div slot="headline" className="text-xs">{lang === 'vi' ? 'Đổi tên chủ đề' : 'Rename topic'}</div>
                                  </MdMenuItem>
                                  <MdMenuItem
                                    onClick={() => {
                                      setOpenMenuKey(null);
                                      confirmDeleteTopic(tp);
                                    }}
                                  >
                                    <span className="material-symbols-outlined text-sm text-red-500" slot="start">delete</span>
                                    <div slot="headline" className="text-xs text-red-500">{lang === 'vi' ? 'Xóa chủ đề' : 'Delete topic'}</div>
                                  </MdMenuItem>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Topic Activities */}
                          {topicActivities.length === 0 ? (
                            <div className="p-4 rounded-xl border border-dashed border-[var(--app-border)] text-center text-xs text-[var(--app-text-secondary)]">
                              {lang === 'vi' ? 'Chưa có hoạt động nào trong chủ đề này.' : 'No activities in this topic yet.'}
                              <button
                                type="button"
                                onClick={() => openCreateActivityModal('ASSIGNMENT', tp.id)}
                                className="ml-2 font-semibold text-[var(--app-primary)] hover:underline"
                              >
                                {lang === 'vi' ? '+ Thêm hoạt động' : '+ Add activity'}
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {topicActivities.map((act) => renderActivityCard(act))}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Unassigned Activities */}
                    {(selectedTopicFilter === 'ALL' || selectedTopicFilter === 'NO_TOPIC') &&
                      unassignedActivities.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between pb-3 border-b-2 border-[var(--app-border)]">
                            <div className="flex items-center space-x-3">
                              <h3 className="text-xl sm:text-2xl font-bold text-[var(--app-title)]">
                                {lang === 'vi' ? 'Hoạt động chưa phân loại' : 'Unassigned Activities'}
                              </h3>
                              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]">
                                {unassignedActivities.length}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {unassignedActivities.map((act) => renderActivityCard(act))}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* ========================================== */}
            {/* TAB 0: STREAM */}
            {/* ========================================== */}
            {activeTabIndex === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Column: Summary Info */}
                <div className="space-y-4">
                  {/* Class Info Card */}
                  <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-3">
                    <h4 className="font-bold text-sm text-[var(--app-title)]">
                      {lang === 'vi' ? 'Thông tin giáo trình' : 'Curriculum Info'}
                    </h4>
                    <div className="space-y-2 text-xs">
                      {selectedTemplate.code && (
                        <div className="flex justify-between py-1 border-b border-[var(--app-border)]/50">
                          <span className="text-[var(--app-text-secondary)]">Mã mẫu:</span>
                          <span className="font-mono font-bold text-[var(--app-text-primary)]">{selectedTemplate.code}</span>
                        </div>
                      )}
                      {selectedTemplate.section && (
                        <div className="flex justify-between py-1 border-b border-[var(--app-border)]/50">
                          <span className="text-[var(--app-text-secondary)]">Thời lượng:</span>
                          <span className="font-medium text-[var(--app-text-primary)]">{selectedTemplate.section}</span>
                        </div>
                      )}
                      <div className="flex justify-between py-1 border-b border-[var(--app-border)]/50">
                        <span className="text-[var(--app-text-secondary)]">Số chủ đề:</span>
                        <span className="font-medium text-[var(--app-text-primary)]">{topics.length}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-[var(--app-text-secondary)]">Tổng hoạt động:</span>
                        <span className="font-medium text-[var(--app-text-primary)]">{allActivities.length}</span>
                      </div>
                    </div>
                  </div>

                  {/* Deploy Call to Action */}
                  <div className="p-5 rounded-2xl border border-[var(--app-primary)]/30 bg-[var(--md-sys-color-surface-container)] space-y-3">
                    <div className="flex items-center space-x-2 text-[var(--app-primary)] font-bold text-sm">
                      <span className="material-symbols-outlined">rocket_launch</span>
                      <span>{lang === 'vi' ? 'Sẵn sàng giảng dạy?' : 'Ready to teach?'}</span>
                    </div>
                    <p className="text-xs text-[var(--app-text-secondary)]">
                      {lang === 'vi'
                        ? 'Triển khai toàn bộ giáo trình mẫu này sang Google Classroom chỉ với 1 cú nhấp chuột.'
                        : 'Deploy this curriculum to Google Classroom with a single click.'}
                    </p>
                    <MdFilledButton onClick={() => openDeployModal(selectedTemplate)} className="w-full">
                      <span className="material-symbols-outlined" slot="icon">rocket_launch</span>
                      <span>{lang === 'vi' ? 'Triển khai ngay' : 'Deploy Course'}</span>
                    </MdFilledButton>
                  </div>
                </div>

                {/* Right Column: Outline & Description */}
                <div className="md:col-span-2 space-y-6">
                  {/* Syllabus / Outline Post */}
                  <div className="p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center font-bold">
                        <span className="material-symbols-outlined">menu_book</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-[var(--app-title)]">
                          {selectedTemplate.description_heading || (lang === 'vi' ? 'Mục tiêu & Đề cương khóa học' : 'Course Syllabus')}
                        </h3>
                        <p className="text-xs text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Nội dung cốt lõi của giáo trình mẫu' : 'Core curriculum overview'}
                        </p>
                      </div>
                    </div>

                    <div className="text-sm text-[var(--app-text-primary)] whitespace-pre-wrap leading-relaxed">
                      {selectedTemplate.description || (lang === 'vi' ? 'Chưa có thông tin mô tả chi tiết. Bạn có thể cập nhật trong tab Cài đặt.' : 'No description provided. You can update this in the Settings tab.')}
                    </div>
                  </div>

                  {/* Topics Overview List */}
                  <div className="p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
                    <h3 className="font-bold text-base text-[var(--app-title)] flex items-center space-x-2">
                      <span className="material-symbols-outlined text-[var(--app-primary)]">list_alt</span>
                      <span>{lang === 'vi' ? 'Các chủ đề trong khóa học' : 'Curriculum Topics'}</span>
                    </h3>

                    {topics.length === 0 ? (
                      <p className="text-xs text-[var(--app-text-secondary)] italic">
                        {lang === 'vi' ? 'Chưa có chủ đề nào được tạo.' : 'No topics created yet.'}
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--app-border)]">
                        {topics.map((tp, idx) => {
                          const count = allActivities.filter((a) => a.template_topic_id === tp.id).length;
                          return (
                            <div key={tp.id} className="py-3 flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <span className="w-6 h-6 rounded-full bg-[var(--md-sys-color-surface-container)] flex items-center justify-center font-bold text-xs text-[var(--app-text-secondary)]">
                                  {idx + 1}
                                </span>
                                <span className="text-sm font-semibold text-[var(--app-text-primary)]">
                                  {tp.name}
                                </span>
                              </div>
                              <span className="text-xs text-[var(--app-text-secondary)]">
                                {count} {lang === 'vi' ? 'hoạt động' : 'activities'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ========================================== */}
            {/* TAB 2: SETTINGS */}
            {/* ========================================== */}
            {activeTabIndex === 2 && (
              <div className="max-w-3xl space-y-8">
                {/* General Info Card */}
                <div className="p-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-5">
                  <h3 className="font-bold text-lg text-[var(--app-title)] flex items-center space-x-2">
                    <span className="material-symbols-outlined text-[var(--app-primary)]">tune</span>
                    <span>{lang === 'vi' ? 'Thông tin chung khóa học mẫu' : 'General Information'}</span>
                  </h3>

                  <form onSubmit={handleSaveSettings} className="space-y-4">
                    <MdFilledTextField
                      label={lang === 'vi' ? 'Tên khóa học mẫu' : 'Title'}
                      value={settingsTitle}
                      onInput={(e: any) => setSettingsTitle(e.target.value)}
                      className="w-full block"
                      required
                      disabled={isSavingSettings}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <MdFilledTextField
                        label={lang === 'vi' ? 'Mã khóa học mẫu (vd: VWR-A1)' : 'Template Code'}
                        value={settingsCode}
                        onInput={(e: any) => setSettingsCode(e.target.value)}
                        className="w-full block"
                        disabled={isSavingSettings}
                      />
                      <MdFilledTextField
                        label={lang === 'vi' ? 'Thời lượng / Phần (vd: 10 Tuần - 30 Buổi)' : 'Section'}
                        value={settingsSection}
                        onInput={(e: any) => setSettingsSection(e.target.value)}
                        className="w-full block"
                        disabled={isSavingSettings}
                      />
                    </div>

                    <MdFilledTextField
                      label={lang === 'vi' ? 'Đề cương tóm tắt' : 'Description Heading'}
                      value={settingsHeading}
                      onInput={(e: any) => setSettingsHeading(e.target.value)}
                      className="w-full block"
                      disabled={isSavingSettings}
                    />

                    <MdFilledTextField
                      label={lang === 'vi' ? 'Mô tả chi tiết khóa học' : 'Full Description'}
                      value={settingsDescription}
                      onInput={(e: any) => setSettingsDescription(e.target.value)}
                      className="w-full block"
                      type="textarea"
                      rows={4}
                      disabled={isSavingSettings}
                    />

                    {/* Theme Color Selection */}
                    <div>
                      <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-2">
                        {lang === 'vi' ? 'Màu sắc chủ đề của khóa học' : 'Theme Color'}
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        {COLOR_PRESETS.map((hex) => (
                          <button
                            type="button"
                            key={hex}
                            onClick={() => setSettingsThemeColor(hex)}
                            className={`w-9 h-9 rounded-full transition-transform flex items-center justify-center ${
                              settingsThemeColor.toLowerCase() === hex.toLowerCase()
                                ? 'scale-110 ring-4 ring-[var(--app-primary)] shadow-md'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          >
                            {settingsThemeColor.toLowerCase() === hex.toLowerCase() && (
                              <span
                                className="material-symbols-outlined text-sm font-bold"
                                style={{ color: isLightColor(hex) ? '#000000' : '#ffffff' }}
                              >
                                check
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <MdFilledButton
                        type="submit"
                        onClick={handleSaveSettings}
                        disabled={isSavingSettings || !settingsTitle.trim()}
                        style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                      >
                        {isSavingSettings ? (
                          <>
                            <MdCircularProgress indeterminate className="w-4 h-4 mr-2" />
                            {lang === 'vi' ? 'Đang lưu...' : 'Saving...'}
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined" slot="icon">save</span>
                            {t.saveChanges}
                          </>
                        )}
                      </MdFilledButton>
                    </div>
                  </form>
                </div>

                {/* Danger Zone */}
                <div className="p-6 rounded-2xl border border-red-500/30 bg-red-500/5 space-y-4">
                  <h3 className="font-bold text-base text-red-600 dark:text-red-400 flex items-center space-x-2">
                    <span className="material-symbols-outlined">warning</span>
                    <span>{lang === 'vi' ? 'Vùng nguy hiểm' : 'Danger Zone'}</span>
                  </h3>
                  <p className="text-xs text-[var(--app-text-secondary)]">
                    {lang === 'vi'
                      ? 'Xóa khóa học mẫu này sẽ xóa vĩnh viễn toàn bộ chủ đề và hoạt động đã tạo trong cơ sở dữ liệu Supabase. Thao tác này không thể hoàn tác.'
                      : 'Deleting this template course will permanently erase all associated topics and activities in Supabase.'}
                  </p>
                  <div>
                    <MdFilledButton
                      onClick={confirmDeleteTemplateCourse}
                      style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
                    >
                      <span className="material-symbols-outlined" slot="icon">delete</span>
                      <span>{lang === 'vi' ? 'Xóa khóa học mẫu này' : 'Delete this Template'}</span>
                    </MdFilledButton>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: TOPIC MODAL (CREATE / EDIT) */}
      <MdDialog
        open={topicModal.isOpen}
        onClose={() => setTopicModal((prev) => ({ ...prev, isOpen: false }))}
      >
        <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
          <span className="material-symbols-outlined text-[var(--app-primary)]">topic</span>
          <span>{topicModal.isEdit ? (lang === 'vi' ? 'Đổi tên chủ đề' : 'Rename Topic') : (lang === 'vi' ? 'Tạo chủ đề mới' : 'Create Topic')}</span>
        </div>

        <div slot="content" className="py-2 space-y-4 min-w-[280px] sm:min-w-[400px]">
          <form onSubmit={handleSaveTopic} id="topic-form">
            <MdFilledTextField
              label={lang === 'vi' ? 'Tên chủ đề' : 'Topic Name'}
              value={topicModal.name}
              onInput={(e: any) => setTopicModal({ ...topicModal, name: e.target.value })}
              className="w-full block"
              required
              autoFocus
            />
          </form>
        </div>

        <div slot="actions" className="flex items-center space-x-2">
          <MdTextButton onClick={() => setTopicModal((prev) => ({ ...prev, isOpen: false }))}>
            {t.cancel}
          </MdTextButton>
          <MdFilledButton
            onClick={handleSaveTopic}
            disabled={!topicModal.name.trim()}
            style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
          >
            <span className="material-symbols-outlined" slot="icon">check</span>
            <span>{lang === 'vi' ? 'Lưu chủ đề' : 'Save Topic'}</span>
          </MdFilledButton>
        </div>
      </MdDialog>

      {/* MODAL 4: ACTIVITY MODAL (CREATE / EDIT) */}
      <MdDialog
        open={activityModal.isOpen}
        onClose={() => setActivityModal((prev) => ({ ...prev, isOpen: false }))}
      >
        <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
          <span className="material-symbols-outlined text-[var(--app-primary)]">
            {activityModal.workType === 'MATERIAL'
              ? 'bookmark'
              : activityModal.workType === 'QUIZ'
              ? 'quiz'
              : activityModal.workType === 'QUESTION'
              ? 'help'
              : 'assignment'}
          </span>
          <span>
            {activityModal.isEdit
              ? (lang === 'vi' ? 'Chỉnh sửa hoạt động' : 'Edit Activity')
              : (lang === 'vi' ? 'Tạo hoạt động mới' : 'Create Activity')}
          </span>
        </div>

        <div slot="content" className="py-2 space-y-4 min-w-[280px] sm:min-w-[450px]">
          <form onSubmit={handleSaveActivity} id="activity-form" className="space-y-4">
            {/* Work Type Selection */}
            {!activityModal.isEdit && (
              <div>
                <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-2">
                  {lang === 'vi' ? 'Loại hoạt động' : 'Activity Type'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['ASSIGNMENT', 'QUIZ', 'QUESTION', 'MATERIAL'] as const).map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setActivityModal({ ...activityModal, workType: type })}
                      className={`p-2 rounded-xl border text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
                        activityModal.workType === type
                          ? 'bg-[var(--app-primary)] text-[var(--md-sys-color-on-primary)] border-[var(--app-primary)]'
                          : 'bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] border-[var(--app-border)]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">
                        {type === 'MATERIAL' ? 'bookmark' : type === 'QUIZ' ? 'quiz' : type === 'QUESTION' ? 'help' : 'assignment'}
                      </span>
                      <span>
                        {type === 'ASSIGNMENT'
                          ? t.assignment
                          : type === 'QUIZ'
                          ? t.quizAssignment
                          : type === 'QUESTION'
                          ? t.question
                          : t.material}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <MdFilledTextField
              label={lang === 'vi' ? 'Tiêu đề hoạt động' : 'Activity Title'}
              value={activityModal.title}
              onInput={(e: any) => setActivityModal({ ...activityModal, title: e.target.value })}
              className="w-full block"
              required
              autoFocus
            />

            {/* Topic Assignment Dropdown (MD3 Filled Select) */}
            {topics.length > 0 && (
              <div>
                <MdFilledSelect
                  label={lang === 'vi' ? 'Chủ đề' : 'Topic'}
                  value={activityModal.templateTopicId || ''}
                  onChange={(e: any) => setActivityModal({ ...activityModal, templateTopicId: e.target.value || null })}
                  style={{ width: '100%' }}
                >
                  <span className="material-symbols-outlined" slot="leading-icon">
                    topic
                  </span>
                  <MdSelectOption value="">
                    <div slot="headline">{lang === 'vi' ? '— Không phân loại (Không có chủ đề) —' : '— Unassigned —'}</div>
                  </MdSelectOption>
                  {topics.map((tp) => (
                    <MdSelectOption key={tp.id} value={tp.id} selected={activityModal.templateTopicId === tp.id}>
                      <div slot="headline">{tp.name}</div>
                    </MdSelectOption>
                  ))}
                </MdFilledSelect>
              </div>
            )}

            {/* Grade Category Dropdown */}
            {activityModal.workType !== 'MATERIAL' && (selectedTemplate?.grade_categories?.length ?? 0) > 0 && (
              <div>
                <MdFilledSelect
                  label={lang === 'vi' ? 'Danh mục điểm' : 'Grade Category'}
                  value={activityModal.gradeCategoryName || ''}
                  onChange={(e: any) => setActivityModal({ ...activityModal, gradeCategoryName: e.target.value || '' })}
                  style={{ width: '100%' }}
                >
                  <span className="material-symbols-outlined" slot="leading-icon">
                    category
                  </span>
                  <MdSelectOption value="">
                    <div slot="headline">{lang === 'vi' ? '— Không phân loại (Không có danh mục) —' : '— No category —'}</div>
                  </MdSelectOption>
                  {selectedTemplate?.grade_categories?.map((cat) => (
                    <MdSelectOption key={cat.name} value={cat.name} selected={activityModal.gradeCategoryName === cat.name}>
                      <div slot="headline">
                        {cat.name} {cat.weight ? `(${cat.weight}%)` : ''}
                      </div>
                    </MdSelectOption>
                  ))}
                </MdFilledSelect>
              </div>
            )}

            {/* Points & Due Offset */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activityModal.workType !== 'MATERIAL' && (
                <MdFilledTextField
                  label={lang === 'vi' ? 'Thang điểm' : 'Max Points'}
                  type="number"
                  value={String(activityModal.maxPoints)}
                  onInput={(e: any) => setActivityModal({ ...activityModal, maxPoints: Number(e.target.value) || 0 })}
                  className="w-full block"
                />
              )}
              <MdFilledTextField
                label={lang === 'vi' ? 'Mở vào buổi học thứ mấy (Buổi N)' : 'Publish on Session # (Session N)'}
                type="number"
                min="1"
                value={String(activityModal.sessionNumber || activityModal.dueDaysOffset || 1)}
                onInput={(e: any) => {
                  const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                  setActivityModal({ ...activityModal, sessionNumber: val, dueDaysOffset: val });
                }}
                className="w-full block"
              />
            </div>

            <MdFilledTextField
              label={lang === 'vi' ? 'Hướng dẫn / Mô tả chi tiết' : 'Description / Instructions'}
              value={activityModal.description}
              onInput={(e: any) => setActivityModal({ ...activityModal, description: e.target.value })}
              className="w-full block"
              type="textarea"
              rows={3}
            />
          </form>
        </div>

        <div slot="actions" className="flex items-center space-x-2">
          <MdTextButton onClick={() => setActivityModal((prev) => ({ ...prev, isOpen: false }))}>
            {t.cancel}
          </MdTextButton>
          <MdFilledButton
            onClick={handleSaveActivity}
            disabled={!activityModal.title.trim()}
            style={{ backgroundColor: '#ab2124', color: '#ffffff' }}
          >
            <span className="material-symbols-outlined" slot="icon">check</span>
            <span>{lang === 'vi' ? 'Lưu hoạt động' : 'Save Activity'}</span>
          </MdFilledButton>
        </div>
      </MdDialog>

      {/* MODAL 5: CONFIRMATION DIALOG */}
      <MdDialog
        open={Boolean(confirmDialog && confirmDialog.open)}
        onClose={() => setConfirmDialog(null)}
      >
        {confirmDialog && (
          <>
            <div slot="headline" className="flex items-center space-x-2 text-[var(--app-title)]">
              <span className="material-symbols-outlined text-red-500">warning</span>
              <span>{confirmDialog.title}</span>
            </div>
            <div slot="content" className="text-sm text-[var(--app-text-primary)] py-2">
              {confirmDialog.message}
            </div>
            <div slot="actions" className="flex items-center space-x-2">
              <MdTextButton onClick={() => setConfirmDialog(null)}>
                {t.cancel}
              </MdTextButton>
              <MdFilledButton
                onClick={() => {
                  const action = confirmDialog.onConfirm;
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
    </div>
  );
}

export default function TemplateClassesPage() {
  return (
    <Suspense fallback={<MdContainedLoading label="Đang tải lớp học mẫu..." fullPage />}>
      <TemplateClassesContent />
    </Suspense>
  );
}
