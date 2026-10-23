'use client';

import React, { useState, useEffect, useRef } from 'react';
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
} from '@/components/md3';

const DEPLOY_LEVEL_PRESETS = ['A1', 'A2', 'B1', 'B2', 'C1', 'Sơ cấp', 'Trung cấp', 'Cao cấp'];

export default function TemplateClassesPage() {
  const router = useRouter();
  const {
    authStatus,
    loadingAuth,
    t,
    lang,
    isDark,
    setErrorMessage,
    loadCourses,
    setSelectedCourse,
    setCourseLevel,
    showSnackbar,
  } = useApp();

  const [templateCourses, setTemplateCourses] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [deployingTemplateId, setDeployingTemplateId] = useState<string | null>(null);
  const [deploySuccessMessage, setDeploySuccessMessage] = useState<string | null>(null);

  // Create Template Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [tmplTitle, setTmplTitle] = useState('');
  const [tmplCode, setTmplCode] = useState('');
  const [tmplSection, setTmplSection] = useState('');
  const [tmplDescription, setTmplDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const titleRef = useRef<any>(null);
  const codeRef = useRef<any>(null);
  const sectionRef = useRef<any>(null);
  const descRef = useRef<any>(null);

  // Deploy Configuration Modal State
  const [deployModal, setDeployModal] = useState<{
    isOpen: boolean;
    template: any | null;
    name: string;
    section: string;
    level: string;
    room: string;
    description: string;
  }>({
    isOpen: false,
    template: null,
    name: '',
    section: '',
    level: 'A1',
    room: '',
    description: '',
  });

  useEffect(() => {
    if (authStatus.authenticated) {
      loadTemplateCourses();
    }
  }, [authStatus.authenticated]);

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

  async function handleCreateTemplate(e?: React.FormEvent | React.MouseEvent) {
    if (e) e.preventDefault();
    const title = (tmplTitle || titleRef.current?.value || '').trim();
    if (!title) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập tên khóa học mẫu' : 'Please enter a template class title', 'error');
      return;
    }
    const code = (tmplCode || codeRef.current?.value || '').trim() || undefined;
    const section = (tmplSection || sectionRef.current?.value || '').trim() || undefined;
    const description = (tmplDescription || descRef.current?.value || '').trim() || undefined;

    setIsSubmitting(true);
    setModalError(null);
    try {
      const res = await fetch('/api/templates/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          code,
          section,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create template');
      setShowCreateModal(false);
      setTmplTitle('');
      setTmplCode('');
      setTmplSection('');
      setTmplDescription('');
      if (titleRef.current) titleRef.current.value = '';
      if (codeRef.current) codeRef.current.value = '';
      if (sectionRef.current) sectionRef.current.value = '';
      if (descRef.current) descRef.current.value = '';
      await loadTemplateCourses();
      showSnackbar(lang === 'vi' ? 'Đã tạo khóa học mẫu thành công' : 'Template created successfully', 'success');
    } catch (err: any) {
      setModalError(err.message);
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function openDeployModal(tmpl: any) {
    setDeployModal({
      isOpen: true,
      template: tmpl,
      name: tmpl.title || '',
      section: tmpl.section || '',
      level: tmpl.code || 'A1',
      room: '',
      description: tmpl.description || '',
    });
  }

  async function handleConfirmDeploy() {
    if (!deployModal.template) return;
    const templateId = deployModal.template.id;
    setDeployingTemplateId(templateId);
    setDeploySuccessMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/templates/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId,
          name: deployModal.name.trim() || deployModal.template.title,
          section: deployModal.section.trim(),
          level: deployModal.level.trim(),
          room: deployModal.room.trim(),
          description: deployModal.description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to deploy template');

      if (data.course?.id) {
        if (deployModal.level) {
          setCourseLevel(data.course.id, deployModal.level.trim());
        }
        setSelectedCourse(data.course);
      }
      showSnackbar(
        lang === 'vi'
          ? 'Đã triển khai khóa học lên Google Classroom thành công!'
          : 'Course deployed to Google Classroom successfully!',
        'success'
      );
      setDeployModal((prev) => ({ ...prev, isOpen: false }));
      await loadCourses();
      router.push('/classes');
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      setErrorMessage(err.message);
    } finally {
      setDeployingTemplateId(null);
    }
  }

  if (loadingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <MdCircularProgress indeterminate />
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4">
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

      {deploySuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center space-x-3 text-emerald-600 dark:text-emerald-400 text-sm font-semibold mb-6">
          <span className="material-symbols-outlined">check_circle</span>
          <span>{deploySuccessMessage}</span>
        </div>
      )}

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
            const isDeploying = deployingTemplateId === tmpl.id;
            const topicCount = tmpl.template_topics?.length || 0;
            let actCount = 0;
            if (tmpl.template_topics) {
              for (const tp of tmpl.template_topics) {
                actCount += (tp.template_activities?.length || 0);
              }
            }
            const cardColor = tmpl.theme_color || (isDark ? '#ffc000' : '#ab2124');
            const isLight = isLightColor(cardColor);
            const textColor = isLight ? '#000000' : '#ffffff';
            const creatorAvatar = tmpl.created_by_user?.avatar_url || authStatus.user?.picture || null;
            const creatorName = tmpl.created_by_user?.name || authStatus.user?.name || 'Teacher';

            return (
              <div
                key={tmpl.id}
                className="group rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] md-elevation-1 hover:md-elevation-3 hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between h-[320px]"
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
                <div className="h-14 px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                  <span className="md-typescale-label-small text-[var(--app-text-secondary)] font-medium">
                    {topicCount} {lang === 'vi' ? 'chủ đề' : 'topics'}
                  </span>
                  <MdFilledButton
                    onClick={() => openDeployModal(tmpl)}
                    disabled={isDeploying}
                  >
                    <span className="material-symbols-outlined" slot="icon">
                      {isDeploying ? 'sync' : 'rocket_launch'}
                    </span>
                    <span>{isDeploying ? (lang === 'vi' ? 'Đang tạo...' : 'Deploying...') : 'Deploy'}</span>
                  </MdFilledButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DEPLOY CONFIGURATION MODAL */}
      {deployModal.isOpen && deployModal.template && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2 text-[var(--app-title)]">
                <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">rocket_launch</span>
                <span>{lang === 'vi' ? 'Cấu hình Deploy vào Google Classroom' : 'Deploy to Google Classroom'}</span>
              </h3>
              <MdIconButton onClick={() => setDeployModal((prev) => ({ ...prev, isOpen: false }))}>
                <span className="material-symbols-outlined">close</span>
              </MdIconButton>
            </div>

            <div className="space-y-4">
              <div>
                <MdFilledTextField
                  label={`${t.className} *`}
                  required
                  value={deployModal.name}
                  onInput={(e: any) => setDeployModal((p) => ({ ...p, name: e.target.value }))}
                  onChange={(e: any) => setDeployModal((p) => ({ ...p, name: e.target.value }))}
                  style={{ width: '100%' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <MdFilledTextField
                    label={t.classSection}
                    value={deployModal.section}
                    onInput={(e: any) => setDeployModal((p) => ({ ...p, section: e.target.value }))}
                    onChange={(e: any) => setDeployModal((p) => ({ ...p, section: e.target.value }))}
                    placeholder="Học kỳ 1"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <MdFilledTextField
                    label={lang === 'vi' ? 'Phòng học / Room' : 'Room'}
                    value={deployModal.room}
                    onInput={(e: any) => setDeployModal((p) => ({ ...p, room: e.target.value }))}
                    onChange={(e: any) => setDeployModal((p) => ({ ...p, room: e.target.value }))}
                    placeholder="Online"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-[var(--app-text-secondary)]">
                  {lang === 'vi' ? 'Cấp độ (Level)' : 'Level'}
                </label>
                <MdFilledTextField
                  value={deployModal.level}
                  onInput={(e: any) => setDeployModal((p) => ({ ...p, level: e.target.value }))}
                  onChange={(e: any) => setDeployModal((p) => ({ ...p, level: e.target.value }))}
                  placeholder="A1, A2, B1, Sơ cấp..."
                  style={{ width: '100%' }}
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {DEPLOY_LEVEL_PRESETS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDeployModal((p) => ({ ...p, level: lvl }))}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                        deployModal.level === lvl
                          ? 'bg-[var(--app-primary)] text-white border-[var(--app-primary)] shadow-xs'
                          : 'bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] border-[var(--app-border)] hover:border-[var(--app-primary)]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <MdFilledTextField
                  type="textarea"
                  rows={2}
                  label={t.descLabel}
                  value={deployModal.description}
                  onInput={(e: any) => setDeployModal((p) => ({ ...p, description: e.target.value }))}
                  onChange={(e: any) => setDeployModal((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Mô tả lớp học..."
                  style={{ width: '100%' }}
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <MdTextButton
                  type="button"
                  onClick={() => setDeployModal((prev) => ({ ...prev, isOpen: false }))}
                  disabled={deployingTemplateId !== null}
                >
                  <span>{t.cancel}</span>
                </MdTextButton>
                <MdFilledButton
                  type="button"
                  onClick={handleConfirmDeploy}
                  disabled={deployingTemplateId !== null || !deployModal.name.trim()}
                >
                  <span className="material-symbols-outlined" slot="icon">
                    {deployingTemplateId ? 'sync' : 'rocket_launch'}
                  </span>
                  <span>{deployingTemplateId ? (lang === 'vi' ? 'Đang tạo...' : 'Deploying...') : 'Deploy'}</span>
                </MdFilledButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE TEMPLATE COURSE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2 text-[var(--app-title)]">
                <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">layers</span>
                <span>{t.createTemplateCourse}</span>
              </h3>
              <MdIconButton onClick={() => setShowCreateModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </MdIconButton>
            </div>

            <form onSubmit={handleCreateTemplate} className="space-y-4">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center space-x-2">
                  <span className="material-symbols-outlined text-base">error</span>
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <MdFilledTextField
                  ref={(el: any) => {
                    titleRef.current = el;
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
                  <MdFilledTextField
                    ref={(el: any) => {
                      codeRef.current = el;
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
                  <MdFilledTextField
                    ref={(el: any) => {
                      sectionRef.current = el;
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
                <MdFilledTextField
                  ref={(el: any) => {
                    descRef.current = el;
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

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
                <MdTextButton type="button" onClick={() => setShowCreateModal(false)}>
                  <span>{t.cancel}</span>
                </MdTextButton>
                <MdFilledButton
                  type="button"
                  onClick={handleCreateTemplate}
                  disabled={isSubmitting}
                >
                  <span>{isSubmitting ? t.creating : t.createNow}</span>
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
