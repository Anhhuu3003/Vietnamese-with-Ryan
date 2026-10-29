'use client';

import React, { useState } from 'react';
import { QuizQuestion } from '@/lib/quiz-db';
import { useApp } from '@/context/AppContext';
import { MdFilledButton, MdFilledTextField } from '@/components/md3';
import { Md3RichTextViewer } from '@/components/tiptap';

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
  const content = question.content || {};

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
        {renderQuestionBody(question, content, value, onChange, disabled, lang)}
      </div>

      {/* Feedback / Explanation display (if graded or review mode) */}
      {result && (
        <div
          className={`p-4 rounded-xl border mt-3 transition-all ${
            result.isCorrect
              ? 'bg-green-500/10 border-green-500/30 text-[var(--app-text-primary)]'
              : 'bg-red-500/10 border-red-500/30 text-[var(--app-text-primary)]'
          }`}
        >
          <div className="flex items-center space-x-2 font-bold text-sm">
            <span
              className={`material-symbols-outlined text-lg ${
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
          {result.feedback && (
            <p className="text-xs mt-1.5 font-medium leading-relaxed">{result.feedback}</p>
          )}
          {result.explanation && (
            <div className="text-xs mt-1.5 text-[var(--app-text-secondary)] leading-relaxed">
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

function renderQuestionBody(
  question: QuizQuestion,
  content: any,
  value: any,
  onChange: (val: any) => void,
  disabled: boolean,
  lang: string
) {
  switch (question.qtype) {
    case 'multiple_choice':
    case 'multi_select': {
      const isMulti = Boolean(content.multiple_answers) || question.qtype === 'multi_select';
      const isHorizontal = content.layout === 'horizontal';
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
        <div className="space-y-2.5">
          {isMulti && (
            <p className="text-xs text-[var(--app-text-secondary)] font-medium mb-1">
              {lang === 'vi' ? '(Có thể chọn nhiều phương án)' : '(Select all that apply)'}
            </p>
          )}

          <div
            className={
              isHorizontal
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                : 'space-y-2.5 flex flex-col'
            }
          >
            {options.map((opt: any, idx: number) => {
              const isSelected = isMulti
                ? selectedArr.includes(opt.id)
                : value === opt.id;

              return (
                <button
                  key={opt.id || idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleOpt(opt.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start space-x-3 cursor-pointer ${
                    isSelected
                      ? 'border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-semibold shadow-xs ring-1 ring-[var(--app-primary)]'
                      : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]/50'
                  } ${disabled ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {/* Indicator Icon */}
                  <div className="pt-0.5 shrink-0">
                    {isMulti ? (
                      <div
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                          isSelected
                            ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black'
                            : 'border-[var(--app-border)]'
                        }`}
                      >
                        {isSelected && (
                          <span className="material-symbols-outlined text-sm font-bold">check</span>
                        )}
                      </div>
                    ) : (
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected
                            ? 'border-[var(--app-primary)] bg-[var(--app-primary)]'
                            : 'border-[var(--app-border)]'
                        }`}
                      >
                        {isSelected && (
                          <div className="w-2 h-2 rounded-full bg-white dark:bg-black" />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Option Content: Text, Image, Audio */}
                  <div className="flex-1 space-y-2 overflow-hidden">
                    {opt.type === 'image' && opt.image_url ? (
                      <div>
                        <img
                          src={opt.image_url}
                          alt={opt.caption || opt.text || ''}
                          className="max-h-40 rounded-xl object-contain border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)]"
                        />
                        {opt.caption && (
                          <p className="text-xs text-[var(--app-text-secondary)] mt-1.5 font-medium">
                            {opt.caption}
                          </p>
                        )}
                      </div>
                    ) : opt.type === 'audio' && opt.audio_url ? (
                      <div>
                        <audio
                          controls
                          src={opt.audio_url}
                          className="w-full h-8"
                          onClick={(e) => e.stopPropagation()}
                        />
                        {opt.caption && (
                          <p className="text-xs text-[var(--app-text-secondary)] mt-1.5 font-medium">
                            {opt.caption}
                          </p>
                        )}
                      </div>
                    ) : isHtml(opt.text) ? (
                      <div className="w-full">
                        <Md3RichTextViewer content={opt.text} />
                      </div>
                    ) : (
                      <span className="text-sm font-medium leading-relaxed block">
                        {opt.text}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    case 'true_false': {
      return (
        <div className="grid grid-cols-2 gap-4">
          {[
            { val: true, label: lang === 'vi' ? 'Đúng (True)' : 'True', icon: 'check_circle' },
            { val: false, label: lang === 'vi' ? 'Sai (False)' : 'False', icon: 'cancel' },
          ].map((item) => {
            const isSelected = value === item.val;
            return (
              <button
                key={String(item.val)}
                type="button"
                disabled={disabled}
                onClick={() => onChange(item.val)}
                className={`p-5 rounded-2xl border transition-all flex flex-col items-center justify-center space-y-2 cursor-pointer ${
                  isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-bold shadow-xs'
                    : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]/50'
                } ${disabled ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                <span className="material-symbols-outlined text-3xl">{item.icon}</span>
                <span className="text-sm font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      );
    }

    case 'fill_in_blanks': {
      // Content has text with {{blank}} markers, or blanks array
      const textWithMarkers: string = content.text || question.title;
      const parts = textWithMarkers.split(/(\{\{[^}]+\}\})/g);
      let blankIndex = 0;

      const currentAnswers = typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose text-base font-medium">
          {parts.map((part, idx) => {
            if (part.startsWith('{{') && part.endsWith('}}')) {
              const currentIdx = blankIndex++;
              return (
                <input
                  key={idx}
                  type="text"
                  disabled={disabled}
                  value={currentAnswers[currentIdx] || ''}
                  onChange={(e) =>
                    onChange({
                      ...currentAnswers,
                      [currentIdx]: e.target.value,
                    })
                  }
                  placeholder={
                    lang === 'vi'
                      ? `[chỗ trống ${currentIdx + 1}]`
                      : `[blank ${currentIdx + 1}]`
                  }
                  className="mx-1.5 px-3 py-1.5 rounded-lg border-2 border-[var(--app-primary)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] font-semibold text-sm outline-none focus:ring-2 focus:ring-[var(--app-primary)]/40 transition-all inline-block w-40 text-center"
                />
              );
            }
            return <span key={idx}>{part}</span>;
          })}
        </div>
      );
    }

    case 'open_ended': {
      const minWords = content.minWords || 5;
      const maxWords = content.maxWords || 300;
      const textVal = String(value || '');
      const words = textVal.trim() ? textVal.trim().split(/\s+/).filter(Boolean) : [];
      const wordCount = words.length;

      return (
        <div className="space-y-2">
          {content.prompt && (
            <p className="text-sm text-[var(--app-text-secondary)] font-medium mb-2">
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
          <div className="flex items-center justify-between text-xs text-[var(--app-text-secondary)] font-semibold px-1">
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
          <div className="p-5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] text-sm leading-relaxed whitespace-pre-wrap font-medium">
            <h4 className="font-bold text-base text-[var(--app-title)] mb-3 flex items-center space-x-2">
              <span className="material-symbols-outlined text-lg">article</span>
              <span>
                {lang === 'vi' ? 'Đoạn văn đọc hiểu (Reading Passage)' : 'Reading Passage'}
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
                <div className="font-bold text-sm text-[var(--app-text-primary)] mb-3">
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
      const items: string[] = content.items || [];
      const slots: Record<string, string> = content.slots || {};
      const currentMap: Record<string, string> =
        typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="space-y-4">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium">
            {lang === 'vi'
              ? 'Chọn các từ bên dưới và gắn vào chỗ trống tương ứng:'
              : 'Select words below and place into the corresponding slots:'}
          </p>
          <div className="flex flex-wrap gap-2 p-3 bg-[var(--md-sys-color-surface-container)] rounded-xl border border-[var(--app-border)]">
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                className="px-3 py-1.5 bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-lg text-xs font-semibold shadow-2xs hover:border-[var(--app-primary)] cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {Object.keys(slots).map((slotKey) => (
              <div key={slotKey} className="flex items-center space-x-3">
                <span className="text-sm font-semibold text-[var(--app-text-secondary)] min-w-[80px]">
                  {slotKey}:
                </span>
                <select
                  disabled={disabled}
                  value={currentMap[slotKey] || ''}
                  onChange={(e) => onChange({ ...currentMap, [slotKey]: e.target.value })}
                  className="p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] text-sm outline-none focus:border-[var(--app-primary)] flex-1"
                >
                  <option value="">
                    {lang === 'vi' ? '-- Chọn từ tương ứng --' : '-- Select corresponding word --'}
                  </option>
                  {items.map((item, idx) => (
                    <option key={idx} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'dropdown': {
      const dropdowns: Record<string, { options: string[]; correct: string }> =
        content.dropdowns || {};
      const currentMap = typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="space-y-3">
          {Object.entries(dropdowns).map(([key, data]) => (
            <div key={key} className="flex items-center space-x-3">
              <span className="text-sm font-semibold min-w-[90px]">{key}:</span>
              <select
                disabled={disabled}
                value={currentMap[key] || ''}
                onChange={(e) => onChange({ ...currentMap, [key]: e.target.value })}
                className="p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] text-sm outline-none focus:border-[var(--app-primary)] flex-1"
              >
                <option value="">
                  {lang === 'vi' ? '-- Chọn đáp án --' : '-- Select an answer --'}
                </option>
                {(data.options || []).map((opt, oIdx) => (
                  <option key={oIdx} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      );
    }

    case 'categorize': {
      const categories: string[] = content.categories || [];
      const items: Array<{ id: string; text: string }> = content.items || [];
      const currentMap = typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="space-y-4">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium">
            {lang === 'vi'
              ? 'Chọn nhóm phù hợp cho từng mục:'
              : 'Select the appropriate group for each item:'}
          </p>
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="font-semibold text-sm text-[var(--app-text-primary)]">
                  {item.text}
                </span>
                <select
                  disabled={disabled}
                  value={currentMap[item.id] || ''}
                  onChange={(e) => onChange({ ...currentMap, [item.id]: e.target.value })}
                  className="p-2 rounded-lg border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none focus:border-[var(--app-primary)]"
                >
                  <option value="">
                    {lang === 'vi' ? '-- Chọn nhóm --' : '-- Select group --'}
                  </option>
                  {categories.map((cat, cIdx) => (
                    <option key={cIdx} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'reorder': {
      const items: string[] = content.items || [];
      const order: string[] = Array.isArray(value) && value.length > 0 ? value : items;

      const move = (idx: number, dir: -1 | 1) => {
        if (disabled) return;
        const newOrder = [...order];
        const target = idx + dir;
        if (target < 0 || target >= newOrder.length) return;
        const temp = newOrder[idx];
        newOrder[idx] = newOrder[target];
        newOrder[target] = temp;
        onChange(newOrder);
      };

      return (
        <div className="space-y-2">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium mb-1">
            {lang === 'vi'
              ? 'Sử dụng nút mũi tên để sắp xếp lại các mục theo thứ tự chính xác:'
              : 'Use arrow buttons to rearrange items into the correct order:'}
          </p>
          {order.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] flex items-center justify-between shadow-2xs"
            >
              <div className="flex items-center space-x-3">
                <span className="w-6 h-6 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] font-bold text-xs flex items-center justify-center">
                  {idx + 1}
                </span>
                <span className="font-semibold text-sm">{item}</span>
              </div>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  onClick={() => move(idx, -1)}
                  className="p-1.5 rounded-lg border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container)] disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">arrow_upward</span>
                </button>
                <button
                  type="button"
                  disabled={disabled || idx === order.length - 1}
                  onClick={() => move(idx, 1)}
                  className="p-1.5 rounded-lg border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container)] disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">arrow_downward</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'match': {
      const pairs: Array<{ left: string; right: string }> = content.pairs || [];
      const rightOptions = pairs.map((p) => p.right).sort();
      const currentMap = typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="space-y-3">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium">
            {lang === 'vi'
              ? 'Nối các cặp ở cột trái với đáp án tương ứng ở cột phải:'
              : 'Match items on the left with corresponding options on the right:'}
          </p>
          {pairs.map((pair, pIdx) => (
            <div
              key={pIdx}
              className="p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <span className="font-semibold text-sm text-[var(--app-text-primary)]">
                {pair.left}
              </span>
              <select
                disabled={disabled}
                value={currentMap[pair.left] || ''}
                onChange={(e) => onChange({ ...currentMap, [pair.left]: e.target.value })}
                className="p-2 rounded-lg border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none focus:border-[var(--app-primary)]"
              >
                <option value="">
                  {lang === 'vi' ? '-- Chọn đáp án nối --' : '-- Select match --'}
                </option>
                {rightOptions.map((opt, oIdx) => (
                  <option key={oIdx} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      );
    }

    case 'hot_text': {
      const tokens: string[] = content.tokens || (question.title || '').split(/\s+/);
      const selectedIndices: number[] = Array.isArray(value) ? value : [];

      const toggleToken = (idx: number) => {
        if (disabled) return;
        if (selectedIndices.includes(idx)) {
          onChange(selectedIndices.filter((x) => x !== idx));
        } else {
          onChange([...selectedIndices, idx]);
        }
      };

      return (
        <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium mb-3">
            {lang === 'vi'
              ? 'Nhấn vào các từ/câu để tô sáng (chọn đáp án):'
              : 'Click words/phrases to highlight (select answers):'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {tokens.map((token, idx) => {
              const isSelected = selectedIndices.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleToken(idx)}
                  className={`px-2 py-1 rounded-md text-sm font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--app-primary)] text-white dark:text-black font-bold shadow-xs'
                      : 'hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)]'
                  }`}
                >
                  {token}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    case 'match_table_grid': {
      const rows: string[] = content.rows || [];
      const columns: string[] = content.columns || [];
      const currentGrid: Record<string, string> =
        typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="overflow-x-auto border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)]">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
              <tr>
                <th className="p-3 font-bold text-[var(--app-text-primary)]">
                  {lang === 'vi' ? 'Mục' : 'Item'}
                </th>
                {columns.map((col, cIdx) => (
                  <th
                    key={cIdx}
                    className="p-3 text-center font-bold text-[var(--app-text-primary)]"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-[var(--app-border)] last:border-0">
                  <td className="p-3 font-semibold text-[var(--app-text-primary)]">{row}</td>
                  {columns.map((col, cIdx) => {
                    const isChecked = currentGrid[row] === col;
                    return (
                      <td key={cIdx} className="p-3 text-center">
                        <input
                          type="radio"
                          name={`grid_row_${rIdx}`}
                          disabled={disabled}
                          checked={isChecked}
                          onChange={() => onChange({ ...currentGrid, [row]: col })}
                          className="w-4 h-4 text-[var(--app-primary)] cursor-pointer"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case 'labeling': {
      const pins: Array<{ id: string; label: string; x: number; y: number }> =
        content.pins || [];
      const availableLabels: string[] = content.labels || pins.map((p) => p.label);
      const currentPins: Record<string, string> =
        typeof value === 'object' && value !== null ? value : {};

      return (
        <div className="space-y-4">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium">
            {lang === 'vi'
              ? 'Chọn nhãn chính xác cho từng vị trí được đánh dấu trên hình ảnh:'
              : 'Select the correct label for each marked position on the image:'}
          </p>
          <div className="space-y-2.5">
            {pins.map((pin) => (
              <div
                key={pin.id}
                className="p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] flex items-center justify-between"
              >
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center">
                    {pin.id}
                  </span>
                  <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                    {lang === 'vi' ? `(Vị trí ${pin.id})` : `(Position ${pin.id})`}
                  </span>
                </div>
                <select
                  disabled={disabled}
                  value={currentPins[pin.id] || ''}
                  onChange={(e) => onChange({ ...currentPins, [pin.id]: e.target.value })}
                  className="p-2 rounded-lg border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none focus:border-[var(--app-primary)]"
                >
                  <option value="">
                    {lang === 'vi' ? '-- Chọn nhãn --' : '-- Select label --'}
                  </option>
                  {availableLabels.map((lbl, lIdx) => (
                    <option key={lIdx} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'hotspot': {
      const hotspots: Array<{ id: string; name: string }> = content.hotspots || [];
      const selectedArr: string[] = Array.isArray(value) ? value : value ? [value] : [];

      const toggleHotspot = (id: string) => {
        if (disabled) return;
        if (selectedArr.includes(id)) {
          onChange(selectedArr.filter((x) => x !== id));
        } else {
          onChange([...selectedArr, id]);
        }
      };

      return (
        <div className="space-y-3">
          <p className="text-xs text-[var(--app-text-secondary)] font-medium">
            {lang === 'vi'
              ? 'Chọn điểm nóng / khu vực chính xác:'
              : 'Select the correct hotspot / region:'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {hotspots.map((hs) => {
              const isSelected = selectedArr.includes(hs.id);
              return (
                <button
                  key={hs.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleHotspot(hs.id)}
                  className={`p-3 rounded-xl border transition-all text-xs font-bold cursor-pointer flex items-center justify-center space-x-2 ${
                    isSelected
                      ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black shadow-xs'
                      : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]/50'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {isSelected ? 'check_circle' : 'adjust'}
                  </span>
                  <span>{hs.name || (lang === 'vi' ? `Khu vực ${hs.id}` : `Region ${hs.id}`)}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    default:
      return <div>Unsupported question type: {question.qtype}</div>;
  }
}
