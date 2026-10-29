'use client';

import React, { useState, useMemo } from 'react';
import { QuizQuestion } from '@/lib/quiz-db';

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
        <span className="text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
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
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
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
    <div className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] leading-loose text-base font-medium">
      {parts.map((part, pIdx) => {
        if (part.startsWith('{{') && part.endsWith('}}')) {
          const currentSlot = slotCounter++;
          const selectedVal = currentMap[currentSlot] || '';

          // Options can be custom per dropdown or from all items
          const options = content.dropdowns?.[currentSlot]?.options || allItems;

          return (
            <select
              key={pIdx}
              disabled={disabled}
              value={selectedVal}
              onChange={(e) =>
                onChange({
                  ...currentMap,
                  [currentSlot]: e.target.value,
                })
              }
              className="inline-block mx-1.5 px-3 py-1 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] font-semibold text-sm outline-none focus:border-[var(--app-primary)] focus:ring-2 focus:ring-[var(--app-primary)]/20 cursor-pointer"
            >
              <option value="">
                {lang === 'vi' ? '-- Chọn đáp án --' : '-- Select --'}
              </option>
              {options.map((opt: string, oIdx: number) => (
                <option key={oIdx} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          );
        }
        return <span key={pIdx}>{part}</span>;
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
}: {
  content: any;
  value: any;
  onChange: (val: any) => void;
  disabled?: boolean;
  lang: string;
}) {
  const currentMap: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const categories: string[] = content.categories || [];
  const items: Array<{ id: string; text: string; correctCategory: string }> =
    content.items || [];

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

  const unassignedItems = items.filter((item) => !currentMap[item.id]);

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
                <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                  folder
                </span>
                <span className="font-bold text-xs text-[var(--app-title)] truncate">
                  {cat}
                </span>
                <span className="text-[10px] font-semibold text-[var(--app-text-secondary)] ml-auto">
                  ({assignedInCat.length})
                </span>
              </div>

              {/* Items assigned in this category */}
              <div className="space-y-1.5 min-h-[60px]">
                {assignedInCat.length === 0 ? (
                  <div className="p-3 text-center text-[11px] text-[var(--app-text-secondary)] italic border border-dashed border-[var(--app-border)] rounded-xl">
                    {lang === 'vi' ? 'Kéo thả hoặc nhấp để đưa từ vào đây' : 'Drop or click word to assign here'}
                  </div>
                ) : (
                  assignedInCat.map((item) => (
                    <div
                      key={item.id}
                      className="px-3 py-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-[var(--app-text-primary)]">
                        {item.text}
                      </span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnassign(item.id);
                          }}
                          className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer"
                          title={lang === 'vi' ? 'Bỏ chọn' : 'Unassign'}
                        >
                          <span className="material-symbols-outlined text-xs">close</span>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unassigned Words Bank */}
      <div className="p-4 bg-[var(--md-sys-color-surface-container-low)] rounded-2xl border border-[var(--app-border)] space-y-2.5">
        <span className="text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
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
          <span className="text-xs text-green-700 dark:text-green-300 font-bold block py-1">
            ✓ {lang === 'vi' ? 'Đã phân loại xong tất cả các từ!' : 'All items categorized!'}
          </span>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {unassignedItems.map((item) => {
              const isSelected = selectedItemId === item.id;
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
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black shadow-md ring-2 ring-[var(--app-primary)]/40'
                      : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)] shadow-2xs'
                  }`}
                >
                  {item.text}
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
      <p className="text-xs text-[var(--app-text-secondary)] font-medium mb-1">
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
            <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center">
              {idx + 1}
            </span>
            <span className="font-semibold text-sm text-[var(--app-text-primary)]">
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
      <p className="text-xs text-[var(--app-text-secondary)] font-medium">
        {lang === 'vi'
          ? 'Nhấp chọn một mục ở cột trái rồi nhấp mục tương ứng ở cột phải để nối:'
          : 'Click an item in the left column then click its match in the right column:'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Left Column */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-[var(--app-title)] block mb-1">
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
                <span className="font-semibold text-xs leading-snug">
                  {pair.left}
                </span>

                {matchedRight && (
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-lg bg-green-500/20 text-green-700 dark:text-green-300 font-bold text-[10px]">
                      → {matchedRight}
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
          <span className="text-xs font-bold text-[var(--app-title)] block mb-1">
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
                <span className="font-semibold text-xs text-[var(--app-text-primary)]">
                  {rightItem}
                </span>
                {isPairedWith && (
                  <span className="text-[10px] font-bold text-green-700 dark:text-green-300">
                    ✓ {isPairedWith}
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
      <p className="text-xs text-[var(--app-text-secondary)] font-medium mb-2">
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
      <table className="w-full text-sm text-left">
        <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
          <tr>
            <th className="p-3.5 font-bold text-[var(--app-text-primary)]">
              {lang === 'vi' ? 'Mục' : 'Item'}
            </th>
            {columns.map((col, cIdx) => (
              <th
                key={cIdx}
                className="p-3.5 text-center font-bold text-[var(--app-text-primary)]"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="border-b border-[var(--app-border)] last:border-0 hover:bg-[var(--md-sys-color-surface-container-low)]">
              <td className="p-3.5 font-semibold text-[var(--app-text-primary)]">{row}</td>
              {columns.map((col, cIdx) => {
                const isChecked = currentGrid[row] === col;
                return (
                  <td key={cIdx} className="p-3.5 text-center">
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

// ----------------------------------------------------
// 8. Labeling Renderer (Overlay Pins on Image)
// ----------------------------------------------------
export function LabelingRenderer({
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
    );
  const currentPins: Record<string, string> =
    typeof value === 'object' && value !== null ? value : {};

  return (
    <div className="space-y-4">
      {/* Image with Pins Overlay */}
      {imageUrl && (
        <div className="relative inline-block border border-[var(--app-border)] rounded-2xl overflow-hidden max-w-full mx-auto block">
          <img
            src={imageUrl}
            alt="Labeling Question"
            className="max-h-96 object-contain block mx-auto"
          />
          {pins.map((pin) => (
            <div
              key={pin.id}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center space-x-1"
            >
              <div className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center shadow-md ring-2 ring-white">
                {pin.id}
              </div>
              {currentPins[pin.id] && (
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-black text-[var(--app-text-primary)] font-bold text-[10px] shadow-sm border border-[var(--app-border)]">
                  {currentPins[pin.id]}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Select label for each pin */}
      <div className="space-y-2.5">
        <span className="text-xs font-bold text-[var(--app-title)] block">
          {lang === 'vi'
            ? 'Chọn nhãn phù hợp cho từng vị trí Pin:'
            : 'Select appropriate label for each Pin:'}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pins.map((pin) => (
            <div
              key={pin.id}
              className="p-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] flex items-center justify-between gap-2"
            >
              <div className="flex items-center space-x-2 shrink-0">
                <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center">
                  {pin.id}
                </span>
                <span className="text-xs font-bold text-[var(--app-text-secondary)]">
                  {lang === 'vi' ? `Vị trí ${pin.id}` : `Position ${pin.id}`}
                </span>
              </div>
              <select
                disabled={disabled}
                value={currentPins[pin.id] || ''}
                onChange={(e) => onChange({ ...currentPins, [pin.id]: e.target.value })}
                className="p-2 rounded-lg border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none focus:border-[var(--app-primary)] flex-1"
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
    </div>
  );
}

// ----------------------------------------------------
// 9. Hotspot Renderer (Overlay Hotspots on Image)
// ----------------------------------------------------
export function HotspotRenderer({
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

  return (
    <div className="space-y-4">
      {/* Image with Interactive Hotspot Overlays */}
      {imageUrl && (
        <div className="relative inline-block border border-[var(--app-border)] rounded-2xl overflow-hidden max-w-full mx-auto block">
          <img
            src={imageUrl}
            alt="Hotspot Question"
            className="max-h-96 object-contain block mx-auto"
          />
          {hotspots.map((h, idx) => {
            const isSelected = selectedArr.includes(h.id);
            return (
              <button
                key={h.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleHotspot(h.id)}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-xs shadow-md transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--app-primary)] bg-[var(--app-primary)] text-white dark:text-black ring-4 ring-[var(--app-primary)]/40 scale-110'
                    : 'border-white bg-black/40 text-white hover:bg-black/60'
                }`}
                title={h.name}
              >
                {isSelected ? '✓' : idx + 1}
              </button>
            );
          })}
        </div>
      )}

      {/* Hotspots clickable cards */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-[var(--app-title)] block">
          {lang === 'vi' ? 'Nhấp chọn các điểm nóng trên ảnh hoặc bên dưới:' : 'Click hotspots on image or below:'}
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {hotspots.map((hs, idx) => {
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
                <span>{hs.name || (lang === 'vi' ? `Khu vực ${idx + 1}` : `Area ${idx + 1}`)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
