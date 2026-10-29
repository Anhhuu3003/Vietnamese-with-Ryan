'use client';

import React, { useState } from 'react';
import { QuizQuestion } from '@/lib/quiz-db';
import { useApp } from '@/context/AppContext';
import { MdFilledButton, MdFilledTextField } from '@/components/md3';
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
          <div className="flex items-center justify-between">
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

            {question.qtype === 'open_ended' && (
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-2xs">
                <span className="material-symbols-outlined text-xs">auto_awesome</span>
                <span>Gemini AI</span>
              </span>
            )}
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
            { val: true, label: lang === 'vi' ? 'Đúng' : 'True', icon: 'check_circle' },
            { val: false, label: lang === 'vi' ? 'Sai' : 'False', icon: 'cancel' },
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
        />
      );
    }

    default:
      return <div>Unsupported question type: {question.qtype}</div>;
  }
}
