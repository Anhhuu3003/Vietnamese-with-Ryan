'use client';

import React, { useState, useRef } from 'react';
import { QuizQuestion, BlankItem, normalizeBlanks } from '@/lib/quiz-db';
import { removeVietnameseAccents } from '@/lib/quiz-grader';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdFilledTextField,
  MdRadio,
  MdCheckbox,
} from '@/components/md3';
import { Md3RichTextViewer } from '@/components/tiptap';
import {
  DragAndDropRenderer,
  DropdownRenderer,
  CategorizeRenderer,
  ReorderRenderer,
  MatchRenderer,
  HotTextRenderer,
  MatchTableGridRenderer,
  LabelingRenderer,
  HotspotRenderer,
} from './QuestionInteractiveRenderers';

const isHtml = (str?: string | null): boolean => Boolean(str && /<[a-z][\s\S]*>/i.test(str));

interface QuestionRendererProps {
  question: QuizQuestion;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  result?: {
    isCorrect?: boolean;
    score?: number;
    feedback?: string;
    explanation?: string;
  };
}

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function QuestionRenderer({
  question,
  value,
  onChange,
  disabled = false,
  result,
}: QuestionRendererProps) {
  const { lang } = useApp();
  const [showHint, setShowHint] = useState(false);
  const content = question.content || {};
  const hintText = question.hint || content.hint;

  return (
    <div className="flex flex-col space-y-4">
      {/* Audio player if audio_url provided */}
      {question.audio_url && (
        <div className="flex items-center space-x-3 p-3 bg-[var(--md-sys-color-surface-container)] rounded-xl border border-[var(--app-border)]">
          <span className="material-symbols-outlined text-[var(--app-primary)] text-2xl">
            volume_up
          </span>
          <audio controls src={question.audio_url} className="w-full h-8" />
        </div>
      )}

      {/* Image if image_url provided */}
      {question.image_url && (
        <div className="rounded-xl overflow-hidden border border-[var(--app-border)] max-h-72 flex items-center justify-center bg-[var(--md-sys-color-surface-container-low)]">
          <img
            src={question.image_url}
            alt={question.title}
            className="max-h-72 object-contain"
          />
        </div>
      )}

      {/* Video player if video_url or content.video_url provided */}
      {(question.video_url || content.video_url) && (
        <div className="rounded-2xl overflow-hidden border border-[var(--app-border)] bg-black shadow-xs">
          {(() => {
            const vUrl = question.video_url || content.video_url;
            const ytEmbed = getYouTubeEmbedUrl(vUrl);
            if (ytEmbed) {
              return (
                <iframe
                  src={ytEmbed}
                  title={question.title}
                  className="w-full aspect-video border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              );
            }
            return (
              <video
                controls
                src={vUrl}
                className="w-full max-h-80 object-contain mx-auto"
              />
            );
          })()}
        </div>
      )}

      {/* Question Type Specific Renderer */}
      <div className="pt-2">
        {renderQuestionBody(question, content, value, onChange, disabled, lang, result)}
      </div>

      {/* Question Hint (Available for all question types) */}
      {hintText && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 transition-all cursor-pointer select-none"
          >
            <span className="material-symbols-outlined text-base">tips_and_updates</span>
            <span>
              {showHint
                ? lang === 'vi'
                  ? 'Ẩn gợi ý'
                  : 'Hide hint'
                : lang === 'vi'
                ? 'Gợi ý làm bài'
                : 'Need a hint?'}
            </span>
          </button>

          {showHint && (
            <div className="mt-2.5 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 text-sm sm:text-base text-[var(--app-text-primary)] animate-fadeIn space-y-1.5">
              <div className="font-bold text-base text-amber-600 dark:text-amber-400 flex items-center space-x-1.5">
                <span className="material-symbols-outlined text-base">lightbulb</span>
                <span>{lang === 'vi' ? 'Gợi ý:' : 'Hint:'}</span>
              </div>
              {isHtml(hintText) ? (
                <Md3RichTextViewer content={hintText} />
              ) : (
                <p className="leading-relaxed whitespace-pre-wrap">{hintText}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Feedback / Explanation display (if graded or review mode) */}
      {result && (
        <div
          className={`p-4 rounded-xl border mt-3 transition-all ${
            result.isCorrect
              ? 'bg-green-500/10 border-green-500/30 text-[var(--app-text-primary)]'
              : 'bg-red-500/10 border-red-500/30 text-[var(--app-text-primary)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 font-bold text-base sm:text-lg">
              <span
                className={`material-symbols-outlined text-xl ${
                  result.isCorrect ? 'text-green-600 dark:text-green-400' : 'text-[var(--app-primary)]'
                }`}
              >
                {result.isCorrect ? 'check_circle' : 'cancel'}
              </span>
              <span className="text-[var(--app-title)]">
                {result.isCorrect
                  ? lang === 'vi'
                    ? 'Chính xác'
                    : 'Correct'
                  : lang === 'vi'
                  ? 'Chưa chính xác'
                  : 'Incorrect'}{' '}
                ({lang === 'vi' ? 'Điểm: ' : 'Score: '}
                {result.score ?? 0})
              </span>
            </div>

            {question.qtype === 'open_ended' && (
              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-black bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-2xs">
                <span className="material-symbols-outlined text-xs">auto_awesome</span>
                <span>Gemini AI</span>
              </span>
            )}
          </div>
          {result.feedback && (
            <p className="text-sm sm:text-base mt-2 font-medium leading-relaxed">{result.feedback}</p>
          )}
          {result.explanation && (
            <div className="text-sm sm:text-base mt-2 text-[var(--app-text-secondary)] leading-relaxed">
              <strong className="text-[var(--app-title)]">{lang === 'vi' ? 'Giải thích: ' : 'Explanation: '}</strong>
              {isHtml(result.explanation) ? (
                <div className="mt-1">
                  <Md3RichTextViewer content={result.explanation} />
                </div>
              ) : (
                <span>{result.explanation}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SeparateBoxesInput({
  blank,
  value,
  onChange,
  disabled,
  isCorrect,
  showFeedback,
}: {
  blank: BlankItem;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  isCorrect?: boolean;
  showFeedback?: boolean;
}) {
  const target = blank.answer || '';
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const chars = target.split('');
  const currentChars = (value || '').padEnd(chars.length, ' ').split('');

  const handleCharChange = (charIndex: number, newChar: string) => {
    if (disabled) return;
    const nextArr = [...currentChars];
    nextArr[charIndex] = newChar;
    const combined = nextArr.join('');
    onChange(combined.trimEnd());

    // Auto advance if character entered
    if (newChar && charIndex < chars.length - 1) {
      let nextIdx = charIndex + 1;
      while (nextIdx < chars.length && chars[nextIdx] === ' ') {
        nextIdx++;
      }
      if (nextIdx < chars.length && inputRefs.current[nextIdx]) {
        inputRefs.current[nextIdx]?.focus();
      }
    }
  };

  const handleKeyDown = (charIndex: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!currentChars[charIndex] || currentChars[charIndex] === ' ') {
        let prevIdx = charIndex - 1;
        while (prevIdx >= 0 && chars[prevIdx] === ' ') {
          prevIdx--;
        }
        if (prevIdx >= 0 && inputRefs.current[prevIdx]) {
          inputRefs.current[prevIdx]?.focus();
        }
      }
    } else if (e.key === 'ArrowLeft') {
      let prevIdx = charIndex - 1;
      while (prevIdx >= 0 && chars[prevIdx] === ' ') prevIdx--;
      if (prevIdx >= 0 && inputRefs.current[prevIdx]) {
        inputRefs.current[prevIdx]?.focus();
      }
    } else if (e.key === 'ArrowRight') {
      let nextIdx = charIndex + 1;
      while (nextIdx < chars.length && chars[nextIdx] === ' ') nextIdx++;
      if (nextIdx < chars.length && inputRefs.current[nextIdx]) {
        inputRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div className="inline-flex items-center flex-wrap gap-1.5 my-1 align-middle">
      {chars.map((targetChar, idx) => {
        if (targetChar === ' ') {
          return <div key={idx} className="w-3 sm:w-4" />;
        }
        const charVal = currentChars[idx] === ' ' ? '' : (currentChars[idx] || '');
        return (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            maxLength={1}
            disabled={disabled}
            value={charVal}
            onChange={(e) => handleCharChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={`w-9 h-11 sm:w-10 sm:h-12 text-center text-base sm:text-lg font-bold rounded-xl border-2 transition-all outline-none uppercase select-none ${
              showFeedback
                ? isCorrect
                  ? 'border-emerald-600 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-red-600 bg-red-500/10 text-red-600 dark:text-red-400'
                : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] focus:border-[var(--app-primary)] focus:bg-[var(--md-sys-color-primary-container)]'
            } ${disabled ? 'cursor-default' : ''}`}
          />
        );
      })}
    </div>
  );
}

function renderQuestionBody(
  question: QuizQuestion,
  content: any,
  value: any,
  onChange: (val: any) => void,
  disabled: boolean,
  lang: string,
  result?: any
) {
  switch (question.qtype) {
    case 'multiple_choice':
    case 'multi_select': {
      const isMulti = Boolean(content.multiple_answers) || question.qtype === 'multi_select';
      const selectedArr: string[] = Array.isArray(value) ? value : (value ? [String(value)] : []);

      const toggleOpt = (id: string) => {
        if (disabled) return;
        if (isMulti) {
          if (selectedArr.includes(id)) {
            onChange(selectedArr.filter((x) => x !== id));
          } else {
            onChange([...selectedArr, id]);
          }
        } else {
          onChange(id);
        }
      };

      const options: any[] = content.options || [];

      return (
        <div className="space-y-3">
          {isMulti && (
            <p className="text-sm sm:text-base text-[var(--app-text-secondary)] font-medium mb-1.5">
              {lang === 'vi' ? '(Có thể chọn nhiều phương án)' : '(Select all that apply)'}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {options.map((opt: any, idx: number) => {
              const isSelected = isMulti
                ? selectedArr.includes(opt.id)
                : value === opt.id;
              const letter = String.fromCharCode(65 + idx);

              // Graded feedback check
              let feedbackClasses = '';
              let isCorrectAnswer = false;
              if (result) {
                const correctArr: string[] = Array.isArray(content.correctAnswers)
                  ? content.correctAnswers
                  : content.correctAnswer ? [String(content.correctAnswer)] : [];
                isCorrectAnswer = correctArr.includes(opt.id);

                if (isCorrectAnswer) {
                  feedbackClasses = 'border-2 border-emerald-600 dark:border-emerald-400 bg-emerald-500/15 dark:bg-emerald-950/25 ring-1 ring-emerald-500/30';
                } else if (isSelected && !isCorrectAnswer) {
                  feedbackClasses = 'border-2 border-red-600 dark:border-red-400 bg-red-500/15 dark:bg-red-950/25 ring-1 ring-red-500/30';
                }
              }

              return (
                <div
                  key={opt.id || idx}
                  onClick={() => toggleOpt(opt.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col justify-between min-h-[140px] cursor-pointer select-none relative ${
                    feedbackClasses
                      ? feedbackClasses
                      : isSelected
                      ? 'border-2 border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-semibold shadow-xs ring-1 ring-[var(--app-primary)]'
                      : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-title)]/40 hover:bg-[var(--md-sys-color-surface-container-low)]'
                  } ${disabled ? 'cursor-default' : ''}`}
                >
                  {/* Top Action Row: MD3 Radio / Checkbox (Left) & Feedback Badge (Right) */}
                  <div className="flex items-center justify-between pb-2 mb-1 border-b border-[var(--app-border)]/50">
                    <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                      {isMulti ? (
                        <MdCheckbox
                          checked={isSelected}
                          onChange={() => toggleOpt(opt.id)}
                          disabled={disabled}
                        />
                      ) : (
                        <MdRadio
                          name={`mc_${question.id}`}
                          checked={isSelected}
                          onChange={() => toggleOpt(opt.id)}
                          disabled={disabled}
                        />
                      )}
                    </div>

                    {/* Graded indicator badge if reviewed */}
                    {result && isCorrectAnswer && (
                      <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold shadow-2xs">
                        <span className="material-symbols-outlined text-xs">check_circle</span>
                        <span>{lang === 'vi' ? 'Đáp án đúng' : 'Correct'}</span>
                      </span>
                    )}
                    {result && isSelected && !isCorrectAnswer && (
                      <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-bold shadow-2xs">
                        <span className="material-symbols-outlined text-xs">cancel</span>
                        <span>{lang === 'vi' ? 'Đã chọn sai' : 'Incorrect choice'}</span>
                      </span>
                    )}
                  </div>

                  {/* Option Content: Image + Text */}
                  <div className="flex-1 flex flex-col justify-center space-y-2 py-1 text-center">
                    {(opt.image_url || (opt.type === 'image' && opt.image_url)) && (
                      <div className="rounded-xl overflow-hidden border border-[var(--app-border)] max-h-32 flex items-center justify-center bg-[var(--md-sys-color-surface-container-low)] my-1">
                        <img
                          src={opt.image_url}
                          alt={opt.caption || opt.text || ''}
                          className="max-h-32 object-contain"
                        />
                      </div>
                    )}

                    {opt.text && (
                      <div className="text-base sm:text-[17px] font-semibold leading-relaxed">
                        {isHtml(opt.text) ? (
                          <Md3RichTextViewer content={opt.text} />
                        ) : (
                          <span>{opt.text}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'true_false': {
      const items = [
        { val: true, label: lang === 'vi' ? 'Đúng' : 'True', icon: 'check_circle' },
        { val: false, label: lang === 'vi' ? 'Sai' : 'False', icon: 'cancel' },
      ];

      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
          {items.map((item) => {
            const isSelected = value === item.val || String(value) === String(item.val);
            const isCorrectAnswer =
              content.correctAnswer === item.val ||
              String(content.correctAnswer) === String(item.val) ||
              (content.correctAnswer === undefined && item.val === true);

            let feedbackClasses = '';
            if (result) {
              if (isCorrectAnswer) {
                feedbackClasses =
                  'border-2 border-emerald-600 dark:border-emerald-400 bg-emerald-500/15 dark:bg-emerald-950/25 ring-1 ring-emerald-500/30';
              } else if (isSelected && !isCorrectAnswer) {
                feedbackClasses =
                  'border-2 border-red-600 dark:border-red-400 bg-red-500/15 dark:bg-red-950/25 ring-1 ring-red-500/30';
              }
            }

            return (
              <div
                key={String(item.val)}
                onClick={() => !disabled && onChange(item.val)}
                className={`w-full text-left p-5 rounded-2xl border transition-all flex flex-col justify-between min-h-[160px] select-none relative ${
                  feedbackClasses
                    ? feedbackClasses
                    : isSelected
                    ? 'border-2 border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-semibold shadow-xs ring-1 ring-[var(--app-primary)]'
                    : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-title)]/40 hover:bg-[var(--md-sys-color-surface-container-low)]'
                } ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
              >
                {/* Top Action Row: MD3 Radio (Left) & Feedback Badge (Right) */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--app-border)]/50">
                  <div className="flex items-center space-x-2">
                    <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                      <MdRadio
                        name={`tf_${question.id}`}
                        checked={isSelected}
                        onChange={() => !disabled && onChange(item.val)}
                        disabled={disabled}
                      />
                    </div>
                    <span className="font-bold text-base text-[var(--app-title)]">
                      {item.label}
                    </span>
                  </div>

                  {/* Graded indicator badge if reviewed */}
                  {result && isCorrectAnswer && (
                    <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold shadow-2xs">
                      <span className="material-symbols-outlined text-xs">check_circle</span>
                      <span>{lang === 'vi' ? 'Đáp án đúng' : 'Correct'}</span>
                    </span>
                  )}
                  {result && isSelected && !isCorrectAnswer && (
                    <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-bold shadow-2xs">
                      <span className="material-symbols-outlined text-xs">cancel</span>
                      <span>{lang === 'vi' ? 'Đã chọn sai' : 'Incorrect choice'}</span>
                    </span>
                  )}
                </div>

                {/* Body: Prominent Icon & Label */}
                <div className="flex-1 flex flex-col items-center justify-center py-4 space-y-2">
                  <span
                    className={`material-symbols-outlined text-4xl ${
                      item.val ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-lg font-bold text-[var(--app-title)]">
                    {item.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    case 'fill_in_blanks': {
      const blanks = normalizeBlanks(content.blanks);
      const ignoreAccents = content.ignore_accent_marks !== false;
      const textWithMarkers: string = content.text || question.title || '';
      const hasInlineMarkers = textWithMarkers.includes('{{');
      const parts = hasInlineMarkers ? textWithMarkers.split(/(\{\{[^}]+\}\})/g) : [];
      let blankIndex = 0;

      const currentAnswers: Record<string | number, string> =
        typeof value === 'object' && value !== null ? value : {};

      const checkBlankCorrect = (blank: BlankItem, idx: number): boolean => {
        if (!result) return false;
        const studentRaw = String(currentAnswers[idx] || '').trim();
        const acceptableAnswers = [
          blank.answer,
          ...(blank.separate_boxes ? [] : blank.alternatives || []),
        ]
          .map((a) => String(a).trim())
          .filter(Boolean);

        for (const target of acceptableAnswers) {
          if (ignoreAccents) {
            if (
              removeVietnameseAccents(studentRaw.toLowerCase()) ===
              removeVietnameseAccents(target.toLowerCase())
            ) {
              return true;
            }
          } else {
            if (studentRaw.toLowerCase() === target.toLowerCase()) {
              return true;
            }
          }
        }
        return false;
      };

      const renderBlankControl = (blank: BlankItem, idx: number) => {
        const studentVal = currentAnswers[idx] || '';
        const isBlankCorrect = checkBlankCorrect(blank, idx);
        const showFeedback = Boolean(result);

        if (blank.separate_boxes) {
          return (
            <span key={blank.id || idx} className="inline-block mx-1.5 my-1 align-middle">
              <SeparateBoxesInput
                blank={blank}
                value={studentVal}
                onChange={(val) => onChange({ ...currentAnswers, [idx]: val })}
                disabled={disabled}
                isCorrect={isBlankCorrect}
                showFeedback={showFeedback}
              />
              {showFeedback && !isBlankCorrect && (
                <span className="block text-[11px] font-bold text-red-500 mt-1">
                  ✓ {blank.answer}
                </span>
              )}
            </span>
          );
        }

        return (
          <span key={blank.id || idx} className="inline-block mx-1.5 my-1 align-middle min-w-[150px] max-w-[240px]">
            <MdFilledTextField
              disabled={disabled}
              value={studentVal}
              onInput={(e: any) =>
                onChange({
                  ...currentAnswers,
                  [idx]: e.target.value,
                })
              }
              label={
                lang === 'vi'
                  ? `Chỗ trống ${idx + 1}`
                  : `Blank ${idx + 1}`
              }
              error={Boolean(showFeedback && !isBlankCorrect)}
              errorText={
                showFeedback && !isBlankCorrect
                  ? `✓ ${blank.answer}${blank.alternatives?.length ? ` (${blank.alternatives.join(', ')})` : ''}`
                  : undefined
              }
              style={{ width: '100%' }}
            />
            {showFeedback && isBlankCorrect && (
              <span className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 text-center">
                ✓ {lang === 'vi' ? 'Chính xác' : 'Correct'}
              </span>
            )}
          </span>
        );
      };

      if (hasInlineMarkers) {
        return (
          <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose text-base font-medium space-y-2">
            {parts.map((part, pIdx) => {
              if (part.startsWith('{{') && part.endsWith('}}')) {
                const currentIdx = blankIndex++;
                const b = blanks[currentIdx] || {
                  id: `blank_${currentIdx}`,
                  answer: part.slice(2, -2).split('|')[0].trim(),
                  alternatives: part.slice(2, -2).split('|').slice(1).map((s) => s.trim()),
                  separate_boxes: false,
                };
                return renderBlankControl(b, currentIdx);
              }
              const cleanPart = part.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
              return <span key={pIdx}>{cleanPart}</span>;
            })}
          </div>
        );
      }

      // Block list when no inline markers in title
      return (
        <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
          <div className="grid grid-cols-1 gap-3">
            {blanks.map((b, idx) => (
              <div
                key={b.id || idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)]"
              >
                <span className="font-bold text-sm sm:text-base text-[var(--app-title)] shrink-0">
                  {lang === 'vi' ? `Chỗ trống ${idx + 1}:` : `Blank ${idx + 1}:`}
                </span>
                <div className="flex-1 flex justify-start sm:justify-end">
                  {renderBlankControl(b, idx)}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'open_ended': {
      const minWords = content.minWords !== undefined ? Number(content.minWords) : 5;
      const maxWords = content.maxWords !== undefined ? Number(content.maxWords) : 100;
      const textVal = String(value || '');
      const words = textVal.trim() ? textVal.trim().split(/\s+/).filter(Boolean) : [];
      const wordCount = words.length;

      return (
        <div className="space-y-2">
          {content.prompt && (
            <p className="text-base text-[var(--app-text-secondary)] font-medium mb-2">
              {content.prompt}
            </p>
          )}
          <MdFilledTextField
            type="textarea"
            rows={5}
            disabled={disabled}
            value={textVal}
            onInput={(e: any) => onChange(e.target.value)}
            placeholder={
              lang === 'vi'
                ? 'Nhập câu trả lời tự luận của bạn tại đây...'
                : 'Enter your open-ended response here...'
            }
            style={{ width: '100%' }}
          />
          <div className="flex items-center justify-between text-sm text-[var(--app-text-secondary)] font-semibold px-1">
            <span>
              {lang === 'vi'
                ? `Giới hạn từ: ${minWords} - ${maxWords} từ`
                : `Word limit: ${minWords} - ${maxWords} words`}
            </span>
            <span
              className={
                wordCount < minWords || wordCount > maxWords
                  ? 'text-[var(--app-primary)]'
                  : 'text-[var(--app-text-primary)]'
              }
            >
              {wordCount} {lang === 'vi' ? 'từ' : 'words'}
            </span>
          </div>
        </div>
      );
    }

    case 'passage': {
      const children: QuizQuestion[] = content.questions || [];
      const currentAnswers = typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="space-y-6">
          {/* Reading text box */}
          <div className="p-5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] text-base sm:text-[17px] leading-relaxed whitespace-pre-wrap font-medium">
            <h4 className="font-bold text-lg sm:text-xl text-[var(--app-title)] mb-3 flex items-center space-x-2">
              <span className="material-symbols-outlined text-xl">article</span>
              <span>
                {lang === 'vi' ? 'Đoạn văn đọc hiểu' : 'Reading Passage'}
              </span>
            </h4>
            {isHtml(content.passage || content.passageText || content.text) ? (
              <Md3RichTextViewer content={content.passage || content.passageText || content.text} />
            ) : (
              content.passage || content.passageText || content.text
            )}
          </div>

          {/* Child questions */}
          <div className="space-y-5">
            {children.map((child, cIdx) => (
              <div
                key={child.id || cIdx}
                className="p-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)]"
              >
                <div className="font-bold text-base sm:text-lg text-[var(--app-text-primary)] mb-3">
                  {lang === 'vi' ? `Câu ${cIdx + 1}` : `Question ${cIdx + 1}`}: {child.title}
                </div>
                {renderQuestionBody(
                  child,
                  child.content,
                  currentAnswers[child.id],
                  (val) => onChange({ ...currentAnswers, [child.id]: val }),
                  disabled,
                  lang
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'drag_and_drop': {
      return (
        <DragAndDropRenderer
          question={question}
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
        />
      );
    }

    case 'dropdown': {
      return (
        <DropdownRenderer
          question={question}
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
          result={result}
        />
      );
    }

    case 'categorize': {
      return (
        <CategorizeRenderer
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
          result={result}
        />
      );
    }

    case 'reorder': {
      return (
        <ReorderRenderer
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
        />
      );
    }

    case 'match': {
      return (
        <MatchRenderer
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
        />
      );
    }

    case 'hot_text': {
      return (
        <HotTextRenderer
          question={question}
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
        />
      );
    }

    case 'match_table_grid': {
      return (
        <MatchTableGridRenderer
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
        />
      );
    }

    case 'labeling': {
      return (
        <LabelingRenderer
          question={question}
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
          result={result}
        />
      );
    }

    case 'hotspot': {
      return (
        <HotspotRenderer
          question={question}
          content={content}
          value={value}
          onChange={onChange}
          disabled={disabled}
          lang={lang}
          result={result}
        />
      );
    }

    default:
      return <div>Unsupported question type: {question.qtype}</div>;
  }
}
