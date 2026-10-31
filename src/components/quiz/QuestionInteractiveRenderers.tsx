'use client';

import React, { useState, useMemo } from 'react';
import { QuizQuestion } from '@/lib/quiz-db';
import { MdFilledSelect, MdSelectOption, MdRadio } from '@/components/md3';

// ----------------------------------------------------
// 1. Drag & Drop Renderer
// ----------------------------------------------------
export function DragAndDropRenderer({
  question,
  content,
  value,
  onChange,
  disabled,
  lang,
}: {
  question: QuizQuestion;
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
}) {
  const currentMap: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};
  const [selectedWord, setSelectedWord] = useState<string | null>(null);

  const rawText: string = content.text || question.title || '';
  const parts = rawText.split(/(\{\{[^}]+\}\})/g);

  // Extract all blank slots
  const blanks: string[] = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let match;
  while ((match = regex.exec(rawText)) !== null) {
    blanks.push(match[1].trim());
  }

  // All word choices (correct + distractors)
  const allItems: string[] = useMemo(() => {
    if (Array.isArray(content.items) && content.items.length > 0) {
      return content.items;
    }
    const dist: string[] = content.distractors || [];
    return Array.from(new Set([...blanks, ...dist]));
  }, [content.items, content.distractors, rawText]);

  // Placed words
  const placedWords = Object.values(currentMap).filter(Boolean);

  const handlePlaceWord = (slotIdx: number, word: string) => {
    if (disabled) return;
    onChange({
      ...currentMap,
      [slotIdx]: word,
    });
    setSelectedWord(null);
  };

  const handleRemoveWord = (slotIdx: number) => {
    if (disabled) return;
    const nextMap = { ...currentMap };
    delete nextMap[slotIdx];
    onChange(nextMap);
  };

  let slotCounter = 0;

  return (
    <div className="space-y-4">
      {/* Sentence with Drop Slots */}
      <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose text-base font-medium">
        {parts.map((part, pIdx) => {
          if (part.startsWith('{{') && part.endsWith('}}')) {
            const currentSlot = slotCounter++;
            const filledWord = currentMap[currentSlot];

            return (
              <span
                key={pIdx}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const word = e.dataTransfer.getData('text/plain');
                  if (word) handlePlaceWord(currentSlot, word);
                }}
                onClick={() => {
                  if (selectedWord) {
                    handlePlaceWord(currentSlot, selectedWord);
                  }
                }}
                className={`inline-flex items-center gap-1 mx-1.5 px-3 py-1 rounded-xl transition-all cursor-pointer ${
                  filledWord
                    ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-bold border border-[var(--app-primary)] shadow-2xs'
                    : selectedWord
                    ? 'border-2 border-dashed border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)]/30 text-[var(--app-primary)] animate-pulse'
                    : 'border-2 border-dashed border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] hover:border-[var(--app-primary)]/50'
                }`}
              >
                {filledWord ? (
                  <>
                    <span>{filledWord}</span>
                    {!disabled && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveWord(currentSlot);
                        }}
                        className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer ml-1"
                        title={lang === 'vi' ? 'Gỡ từ' : 'Remove word'}
                      >
                        <span className="material-symbols-outlined text-xs">close</span>
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-xs font-semibold opacity-70">
                    {lang === 'vi' ? `[Thả vào đây ${currentSlot + 1}]` : `[Drop slot ${currentSlot + 1}]`}
                  </span>
                )}
              </span>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </div>

      {/* Word Pool / Draggable Bank */}
      <div className="p-4 bg-[var(--md-sys-color-surface-container-low)] rounded-2xl border border-[var(--app-border)] space-y-2">
        <span className="text-sm sm:text-base font-bold text-[var(--app-title)] flex items-center space-x-1.5">
          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
            drag_indicator
          </span>
          <span>
            {lang === 'vi'
              ? 'Ngân hàng từ vựng (Kéo thả hoặc nhấp chọn để điền):'
              : 'Word Bank (Drag & drop or click to place):'}
          </span>
        </span>

        <div className="flex flex-wrap gap-2 pt-1">
          {allItems.map((item, idx) => {
            const isPlaced = placedWords.includes(item);
            const isSelected = selectedWord === item;

            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                draggable={!disabled && !isPlaced}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', item);
                  setSelectedWord(item);
                }}
                onClick={() => {
                  if (isPlaced) return;
                  setSelectedWord(isSelected ? null : item);
                }}
                className={`px-3.5 py-1.5 rounded-xl border text-sm font-bold transition-all ${
                  isPlaced
                    ? 'opacity-40 border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] line-through cursor-not-allowed'
                    : isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black shadow-md ring-2 ring-[var(--app-primary)]/40 cursor-pointer'
                    : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)] shadow-2xs cursor-grab active:cursor-grabbing'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 2. Dropdown Renderer
// ----------------------------------------------------
export function DropdownRenderer({
  question,
  content,
  value,
  onChange,
  disabled,
  lang,
  result,
}: {
  question: QuizQuestion;
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
  result?: any;
}) {
  const currentMap: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};

  const rawText: string = content.text || question.title || '';
  const parts = rawText.split(/(\{\{[^}]+\}\})/g);

  // Extract all blank slots
  const blanks: string[] = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let match;
  while ((match = regex.exec(rawText)) !== null) {
    blanks.push(match[1].trim());
  }

  // All choices
  const allItems: string[] = useMemo(() => {
    if (Array.isArray(content.items) && content.items.length > 0) {
      return content.items;
    }
    const dist: string[] = content.distractors || [];
    return Array.from(new Set([...blanks, ...dist]));
  }, [content.items, content.distractors, rawText]);

  let slotCounter = 0;

  return (
    <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose text-base font-medium space-y-2">
      {parts.map((part, pIdx) => {
        if (part.startsWith('{{') && part.endsWith('}}')) {
          const currentSlot = slotCounter++;
          const selectedVal = currentMap[currentSlot] || '';
          const correctAns = blanks[currentSlot] || content.dropdowns?.[currentSlot]?.correct || '';

          // Options can be custom per dropdown or from all items
          const options = content.dropdowns?.[currentSlot]?.options || allItems;
          const isWrong = Boolean(result && selectedVal && selectedVal !== correctAns);
          const isRight = Boolean(result && selectedVal && selectedVal === correctAns);

          return (
            <span key={pIdx} className="inline-block mx-1.5 my-1 align-middle min-w-[150px] max-w-[240px]">
              <MdFilledSelect
                disabled={disabled}
                value={selectedVal}
                onChange={(e: any) =>
                  onChange({
                    ...currentMap,
                    [currentSlot]: e.target.value,
                  })
                }
                error={isWrong}
                errorText={isWrong ? `✓ ${correctAns}` : undefined}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="">
                  <div slot="headline">
                    {lang === 'vi' ? '-- Chọn --' : '-- Select --'}
                  </div>
                </MdSelectOption>
                {options.map((opt: string, oIdx: number) => (
                  <MdSelectOption key={oIdx} value={opt}>
                    <div slot="headline">{opt}</div>
                  </MdSelectOption>
                ))}
              </MdFilledSelect>
              {isRight && (
                <span className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 text-center">
                  ✓ {lang === 'vi' ? 'Chính xác' : 'Correct'}
                </span>
              )}
            </span>
          );
        }
        const cleanPart = part.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
        return <span key={pIdx}>{cleanPart}</span>;
      })}
    </div>
  );
}

// ----------------------------------------------------
// 3. Categorize Renderer
// ----------------------------------------------------
export function CategorizeRenderer({
  content,
  value,
  onChange,
  disabled,
  lang,
  result,
}: {
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
  result?: any;
}) {
  const currentMap: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Strictly sanitize categories
  const categories: string[] = useMemo(() => {
    return Array.isArray(content?.categories)
      ? content.categories
          .map((c: any) => (typeof c === 'string' ? c.trim() : ''))
          .filter(Boolean)
      : [];
  }, [content?.categories]);

  // Strictly sanitize items: eliminate strings, non-objects, empty texts, or orphaned categories
  const items: Array<{ id: string; text: string; correctCategory: string }> = useMemo(() => {
    if (!Array.isArray(content?.items)) return [];
    return content.items
      .filter(
        (i: any) =>
          i &&
          typeof i === 'object' &&
          !Array.isArray(i) &&
          typeof i.text === 'string' &&
          i.text.trim()
      )
      .map((i: any, idx: number) => ({
        id: String(i.id || `cat_item_${idx}`),
        text: String(i.text).trim(),
        correctCategory: String(i.correctCategory || '').trim(),
      }))
      .filter((i: any) => categories.includes(i.correctCategory));
  }, [content?.items, categories]);

  const handleAssign = (itemId: string, catName: string) => {
    if (disabled) return;
    onChange({
      ...currentMap,
      [itemId]: catName,
    });
    setSelectedItemId(null);
  };

  const handleUnassign = (itemId: string) => {
    if (disabled) return;
    const nextMap = { ...currentMap };
    delete nextMap[itemId];
    onChange(nextMap);
  };

  const unassignedItems = useMemo(() => {
    return items.filter((item) => !currentMap[item.id]);
  }, [items, currentMap]);

  return (
    <div className="space-y-5">
      {/* Category Buckets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const assignedInCat = items.filter((i) => currentMap[i.id] === cat);

          return (
            <div
              key={cat}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/plain');
                if (id) handleAssign(id, cat);
              }}
              onClick={() => {
                if (selectedItemId) handleAssign(selectedItemId, cat);
              }}
              className={`p-4 rounded-2xl border transition-all ${
                selectedItemId
                  ? 'border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)]/20 border-dashed cursor-pointer'
                  : 'border-[var(--app-border)] bg-[var(--app-card-bg)]'
              }`}
            >
              <div className="flex items-center space-x-2 pb-2.5 border-b border-[var(--app-border)] mb-3">
                <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
                  folder
                </span>
                <span className="font-bold text-base sm:text-lg text-[var(--app-title)] truncate">
                  {cat}
                </span>
                <span className="text-xs font-semibold text-[var(--app-text-secondary)] ml-auto">
                  ({assignedInCat.length})
                </span>
              </div>

              {/* Items assigned in this category */}
              <div className="space-y-1.5 min-h-[60px]">
                {assignedInCat.length === 0 ? (
                  <div className="p-3 text-center text-xs sm:text-sm text-[var(--app-text-secondary)] italic border border-dashed border-[var(--app-border)] rounded-xl">
                    {lang === 'vi' ? 'Kéo thả hoặc nhấp để đưa từ vào đây' : 'Drop or click word to assign here'}
                  </div>
                ) : (
                  assignedInCat.map((item) => {
                    const isGraded = Boolean(result);
                    const isCorrect = item.correctCategory === cat;

                    return (
                      <div
                        key={item.id}
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between text-sm sm:text-base transition-all ${
                          isGraded
                            ? isCorrect
                              ? 'border-green-500/50 bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-200'
                              : 'border-red-500/50 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200'
                            : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)]'
                        }`}
                      >
                        <div className="flex items-center space-x-1.5 truncate">
                          {isGraded && (
                            <span
                              className={`material-symbols-outlined text-sm shrink-0 ${
                                isCorrect ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {isCorrect ? 'check_circle' : 'cancel'}
                            </span>
                          )}
                          <span className="font-semibold truncate">
                            {item.text}
                          </span>
                        </div>

                        {isGraded && !isCorrect ? (
                          <span className="text-[10px] font-bold text-red-600 dark:text-red-400 shrink-0 ml-1">
                            (→ {item.correctCategory})
                          </span>
                        ) : !disabled ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUnassign(item.id);
                            }}
                            className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer ml-1"
                            title={lang === 'vi' ? 'Bỏ chọn' : 'Unassign'}
                          >
                            <span className="material-symbols-outlined text-xs">close</span>
                          </button>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unassigned Words Bank */}
      <div className="p-4 bg-[var(--md-sys-color-surface-container-low)] rounded-2xl border border-[var(--app-border)] space-y-2.5">
        <span className="text-sm sm:text-base font-bold text-[var(--app-title)] flex items-center space-x-1.5">
          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
            category
          </span>
          <span>
            {lang === 'vi'
              ? `Từ vựng cần phân loại (${unassignedItems.length}):`
              : `Items to Categorize (${unassignedItems.length}):`}
          </span>
        </span>

        {unassignedItems.length === 0 ? (
          <span className="text-sm text-green-700 dark:text-green-300 font-bold block py-1">
            ✓ {lang === 'vi' ? 'Đã phân loại xong tất cả các từ!' : 'All items categorized!'}
          </span>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {unassignedItems.map((item) => {
              const isSelected = selectedItemId === item.id;
              const isGraded = Boolean(result);

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  draggable={!disabled}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', item.id);
                    setSelectedItemId(item.id);
                  }}
                  onClick={() => setSelectedItemId(isSelected ? null : item.id)}
                  className={`px-3.5 py-2 rounded-xl border text-sm font-bold transition-all cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black shadow-md ring-2 ring-[var(--app-primary)]/40'
                      : isGraded
                      ? 'border-red-500/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                      : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)] shadow-2xs'
                  }`}
                >
                  <span>{item.text}</span>
                  {isGraded && (
                    <span className="text-[10px] ml-1 opacity-75 font-normal">
                      (→ {item.correctCategory})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 4. Reorder Renderer (Drag & Drop Reordering)
// ----------------------------------------------------
export function ReorderRenderer({
  content,
  value,
  onChange,
  disabled,
  lang,
}: {
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
}) {
  const items: string[] = content.items || content.correctOrder || [];
  const order: string[] = Array.isArray(value) && value.length > 0 ? value : items;
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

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

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    if (disabled) return;
    setDraggedIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (disabled || draggedIdx === null || draggedIdx === idx) return;
    const newOrder = [...order];
    const moved = newOrder.splice(draggedIdx, 1)[0];
    newOrder.splice(idx, 0, moved);
    setDraggedIdx(idx);
    onChange(newOrder);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm sm:text-base text-[var(--app-text-secondary)] font-medium mb-2">
        {lang === 'vi'
          ? 'Kéo thả các mục hoặc dùng phím mũi tên để sắp xếp theo đúng thứ tự:'
          : 'Drag and drop items or use arrow buttons to place in correct order:'}
      </p>

      {order.map((item, idx) => (
        <div
          key={idx}
          draggable={!disabled}
          onDragStart={(e) => handleDragStart(e, idx)}
          onDragOver={(e) => handleDragOver(e, idx)}
          onDragEnd={handleDragEnd}
          className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between cursor-grab active:cursor-grabbing ${
            draggedIdx === idx
              ? 'border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] shadow-md'
              : 'border-[var(--app-border)] bg-[var(--app-card-bg)] hover:border-[var(--app-primary)]/50 shadow-2xs'
          }`}
        >
          <div className="flex items-center space-x-3">
            <span className="material-symbols-outlined text-base text-[var(--app-text-secondary)]">
              drag_indicator
            </span>
            <span className="w-7 h-7 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-sm flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <span className="font-semibold text-base sm:text-[17px] text-[var(--app-text-primary)]">
              {item}
            </span>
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

// ----------------------------------------------------
// 5. Match Renderer (2-Column Pair Matching)
// ----------------------------------------------------
export function MatchRenderer({
  content,
  value,
  onChange,
  disabled,
  lang,
}: {
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
}) {
  const currentMap: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);

  const pairs: Array<{ left: string; right: string }> = content.pairs || [];
  const rightOptions = useMemo(() => {
    const list = pairs.map((p) => p.right);
    if (content.distractors) list.push(...content.distractors);
    return Array.from(new Set(list)).sort();
  }, [pairs, content.distractors]);

  const handleSelectLeft = (leftText: string) => {
    if (disabled) return;
    setSelectedLeft(selectedLeft === leftText ? null : leftText);
  };

  const handleSelectRight = (rightText: string) => {
    if (disabled || !selectedLeft) return;
    onChange({
      ...currentMap,
      [selectedLeft]: rightText,
    });
    setSelectedLeft(null);
  };

  const handleUnlink = (leftText: string) => {
    if (disabled) return;
    const nextMap = { ...currentMap };
    delete nextMap[leftText];
    onChange(nextMap);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm sm:text-base text-[var(--app-text-secondary)] font-medium">
        {lang === 'vi'
          ? 'Nhấp chọn một mục ở cột trái rồi nhấp mục tương ứng ở cột phải để nối:'
          : 'Click an item in the left column then click its match in the right column:'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Left Column */}
        <div className="space-y-2">
          <span className="text-base font-bold text-[var(--app-title)] block mb-1.5">
            {lang === 'vi' ? 'Cột 1 (Vế trái)' : 'Column 1 (Left)'}
          </span>
          {pairs.map((pair, idx) => {
            const isSelected = selectedLeft === pair.left;
            const matchedRight = currentMap[pair.left];

            return (
              <div
                key={idx}
                onClick={() => handleSelectLeft(pair.left)}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black font-bold shadow-md'
                    : matchedRight
                    ? 'border-green-500/40 bg-green-50/20 dark:bg-green-950/20'
                    : 'border-[var(--app-border)] bg-[var(--app-card-bg)] hover:border-[var(--app-primary)]/50'
                }`}
              >
                <span className="font-semibold text-base leading-snug">
                  {pair.left}
                </span>

                {matchedRight && (
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-xs inline-flex items-center space-x-1 shadow-2xs">
                      <span>→</span>
                      <span>{matchedRight}</span>
                    </span>
                    {!disabled && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUnlink(pair.left);
                        }}
                        className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer"
                        title={lang === 'vi' ? 'Hủy nối' : 'Unlink'}
                      >
                        <span className="material-symbols-outlined text-xs">close</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="space-y-2">
          <span className="text-base font-bold text-[var(--app-title)] block mb-1.5">
            {lang === 'vi' ? 'Cột 2 (Vế phải)' : 'Column 2 (Right)'}
          </span>
          {rightOptions.map((rightItem, rIdx) => {
            const isPairedWith = Object.keys(currentMap).find(
              (l) => currentMap[l] === rightItem
            );

            return (
              <div
                key={rIdx}
                onClick={() => handleSelectRight(rightItem)}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isPairedWith
                    ? 'border-green-500/40 bg-green-50/20 dark:bg-green-950/20 text-green-700 dark:text-green-300 font-semibold'
                    : selectedLeft
                    ? 'border-2 border-dashed border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)]/20 hover:bg-[var(--app-primary)]/10'
                    : 'border-[var(--app-border)] bg-[var(--app-card-bg)] hover:border-[var(--app-primary)]/50'
                }`}
              >
                <span className="font-semibold text-base text-[var(--app-text-primary)]">
                  {rightItem}
                </span>
                {isPairedWith && (
                  <span className="px-2.5 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-xs inline-flex items-center space-x-1 shadow-2xs">
                    <span>✓</span>
                    <span>{isPairedWith}</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 6. Hot Text Renderer (Selectable Tokens inside {{...}})
// ----------------------------------------------------
export function HotTextRenderer({
  question,
  content,
  value,
  onChange,
  disabled,
  lang,
}: {
  question: QuizQuestion;
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
}) {
  const selectedArr: string[] = Array.isArray(value)
    ? value
    : value
    ? [String(value)]
    : [];

  const rawText: string = content.rawText || content.text || question.title || '';
  const parts = rawText.split(/(\{\{[^}]+\}\})/g);

  const toggleToken = (tokenText: string) => {
    if (disabled) return;
    if (selectedArr.includes(tokenText)) {
      onChange(selectedArr.filter((x) => x !== tokenText));
    } else {
      onChange([...selectedArr, tokenText]);
    }
  };

  return (
    <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose text-base font-medium space-y-3">
      <p className="text-sm sm:text-base text-[var(--app-text-secondary)] font-medium mb-2.5">
        {lang === 'vi'
          ? 'Nhấp chọn các từ / cụm từ để tô sáng phương án bạn chọn:'
          : 'Click words/phrases to highlight your choices:'}
      </p>

      <div>
        {parts.map((part, idx) => {
          if (part.startsWith('{{') && part.endsWith('}}')) {
            const raw = part.slice(2, -2).trim();
            const cleanToken = raw.startsWith('*') && raw.endsWith('*') ? raw.slice(1, -1).trim() : raw;
            const isSelected = selectedArr.includes(cleanToken);

            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => toggleToken(cleanToken)}
                className={`inline-block mx-1 px-2.5 py-0.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black font-bold shadow-xs ring-1 ring-[var(--app-primary)]'
                    : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]/50'
                }`}
              >
                {cleanToken}
              </button>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 7. Match Table Grid Renderer
// ----------------------------------------------------
export function MatchTableGridRenderer({
  content,
  value,
  onChange,
  disabled,
  lang,
}: {
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
}) {
  const rows: string[] = content.rows || [];
  const columns: string[] = content.columns || [];
  const currentGrid: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};

  return (
    <div className="overflow-x-auto border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)]">
      <table className="w-full text-base text-left">
        <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
          <tr>
            <th className="p-3.5 font-bold text-base text-[var(--app-text-primary)]">
              {lang === 'vi' ? 'Mục' : 'Item'}
            </th>
            {columns.map((col, cIdx) => (
              <th
                key={cIdx}
                className="p-3.5 text-center font-bold text-base text-[var(--app-text-primary)]"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="border-b border-[var(--app-border)] last:border-0 hover:bg-[var(--md-sys-color-surface-container-low)]">
              <td className="p-3.5 font-semibold text-base text-[var(--app-text-primary)]">{row}</td>
              {columns.map((col, cIdx) => {
                const isChecked = currentGrid[row] === col;
                return (
                  <td key={cIdx} className="p-3.5 text-center">
                    <MdRadio
                      name={`grid_row_${rIdx}`}
                      disabled={disabled}
                      checked={isChecked}
                      onChange={() => onChange({ ...currentGrid, [row]: col })}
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

// ----------------------------------------------------
// 8. Labeling Renderer (Drag & Drop Labels on Image Pins)
// ----------------------------------------------------
export function LabelingRenderer({
  question,
  content,
  value,
  onChange,
  disabled,
  lang,
  result,
}: {
  question: QuizQuestion;
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
  result?: any;
}) {
  const imageUrl = content.image_url || question.image_url;
  const pins: Array<{ id: string; label: string; correctLabel: string; x: number; y: number }> =
    content.pins || [];
  const availableLabels: string[] =
    content.labels ||
    Array.from(
      new Set([
        ...pins.map((p) => p.correctLabel || p.label),
        ...(content.distractors || []),
      ])
    ).filter(Boolean);

  const currentPins: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};

  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  const handleAssignPin = (pinId: string, label: string) => {
    if (disabled) return;
    onChange({
      ...currentPins,
      [pinId]: label,
    });
    setSelectedLabel(null);
  };

  const handleUnassignPin = (pinId: string) => {
    if (disabled) return;
    const next = { ...currentPins };
    delete next[pinId];
    onChange(next);
  };

  // Set of labels currently placed onto any pin
  const placedLabels = Object.values(currentPins);

  return (
    <div className="space-y-5">
      {/* Label Bank (Draggable & Click-to-place MD3 Badges) */}
      <div className="p-4 bg-[var(--md-sys-color-surface-container-low)] rounded-2xl border border-[var(--app-border)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-sm sm:text-base font-bold text-[var(--app-title)] flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-base text-[var(--app-primary)]">label</span>
            <span>
              {lang === 'vi'
                ? 'Kéo thả nhãn hoặc nhấp chọn nhãn rồi nhấp vào vị trí trên ảnh:'
                : 'Drag and drop label or click to select, then click pin on image:'}
            </span>
          </span>
          {selectedLabel && (
            <button
              type="button"
              onClick={() => setSelectedLabel(null)}
              className="text-xs sm:text-sm font-bold text-[var(--app-primary)] hover:underline"
            >
              {lang === 'vi' ? 'Bỏ chọn' : 'Deselect'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          {availableLabels.map((lbl, idx) => {
            const isSelected = selectedLabel === lbl;
            const isUsed = placedLabels.includes(lbl);

            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                draggable={!disabled}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', lbl);
                  setSelectedLabel(lbl);
                }}
                onClick={() => setSelectedLabel(isSelected ? null : lbl)}
                className={`px-4 py-1.5 rounded-full border text-sm font-bold transition-all cursor-grab active:cursor-grabbing inline-flex items-center space-x-1.5 shadow-2xs select-none ${
                  isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black ring-2 ring-[var(--app-primary)]/40 shadow-sm scale-105'
                    : isUsed
                    ? 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] opacity-60'
                    : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]/60'
                }`}
              >
                <span>{lbl}</span>
                {isUsed && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Image Canvas with Interactive Pin Drop Targets */}
      {imageUrl && (
        <div className="relative inline-block border border-[var(--app-border)] rounded-3xl overflow-hidden max-w-full mx-auto block shadow-md bg-black/5 dark:bg-white/5">
          <img
            src={imageUrl}
            alt="Labeling Question"
            className="max-h-[480px] object-contain block mx-auto select-none pointer-events-none"
          />

          {pins.map((pin) => {
            const assigned = currentPins[pin.id];
            const isGraded = Boolean(result);
            const isCorrect = assigned && pin.correctLabel && assigned.trim().toLowerCase() === pin.correctLabel.trim().toLowerCase();

            return (
              <div
                key={pin.id}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.getData('text/plain') || selectedLabel;
                  if (dropped) handleAssignPin(pin.id, dropped);
                }}
                onClick={() => {
                  if (selectedLabel) handleAssignPin(pin.id, selectedLabel);
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center space-x-1.5 p-1 rounded-full transition-all cursor-pointer ${
                  selectedLabel
                    ? 'ring-4 ring-[var(--app-primary)]/50 scale-105 animate-pulse'
                    : ''
                }`}
              >
                {/* Pin Number Circle */}
                <div className="w-7 h-7 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-black text-xs flex items-center justify-center shadow-lg ring-2 ring-white shrink-0">
                  {pin.id}
                </div>

                {/* Assigned Label or Drop Target */}
                {assigned ? (
                  <div
                    className={`px-3 py-1 rounded-full border shadow-md font-bold text-xs flex items-center space-x-1.5 backdrop-blur-md transition-all ${
                      isGraded
                        ? isCorrect
                          ? 'border-green-500/60 bg-green-50/95 dark:bg-green-950/90 text-green-800 dark:text-green-200 ring-2 ring-green-500/40'
                          : 'border-red-500/60 bg-red-50/95 dark:bg-red-950/90 text-red-800 dark:text-red-200 ring-2 ring-red-500/40'
                        : 'border-[var(--app-border)] bg-[var(--app-card-bg)]/95 text-[var(--app-text-primary)]'
                    }`}
                  >
                    <span>{assigned}</span>
                    {isGraded ? (
                      <span
                        className={`material-symbols-outlined text-xs ${
                          isCorrect ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {isCorrect ? 'check_circle' : 'cancel'}
                      </span>
                    ) : !disabled ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUnassignPin(pin.id);
                        }}
                        className="hover:text-red-500 cursor-pointer p-0.5 rounded-full"
                        title={lang === 'vi' ? 'Gỡ nhãn' : 'Remove label'}
                      >
                        <span className="material-symbols-outlined text-xs">close</span>
                      </button>
                    ) : null}

                    {isGraded && !isCorrect && pin.correctLabel && (
                      <span className="text-[10px] text-red-700 dark:text-red-300 ml-1">
                        (→ {pin.correctLabel})
                      </span>
                    )}
                  </div>
                ) : (
                  <div
                    className={`px-2.5 py-1 rounded-full border border-dashed text-[11px] font-semibold backdrop-blur-md transition-all ${
                      isGraded
                        ? 'border-red-500/60 bg-red-50/90 dark:bg-red-950/90 text-red-700 dark:text-red-300'
                        : 'border-white/80 bg-black/50 text-white hover:bg-black/70'
                    }`}
                  >
                    {isGraded
                      ? `(→ ${pin.correctLabel})`
                      : lang === 'vi'
                      ? 'Thả nhãn vào đây'
                      : 'Drop label here'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 9. Hotspot Renderer (Direct on-image selection ONLY)
// ----------------------------------------------------
export function HotspotRenderer({
  question,
  content,
  value,
  onChange,
  disabled,
  lang,
  result,
}: {
  question: QuizQuestion;
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
  result?: any;
}) {
  const imageUrl = content.image_url || question.image_url;
  const hotspots: Array<{ id: string; name: string; x: number; y: number; radius?: number; isCorrect: boolean }> =
    content.hotspots || [];
  const selectedArr: string[] = Array.isArray(value) ? value : value ? [value] : [];

  const toggleHotspot = (id: string) => {
    if (disabled) return;
    if (selectedArr.includes(id)) {
      onChange(selectedArr.filter((x) => x !== id));
    } else {
      onChange([...selectedArr, id]);
    }
  };

  const isGraded = Boolean(result);

  return (
    <div className="space-y-4">
      {/* Interactive Hotspot Image Canvas (Direct clicks on image only) */}
      {imageUrl && (
        <div className="relative inline-block border border-[var(--app-border)] rounded-3xl overflow-hidden max-w-full mx-auto block shadow-md bg-black/5 dark:bg-white/5">
          <img
            src={imageUrl}
            alt="Hotspot Question"
            className="max-h-[500px] object-contain block mx-auto select-none pointer-events-none"
          />

          {hotspots.map((h, idx) => {
            const isSelected = selectedArr.includes(h.id);

            // Graded feedback states
            let gradedBadgeClasses = '';
            if (isGraded) {
              if (h.isCorrect && isSelected) {
                // Correctly chosen
                gradedBadgeClasses = 'border-green-500 bg-green-500 text-white ring-4 ring-green-500/40 scale-110';
              } else if (!h.isCorrect && isSelected) {
                // Wrongly chosen
                gradedBadgeClasses = 'border-red-500 bg-red-500 text-white ring-4 ring-red-500/40 scale-110';
              } else if (h.isCorrect && !isSelected) {
                // Missed correct hotspot
                gradedBadgeClasses = 'border-green-500 border-dashed bg-green-500/30 text-green-950 dark:text-green-100 ring-2 ring-green-400';
              } else {
                gradedBadgeClasses = 'border-white/40 bg-black/30 text-white/60 opacity-50';
              }
            }

            return (
              <button
                key={h.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleHotspot(h.id)}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold text-sm shadow-lg transition-all cursor-pointer ${
                  gradedBadgeClasses
                    ? gradedBadgeClasses
                    : isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black ring-4 ring-[var(--app-primary)]/40 scale-110'
                    : 'border-white bg-black/50 text-white hover:bg-black/70 hover:scale-105'
                }`}
                title={h.name || `${lang === 'vi' ? 'Điểm' : 'Point'} ${idx + 1}`}
              >
                {isGraded ? (
                  h.isCorrect && isSelected ? (
                    <span className="material-symbols-outlined text-sm">check</span>
                  ) : !h.isCorrect && isSelected ? (
                    <span className="material-symbols-outlined text-sm">close</span>
                  ) : h.isCorrect ? (
                    <span className="material-symbols-outlined text-sm">check</span>
                  ) : (
                    idx + 1
                  )
                ) : isSelected ? (
                  <span className="material-symbols-outlined text-sm">check</span>
                ) : (
                  idx + 1
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
