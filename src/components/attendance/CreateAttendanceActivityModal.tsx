'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdFilledTextField,
  MdFilledSelect,
  MdSelectOption,
} from '@/components/md3';

interface CreateAttendanceActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  classroomTopics: any[];
  onSuccess: (createdActivityId: string, title: string) => void;
}

export default function CreateAttendanceActivityModal({
  isOpen,
  onClose,
  courseId,
  classroomTopics,
  onSuccess,
}: CreateAttendanceActivityModalProps) {
  const { showSnackbar, lang } = useApp();

  // Mặc định Title là "Attendance | Điểm danh", Instruction để trống
  const [title, setTitle] = useState('Attendance | Điểm danh');
  const [description, setDescription] = useState('');
  const [selectedClassroomTopicId, setSelectedClassroomTopicId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle('Attendance | Điểm danh');
    setDescription('');
    setSelectedClassroomTopicId('');
  }, [isOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập tiêu đề hoạt động' : 'Please enter title', 'error');
      return;
    }

    setSubmitting(true);
    onClose();

    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/attendance/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          classroomTopicId: selectedClassroomTopicId || undefined,
          currency: 'VND',
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        showSnackbar(data.error || 'Lỗi khi tạo hoạt động Điểm danh', 'error');
      } else {
        showSnackbar(
          lang === 'vi' ? 'Đã tạo hoạt động Điểm danh thành công!' : 'Created Attendance Activity successfully!',
          'success'
        );
        onSuccess(data.courseWorkId || data.activity?.course_work_id || '', title.trim());
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">fact_check</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                {lang === 'vi' ? 'Tạo hoạt động Điểm danh' : 'Create Attendance Activity'}
              </h3>
            </div>
          </div>
          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          <MdFilledTextField
            label={lang === 'vi' ? 'Tiêu đề hoạt động *' : 'Activity Title *'}
            value={title}
            onInput={(e: any) => setTitle(e.target.value)}
            style={{ width: '100%' }}
          />

          <MdFilledTextField
            type="textarea"
            rows={3}
            label={lang === 'vi' ? 'Hướng dẫn / Instruction (tùy chọn)' : 'Instructions (optional)'}
            value={description}
            onInput={(e: any) => setDescription(e.target.value)}
            style={{ width: '100%' }}
          />

          {/* Classroom Topic on Google Classroom */}
          {classroomTopics && classroomTopics.length > 0 && (
            <MdFilledSelect
              label={lang === 'vi' ? 'Chủ đề trên lớp học' : 'Classroom Topic'}
              value={selectedClassroomTopicId}
              onChange={(e: any) => setSelectedClassroomTopicId(e.target.value)}
              style={{ width: '100%' }}
            >
              <MdSelectOption value="">
                <div slot="headline">-- {lang === 'vi' ? 'Không phân loại' : 'No Topic'} --</div>
              </MdSelectOption>
              {classroomTopics.map((ct) => (
                <MdSelectOption key={ct.id || ct.topicId} value={ct.id || ct.topicId}>
                  <div slot="headline">{ct.name}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>
          )}

          {/* Submit */}
          <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-end space-x-3">
            <MdOutlinedButton type="button" onClick={onClose}>
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdOutlinedButton>
            <MdFilledButton type="submit" disabled={submitting}>
              <span className="material-symbols-outlined text-base" slot="icon">
                add_circle
              </span>
              <span>{lang === 'vi' ? 'Tạo hoạt động' : 'Create Activity'}</span>
            </MdFilledButton>
          </div>
        </form>
      </div>
    </div>
  );
}
