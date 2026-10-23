'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { PRESET_COURSE_COLORS } from '@/lib/i18n';
import { isLightColor } from '@/lib/color';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdOutlinedTextField,
  MdCircularProgress,
} from '@/components/md3';

export default function TemplateClassesPage() {
  const router = useRouter();
  const { authStatus, loadingAuth, t, lang, setErrorMessage, loadCourses, setSelectedCourse } = useApp();

  const [templateCourses, setTemplateCourses] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [deployingTemplateId, setDeployingTemplateId] = useState<string | null>(null);
  const [deploySuccessMessage, setDeploySuccessMessage] = useState<string | null>(null);

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [tmplTitle, setTmplTitle] = useState('');
  const [tmplCode, setTmplCode] = useState('');
  const [tmplSection, setTmplSection] = useState('');
  const [tmplDescription, setTmplDescription] = useState('');
  const [tmplColor, setTmplColor] = useState('#ab2124');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const titleRef = useRef<any>(null);
  const codeRef = useRef<any>(null);
  const sectionRef = useRef<any>(null);
  const descRef = useRef<any>(null);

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
      alert(lang === 'vi' ? 'Vui lòng nhập tên khóa học mẫu' : 'Please enter a template class title');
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
          theme_color: tmplColor || '#ab2124',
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
    } catch (err: any) {
      setModalError(err.message);
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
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
      if (data.course) {
        setSelectedCourse(data.course);
      }
      router.push('/classes');
    } catch (err: any) {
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

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold flex items-center space-x-2">
            <span className="material-symbols-outlined text-2xl text-[var(--app-primary)]">layers</span>
            <span>{t.templateClassesTitle}</span>
          </h2>
          <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">{t.templateClassesSubtitle}</p>
        </div>
        <MdFilledButton onClick={() => setShowCreateModal(true)}>
          <span className="material-symbols-outlined" slot="icon">add</span>
          <span>{t.createTemplateCourse}</span>
        </MdFilledButton>
      </div>

      {deploySuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center space-x-3 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
          <span className="material-symbols-outlined">check_circle</span>
          <span>{deploySuccessMessage}</span>
        </div>
      )}

      {/* Templates List */}
      {loadingTemplates ? (
        <div className="py-16 text-center">
          <MdCircularProgress indeterminate />
        </div>
      ) : templateCourses.length === 0 ? (
        <div className="py-16 text-center bg-[var(--app-card-bg)] rounded-3xl border border-[var(--app-border)] p-8 max-w-lg mx-auto space-y-4 shadow-xs">
          <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] opacity-40 block">dashboard_customize</span>
          <h3 className="font-bold text-lg">{t.noTemplatesFound}</h3>
          <p className="text-xs text-[var(--app-text-secondary)]">
            {t.templateClassesSubtitle}
          </p>
          <MdFilledButton onClick={() => setShowCreateModal(true)}>
            <span className="material-symbols-outlined" slot="icon">add</span>
            <span>{t.createTemplateCourse}</span>
          </MdFilledButton>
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
                {(() => {
                  const cardColor = tmpl.theme_color || '#ab2124';
                  const isLight = isLightColor(cardColor);
                  const textColor = isLight ? '#000000' : '#ffffff';
                  return (
                    <div
                      className="p-5"
                      style={{ backgroundColor: cardColor, color: textColor }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full uppercase font-bold ${isLight ? 'bg-black/10 text-black' : 'bg-black/20 text-white'}`}>
                          {tmpl.code || 'TEMPLATE'}
                        </span>
                        <span className="text-xs font-semibold" style={{ color: textColor }}>
                          {topicCount} topics • {actCount} activities
                        </span>
                      </div>
                      <h3 className="font-bold text-lg" style={{ color: textColor }}>{tmpl.title}</h3>
                      {tmpl.section && (
                        <p className="text-xs mt-0.5" style={{ color: textColor, opacity: 0.85 }}>{tmpl.section}</p>
                      )}
                    </div>
                  );
                })()}

                <div className="p-5 flex-1 space-y-3">
                  {tmpl.description ? (
                    <p className="text-xs text-[var(--app-text-secondary)] line-clamp-3">
                      {tmpl.description}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--app-text-secondary)] italic">
                      {lang === 'vi' ? 'Chưa có mô tả chi tiết.' : 'No detailed description.'}
                    </p>
                  )}
                </div>

                <div className="p-4 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
                  <MdFilledButton
                    onClick={() => handleDeployTemplate(tmpl.id)}
                    disabled={isDeploying}
                  >
                    <span className="material-symbols-outlined" slot="icon">
                      {isDeploying ? 'sync' : 'rocket_launch'}
                    </span>
                    <span>{isDeploying ? t.deploying : t.deployToClassroom}</span>
                  </MdFilledButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE TEMPLATE COURSE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--app-card-bg)] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[var(--app-border)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center space-x-2">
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
                <MdOutlinedTextField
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
                  <MdOutlinedTextField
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
                  <MdOutlinedTextField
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
                <MdOutlinedTextField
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
