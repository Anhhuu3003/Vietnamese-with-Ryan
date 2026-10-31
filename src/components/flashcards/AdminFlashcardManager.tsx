'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdFilledTextField,
  MdIconButton,
  MdFilledSelect,
  MdSelectOption,
  MdTabs,
  MdPrimaryTab,
} from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import {
  FlashcardTopic,
  FlashcardWord,
  FlashcardLevel,
  FLASHCARD_LEVELS,
} from '@/types/flashcards';

export default function AdminFlashcardManager() {
  const { showSnackbar, lang } = useApp();

  const [activeTab, setActiveTab] = useState<number>(0); // 0: words, 1: topics
  const [topics, setTopics] = useState<FlashcardTopic[]>([]);
  const [words, setWords] = useState<FlashcardWord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('ALL');

  // Modals
  const [isWordModalOpen, setIsWordModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<FlashcardWord | null>(null);

  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<FlashcardTopic | null>(null);
  const [topicParentId, setTopicParentId] = useState<string | null>(null);

  // Audio playback state
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Form states for Word Modal
  const [formTerm, setFormTerm] = useState('');
  const [formTopicId, setFormTopicId] = useState('');
  const [formLevel, setFormLevel] = useState<FlashcardLevel>('A1');
  const [formMeaning, setFormMeaning] = useState('');
  const [formExample, setFormExample] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formAudioNorth, setFormAudioNorth] = useState('');
  const [formAudioCentral, setFormAudioCentral] = useState('');
  const [formAudioSouth, setFormAudioSouth] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingAudioNorth, setUploadingAudioNorth] = useState(false);
  const [uploadingAudioCentral, setUploadingAudioCentral] = useState(false);
  const [uploadingAudioSouth, setUploadingAudioSouth] = useState(false);

  // Form states for Topic Modal
  const [formTopicName, setFormTopicName] = useState('');
  const [formTopicDesc, setFormTopicDesc] = useState('');

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setLoading(true);
    try {
      const [topicsRes, wordsRes] = await Promise.all([
        fetch('/api/flashcards/topics'),
        fetch('/api/flashcards/words'),
      ]);
      const topicsData = await topicsRes.json();
      const wordsData = await wordsRes.json();

      if (topicsData.topics) setTopics(topicsData.topics);
      if (wordsData.words) setWords(wordsData.words);
    } catch (err: any) {
      showSnackbar(err.message || 'Lỗi khi tải dữ liệu', 'error');
    } finally {
      setLoading(false);
    }
  }

  // Play audio
  function handlePlayAudio(url: string | null) {
    if (!url) return;
    if (audioPlayerRef.current) {
      if (playingAudioUrl === url && !audioPlayerRef.current.paused) {
        audioPlayerRef.current.pause();
        setPlayingAudioUrl(null);
        return;
      }
      audioPlayerRef.current.src = url;
      audioPlayerRef.current.play().catch(console.error);
      setPlayingAudioUrl(url);
    }
  }

  // Upload file helper to R2
  async function uploadFileToR2(file: File, folder: string): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const res = await fetch('/api/r2', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || 'Upload failed');
    }
    return data.url;
  }

  // Delete file helper from R2
  async function deleteFileFromStorage(url: string) {
    if (!url) return;
    try {
      await fetch('/api/r2', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
    } catch (e) {
      console.warn('Delete file from R2 failed:', e);
    }
  }

  // Open Word Modal
  function handleOpenWordModal(word?: FlashcardWord) {
    if (word) {
      setEditingWord(word);
      setFormTerm(word.term);
      setFormTopicId(word.topic_id);
      setFormLevel(word.level);
      setFormMeaning(word.meaning);
      setFormExample(word.example || '');
      setFormImageUrl(word.image_url || '');
      setFormAudioNorth(word.audio_north_url || '');
      setFormAudioCentral(word.audio_central_url || '');
      setFormAudioSouth(word.audio_south_url || '');
    } else {
      setEditingWord(null);
      setFormTerm('');
      setFormTopicId(topics[0]?.id || '');
      setFormLevel('A1');
      setFormMeaning('');
      setFormExample('');
      setFormImageUrl('');
      setFormAudioNorth('');
      setFormAudioCentral('');
      setFormAudioSouth('');
    }
    setIsWordModalOpen(true);
  }

  // Save Word
  async function handleSaveWord(e: React.FormEvent) {
    e.preventDefault();
    if (!formTerm.trim() || !formTopicId || !formMeaning.trim()) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng điền đầy đủ các thông tin bắt buộc' : 'Please fill all required fields',
        'error'
      );
      return;
    }

    const payload = {
      term: formTerm.trim(),
      topic_id: formTopicId,
      level: formLevel,
      meaning: formMeaning.trim(),
      example: formExample.trim() || null,
      image_url: formImageUrl || null,
      audio_north_url: formAudioNorth || null,
      audio_central_url: formAudioCentral || null,
      audio_south_url: formAudioSouth || null,
    };

    setIsWordModalOpen(false);

    try {
      if (editingWord) {
        setWords((prev) =>
          prev.map((w) => (w.id === editingWord.id ? { ...w, ...payload } : w))
        );

        const res = await fetch('/api/flashcards/words', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingWord.id, ...payload }),
        });
        if (!res.ok) throw new Error('Cập nhật từ vựng thất bại');
        showSnackbar(lang === 'vi' ? 'Đã cập nhật từ vựng' : 'Word updated successfully', 'success');
      } else {
        const res = await fetch('/api/flashcards/words', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Thêm từ vựng thất bại');

        setWords((prev) => [data.word, ...prev]);
        showSnackbar(lang === 'vi' ? 'Đã thêm từ vựng mới' : 'Word added successfully', 'success');
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      loadAllData();
    }
  }

  // Delete Word
  async function handleDeleteWord(wordId: string) {
    const targetWord = words.find((w) => w.id === wordId);
    setWords((prev) => prev.filter((w) => w.id !== wordId));
    try {
      if (targetWord) {
        const media = [
          targetWord.image_url,
          targetWord.audio_north_url,
          targetWord.audio_central_url,
          targetWord.audio_south_url,
        ].filter(Boolean) as string[];
        for (const m of media) {
          deleteFileFromStorage(m);
        }
      }
      const res = await fetch(`/api/flashcards/words?id=${wordId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Xóa từ vựng thất bại');
      showSnackbar(lang === 'vi' ? 'Đã xóa từ vựng' : 'Word deleted', 'success');
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      loadAllData();
    }
  }

  // Open Topic Modal
  function handleOpenTopicModal(topic?: FlashcardTopic, parentId?: string | null) {
    if (topic) {
      setEditingTopic(topic);
      setTopicParentId(topic.parent_id);
      setFormTopicName(topic.name);
      setFormTopicDesc(topic.description || '');
    } else {
      setEditingTopic(null);
      setTopicParentId(parentId || null);
      setFormTopicName('');
      setFormTopicDesc('');
    }
    setIsTopicModalOpen(true);
  }

  // Save Topic
  async function handleSaveTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!formTopicName.trim()) {
      showSnackbar(
        lang === 'vi' ? 'Tên chủ đề không được để trống' : 'Topic name cannot be empty',
        'error'
      );
      return;
    }

    const payload = {
      name: formTopicName.trim(),
      parent_id: topicParentId || null,
      description: formTopicDesc.trim() || null,
      icon: null,
    };

    setIsTopicModalOpen(false);

    try {
      if (editingTopic) {
        setTopics((prev) =>
          prev.map((t) => (t.id === editingTopic.id ? { ...t, ...payload } : t))
        );
        const res = await fetch('/api/flashcards/topics', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingTopic.id, ...payload }),
        });
        if (!res.ok) throw new Error('Cập nhật chủ đề thất bại');
        showSnackbar(lang === 'vi' ? 'Đã cập nhật chủ đề' : 'Topic updated', 'success');
      } else {
        const res = await fetch('/api/flashcards/topics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Thêm chủ đề thất bại');
        setTopics((prev) => [...prev, data.topic]);
        showSnackbar(lang === 'vi' ? 'Đã thêm chủ đề mới' : 'Topic added', 'success');
      }
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      loadAllData();
    }
  }

  // Delete Topic
  async function handleDeleteTopic(topicId: string) {
    setTopics((prev) => prev.filter((t) => t.id !== topicId && t.parent_id !== topicId));
    try {
      const res = await fetch(`/api/flashcards/topics?id=${topicId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Xóa chủ đề thất bại');
      showSnackbar(lang === 'vi' ? 'Đã xóa chủ đề' : 'Topic deleted', 'success');
      loadAllData();
    } catch (err: any) {
      showSnackbar(err.message, 'error');
      loadAllData();
    }
  }

  // Filter words
  const filteredWords = words.filter((w) => {
    if (selectedLevel !== 'ALL' && w.level !== selectedLevel) return false;
    if (selectedTopicId !== 'ALL' && w.topic_id !== selectedTopicId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return w.term.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q);
    }
    return true;
  });

  // Render Topic Tree recursively
  function renderTopicTreeNodes(parentId: string | null = null, depth = 0) {
    const nodes = topics.filter((t) => (t.parent_id || null) === parentId);
    if (nodes.length === 0) return null;

    return (
      <div className={`space-y-2 ${depth > 0 ? 'ml-6 pl-4 border-l-2 border-[var(--app-border)]' : ''}`}>
        {nodes.map((topic) => {
          const wordCount = words.filter((w) => w.topic_id === topic.id).length;
          return (
            <div key={topic.id} className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] hover:border-[var(--app-title)] transition-colors">
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <span className="material-symbols-outlined text-xl text-[var(--app-title)]">
                    folder
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-[var(--app-text-primary)] truncate">
                        {topic.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)]">
                        {wordCount} {lang === 'vi' ? 'từ' : 'words'}
                      </span>
                    </div>
                    {topic.description && (
                      <p className="text-xs text-[var(--app-text-primary)] truncate mt-0.5">
                        {topic.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1 shrink-0 ml-2">
                  <MdIconButton onClick={() => handleOpenTopicModal(undefined, topic.id)} title="Thêm chủ đề con">
                    <span className="material-symbols-outlined text-base">add_circle</span>
                  </MdIconButton>

                  <MdIconButton onClick={() => handleOpenTopicModal(topic)} title="Sửa">
                    <span className="material-symbols-outlined text-base">edit</span>
                  </MdIconButton>

                  <MdIconButton onClick={() => handleDeleteTopic(topic.id)} title="Xóa">
                    <span className="material-symbols-outlined text-base text-[var(--app-title)]">
                      delete
                    </span>
                  </MdIconButton>
                </div>
              </div>

              {/* Recursive subtopics */}
              {renderTopicTreeNodes(topic.id, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  }

  if (loading) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang tải dữ liệu Flashcards...' : 'Loading Flashcards...'} />;
  }

  return (
    <div className="space-y-6">
      {/* Hidden audio element for preview */}
      <audio
        ref={audioPlayerRef}
        onEnded={() => setPlayingAudioUrl(null)}
        onError={() => setPlayingAudioUrl(null)}
        className="hidden"
      />

      {/* MD3 Tabs Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--app-border)]">
        <div className="w-full sm:w-auto">
          <MdTabs
            activeTabIndex={activeTab}
            onChange={(e: any) => {
              if (typeof e.target.activeTabIndex === 'number') {
                setActiveTab(e.target.activeTabIndex);
              }
            }}
          >
            <MdPrimaryTab onClick={() => setActiveTab(0)}>
              <span className="material-symbols-outlined" slot="icon">
                translate
              </span>
              {lang === 'vi' ? 'Từ vựng' : 'Vocabulary'} ({words.length})
            </MdPrimaryTab>
            <MdPrimaryTab onClick={() => setActiveTab(1)}>
              <span className="material-symbols-outlined" slot="icon">
                account_tree
              </span>
              {lang === 'vi' ? 'Chủ đề' : 'Topics'} ({topics.length})
            </MdPrimaryTab>
          </MdTabs>
        </div>

        <div className="flex items-center space-x-2">
          {activeTab === 0 ? (
            <MdFilledButton onClick={() => handleOpenWordModal()}>
              <span className="material-symbols-outlined text-base" slot="icon">
                add
              </span>
              <span>{lang === 'vi' ? 'Thêm từ vựng' : 'Add Word'}</span>
            </MdFilledButton>
          ) : (
            <MdFilledButton onClick={() => handleOpenTopicModal()}>
              <span className="material-symbols-outlined text-base" slot="icon">
                create_new_folder
              </span>
              <span>{lang === 'vi' ? 'Thêm chủ đề gốc' : 'Add Root Topic'}</span>
            </MdFilledButton>
          )}
        </div>
      </div>

      {/* ================= WORDS TAB ================= */}
      {activeTab === 0 && (
        <div className="space-y-4">
          {/* MD3 Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
            <MdFilledTextField
              label={lang === 'vi' ? 'Tìm từ vựng hoặc nghĩa' : 'Search word or meaning'}
              value={searchQuery}
              onInput={(e: any) => setSearchQuery(e.target.value)}
              style={{ width: '100%' }}
            >
              <span className="material-symbols-outlined" slot="leading-icon">
                search
              </span>
            </MdFilledTextField>

            <MdFilledSelect
              label={lang === 'vi' ? 'Cấp độ' : 'Level'}
              value={selectedLevel}
              onChange={(e: any) => setSelectedLevel(e.target.value)}
              style={{ width: '100%' }}
            >
              <MdSelectOption value="ALL">
                <div slot="headline">-- {lang === 'vi' ? 'Tất cả cấp độ' : 'All Levels'} --</div>
              </MdSelectOption>
              {FLASHCARD_LEVELS.map((lvl) => (
                <MdSelectOption key={lvl} value={lvl}>
                  <div slot="headline">Level {lvl}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>

            <MdFilledSelect
              label={lang === 'vi' ? 'Chủ đề' : 'Topic'}
              value={selectedTopicId}
              onChange={(e: any) => setSelectedTopicId(e.target.value)}
              style={{ width: '100%' }}
            >
              <MdSelectOption value="ALL">
                <div slot="headline">-- {lang === 'vi' ? 'Tất cả chủ đề' : 'All Topics'} --</div>
              </MdSelectOption>
              {topics.map((t) => (
                <MdSelectOption key={t.id} value={t.id}>
                  <div slot="headline">{t.name}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>
          </div>

          {/* Words List */}
          {filteredWords.length === 0 ? (
            <div className="py-12 text-center text-sm font-bold text-[var(--app-text-primary)]">
              {lang === 'vi' ? 'Chưa có từ vựng nào' : 'No vocabulary words found'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredWords.map((word) => {
                const topic = topics.find((t) => t.id === word.topic_id);

                return (
                  <div
                    key={word.id}
                    className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] hover:border-[var(--app-title)] transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Header of Word Card */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
                            {word.level}
                          </span>
                          {topic && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] truncate max-w-[120px]">
                              {topic.name}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-1">
                          <MdIconButton onClick={() => handleOpenWordModal(word)} title="Sửa">
                            <span className="material-symbols-outlined text-base">edit</span>
                          </MdIconButton>
                          <MdIconButton onClick={() => handleDeleteWord(word.id)} title="Xóa">
                            <span className="material-symbols-outlined text-base text-[var(--app-title)]">
                              delete
                            </span>
                          </MdIconButton>
                        </div>
                      </div>

                      {/* Term & Image */}
                      <div className="flex items-start justify-between gap-3 my-2">
                        <div>
                          <h4 className="font-bold text-lg text-[var(--app-title)] leading-snug">
                            {word.term}
                          </h4>
                          <p className="text-sm font-bold text-[var(--app-text-primary)] mt-1">
                            {word.meaning}
                          </p>
                          {word.example && (
                            <p className="text-xs text-[var(--app-text-primary)] italic mt-1 line-clamp-2">
                              &ldquo;{word.example}&rdquo;
                            </p>
                          )}
                        </div>

                        {word.image_url && (
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[var(--md-sys-color-surface-container)] shrink-0 border border-[var(--app-border)]">
                            <img src={word.image_url} alt={word.term} className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Regional Audio Pronunciation (Bắc - Trung - Nam) */}
                    <div className="mt-3 pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--app-text-primary)] uppercase tracking-wider">
                        Phát âm:
                      </span>
                      <div className="flex items-center space-x-1.5">
                        <MdOutlinedButton
                          disabled={!word.audio_north_url}
                          onClick={() => handlePlayAudio(word.audio_north_url)}
                          style={{ minWidth: '60px', height: '32px' }}
                        >
                          <span className="material-symbols-outlined text-xs" slot="icon">
                            {playingAudioUrl === word.audio_north_url ? 'volume_up' : 'play_arrow'}
                          </span>
                          <span>Bắc</span>
                        </MdOutlinedButton>

                        <MdOutlinedButton
                          disabled={!word.audio_central_url}
                          onClick={() => handlePlayAudio(word.audio_central_url)}
                          style={{ minWidth: '60px', height: '32px' }}
                        >
                          <span className="material-symbols-outlined text-xs" slot="icon">
                            {playingAudioUrl === word.audio_central_url ? 'volume_up' : 'play_arrow'}
                          </span>
                          <span>Trung</span>
                        </MdOutlinedButton>

                        <MdOutlinedButton
                          disabled={!word.audio_south_url}
                          onClick={() => handlePlayAudio(word.audio_south_url)}
                          style={{ minWidth: '60px', height: '32px' }}
                        >
                          <span className="material-symbols-outlined text-xs" slot="icon">
                            {playingAudioUrl === word.audio_south_url ? 'volume_up' : 'play_arrow'}
                          </span>
                          <span>Nam</span>
                        </MdOutlinedButton>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TOPICS TAB ================= */}
      {activeTab === 1 && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
            <h4 className="font-bold text-base text-[var(--app-title)] mb-3">
              {lang === 'vi' ? 'Cây chủ đề từ vựng (Vô hạn cấp)' : 'Hierarchical Topic Tree'}
            </h4>
            {topics.length === 0 ? (
              <div className="py-8 text-center text-sm font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? 'Chưa có chủ đề nào' : 'No topics yet'}
              </div>
            ) : (
              renderTopicTreeNodes(null, 0)
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT WORD (MD3 SPEC) ================= */}
      {isWordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                {editingWord
                  ? lang === 'vi'
                    ? 'Chỉnh sửa từ vựng'
                    : 'Edit Word'
                  : lang === 'vi'
                  ? 'Thêm từ vựng mới'
                  : 'Add New Word'}
              </h3>
              <MdIconButton onClick={() => setIsWordModalOpen(false)}>
                <span className="material-symbols-outlined text-xl">close</span>
              </MdIconButton>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveWord} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MdFilledTextField
                  label={lang === 'vi' ? 'Từ vựng *' : 'Term *'}
                  value={formTerm}
                  onInput={(e: any) => setFormTerm(e.target.value)}
                  style={{ width: '100%' }}
                />

                <MdFilledSelect
                  label={lang === 'vi' ? 'Cấp độ (A1 - C2) *' : 'Level (A1 - C2) *'}
                  value={formLevel}
                  onChange={(e: any) => setFormLevel(e.target.value as FlashcardLevel)}
                  style={{ width: '100%' }}
                >
                  {FLASHCARD_LEVELS.map((lvl) => (
                    <MdSelectOption key={lvl} value={lvl}>
                      <div slot="headline">Cấp độ {lvl}</div>
                    </MdSelectOption>
                  ))}
                </MdFilledSelect>
              </div>

              <MdFilledSelect
                label={lang === 'vi' ? 'Chủ đề *' : 'Topic *'}
                value={formTopicId}
                onChange={(e: any) => setFormTopicId(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="">
                  <div slot="headline">-- {lang === 'vi' ? 'Chọn chủ đề' : 'Select Topic'} --</div>
                </MdSelectOption>
                {topics.map((t) => (
                  <MdSelectOption key={t.id} value={t.id}>
                    <div slot="headline">{t.name}</div>
                  </MdSelectOption>
                ))}
              </MdFilledSelect>

              <MdFilledTextField
                label={lang === 'vi' ? 'Ý nghĩa / Dịch nghĩa *' : 'Meaning / Definition *'}
                value={formMeaning}
                onInput={(e: any) => setFormMeaning(e.target.value)}
                style={{ width: '100%' }}
              />

              <MdFilledTextField
                label={lang === 'vi' ? 'Câu ví dụ minh họa' : 'Example Sentence'}
                value={formExample}
                onInput={(e: any) => setFormExample(e.target.value)}
                style={{ width: '100%' }}
              />

              {/* Image Upload directly to Cloudflare R2 */}
              <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-2">
                <p className="text-xs font-bold text-[var(--app-title)]">
                  {lang === 'vi' ? 'Hình ảnh minh họa (Cloudflare R2)' : 'Illustration Image (Cloudflare R2)'}
                </p>
                <div className="flex items-center space-x-3">
                  {formImageUrl && (
                    <div className="w-16 h-16 rounded-xl overflow-hidden border border-[var(--app-border)] relative group">
                      <img src={formImageUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <label className="cursor-pointer">
                    <MdOutlinedButton
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => {
                        const input = document.getElementById('r2-image-file-input');
                        input?.click();
                      }}
                    >
                      <span className="material-symbols-outlined text-base" slot="icon">
                        upload_file
                      </span>
                      <span>
                        {uploadingImage
                          ? lang === 'vi'
                            ? 'Đang tải lên R2...'
                            : 'Uploading...'
                          : formImageUrl
                          ? lang === 'vi'
                            ? 'Đổi ảnh'
                            : 'Change Image'
                          : lang === 'vi'
                          ? 'Chọn ảnh từ máy'
                          : 'Choose Image'}
                      </span>
                    </MdOutlinedButton>
                  </label>
                  {formImageUrl && (
                    <MdIconButton
                      type="button"
                      disabled={uploadingImage}
                      title={lang === 'vi' ? 'Xoá ảnh' : 'Delete image'}
                      onClick={async () => {
                        const old = formImageUrl;
                        setFormImageUrl('');
                        await deleteFileFromStorage(old);
                        showSnackbar(lang === 'vi' ? 'Đã xoá ảnh khỏi storage' : 'Image deleted from storage', 'success');
                      }}
                    >
                      <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                        delete
                      </span>
                    </MdIconButton>
                  )}
                  <input
                    id="r2-image-file-input"
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const oldUrl = formImageUrl;
                      setUploadingImage(true);
                      try {
                        const url = await uploadFileToR2(file, 'flashcards/images');
                        if (oldUrl) {
                          await deleteFileFromStorage(oldUrl);
                        }
                        setFormImageUrl(url);
                        showSnackbar('Đã tải ảnh lên Cloudflare R2', 'success');
                      } catch (err: any) {
                        showSnackbar(err.message, 'error');
                      } finally {
                        setUploadingImage(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
              </div>

              {/* 3 Regional Dialect Audio Uploads directly to Cloudflare R2 */}
              <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-3">
                <p className="text-xs font-bold text-[var(--app-title)]">
                  {lang === 'vi' ? 'Audio phát âm 3 miền (Cloudflare R2)' : '3 Dialect Regional Audios (Cloudflare R2)'}
                </p>

                {/* Bắc */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Giọng miền Bắc' : 'Northern Dialect'}
                    </span>
                    {formAudioNorth && (
                      <div className="flex items-center space-x-1">
                        <MdIconButton type="button" onClick={() => handlePlayAudio(formAudioNorth)}>
                          <span className="material-symbols-outlined text-base text-[var(--app-title)]">
                            play_circle
                          </span>
                        </MdIconButton>
                        <MdIconButton
                          type="button"
                          title={lang === 'vi' ? 'Xoá audio' : 'Delete audio'}
                          onClick={async () => {
                            const old = formAudioNorth;
                            setFormAudioNorth('');
                            await deleteFileFromStorage(old);
                            showSnackbar(lang === 'vi' ? 'Đã xoá audio miền Bắc' : 'Northern audio deleted', 'success');
                          }}
                        >
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                            delete
                          </span>
                        </MdIconButton>
                      </div>
                    )}
                  </div>
                  <label className="cursor-pointer">
                    <MdOutlinedButton
                      type="button"
                      disabled={uploadingAudioNorth}
                      onClick={() => document.getElementById('r2-audio-north-input')?.click()}
                    >
                      <span className="material-symbols-outlined text-xs" slot="icon">
                        audio_file
                      </span>
                      <span>{uploadingAudioNorth ? '...' : formAudioNorth ? 'Đổi file' : 'Tải audio'}</span>
                    </MdOutlinedButton>
                  </label>
                  <input
                    id="r2-audio-north-input"
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    disabled={uploadingAudioNorth}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const oldUrl = formAudioNorth;
                      setUploadingAudioNorth(true);
                      try {
                        const url = await uploadFileToR2(file, 'flashcards/audio/north');
                        if (oldUrl) {
                          await deleteFileFromStorage(oldUrl);
                        }
                        setFormAudioNorth(url);
                        showSnackbar('Đã tải audio giọng Bắc lên R2', 'success');
                      } catch (err: any) {
                        showSnackbar(err.message, 'error');
                      } finally {
                        setUploadingAudioNorth(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                {/* Trung */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Giọng miền Trung' : 'Central Dialect'}
                    </span>
                    {formAudioCentral && (
                      <div className="flex items-center space-x-1">
                        <MdIconButton type="button" onClick={() => handlePlayAudio(formAudioCentral)}>
                          <span className="material-symbols-outlined text-base text-[var(--app-title)]">
                            play_circle
                          </span>
                        </MdIconButton>
                        <MdIconButton
                          type="button"
                          title={lang === 'vi' ? 'Xoá audio' : 'Delete audio'}
                          onClick={async () => {
                            const old = formAudioCentral;
                            setFormAudioCentral('');
                            await deleteFileFromStorage(old);
                            showSnackbar(lang === 'vi' ? 'Đã xoá audio miền Trung' : 'Central audio deleted', 'success');
                          }}
                        >
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                            delete
                          </span>
                        </MdIconButton>
                      </div>
                    )}
                  </div>
                  <label className="cursor-pointer">
                    <MdOutlinedButton
                      type="button"
                      disabled={uploadingAudioCentral}
                      onClick={() => document.getElementById('r2-audio-central-input')?.click()}
                    >
                      <span className="material-symbols-outlined text-xs" slot="icon">
                        audio_file
                      </span>
                      <span>{uploadingAudioCentral ? '...' : formAudioCentral ? 'Đổi file' : 'Tải audio'}</span>
                    </MdOutlinedButton>
                  </label>
                  <input
                    id="r2-audio-central-input"
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    disabled={uploadingAudioCentral}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const oldUrl = formAudioCentral;
                      setUploadingAudioCentral(true);
                      try {
                        const url = await uploadFileToR2(file, 'flashcards/audio/central');
                        if (oldUrl) {
                          await deleteFileFromStorage(oldUrl);
                        }
                        setFormAudioCentral(url);
                        showSnackbar('Đã tải audio giọng Trung lên R2', 'success');
                      } catch (err: any) {
                        showSnackbar(err.message, 'error');
                      } finally {
                        setUploadingAudioCentral(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                {/* Nam */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Giọng miền Nam' : 'Southern Dialect'}
                    </span>
                    {formAudioSouth && (
                      <div className="flex items-center space-x-1">
                        <MdIconButton type="button" onClick={() => handlePlayAudio(formAudioSouth)}>
                          <span className="material-symbols-outlined text-base text-[var(--app-title)]">
                            play_circle
                          </span>
                        </MdIconButton>
                        <MdIconButton
                          type="button"
                          title={lang === 'vi' ? 'Xoá audio' : 'Delete audio'}
                          onClick={async () => {
                            const old = formAudioSouth;
                            setFormAudioSouth('');
                            await deleteFileFromStorage(old);
                            showSnackbar(lang === 'vi' ? 'Đã xoá audio miền Nam' : 'Southern audio deleted', 'success');
                          }}
                        >
                          <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                            delete
                          </span>
                        </MdIconButton>
                      </div>
                    )}
                  </div>
                  <label className="cursor-pointer">
                    <MdOutlinedButton
                      type="button"
                      disabled={uploadingAudioSouth}
                      onClick={() => document.getElementById('r2-audio-south-input')?.click()}
                    >
                      <span className="material-symbols-outlined text-xs" slot="icon">
                        audio_file
                      </span>
                      <span>{uploadingAudioSouth ? '...' : formAudioSouth ? 'Đổi file' : 'Tải audio'}</span>
                    </MdOutlinedButton>
                  </label>
                  <input
                    id="r2-audio-south-input"
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    disabled={uploadingAudioSouth}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const oldUrl = formAudioSouth;
                      setUploadingAudioSouth(true);
                      try {
                        const url = await uploadFileToR2(file, 'flashcards/audio/south');
                        if (oldUrl) {
                          await deleteFileFromStorage(oldUrl);
                        }
                        setFormAudioSouth(url);
                        showSnackbar('Đã tải audio giọng Nam lên R2', 'success');
                      } catch (err: any) {
                        showSnackbar(err.message, 'error');
                      } finally {
                        setUploadingAudioSouth(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-end space-x-3">
                <MdOutlinedButton type="button" onClick={() => setIsWordModalOpen(false)}>
                  {lang === 'vi' ? 'Hủy' : 'Cancel'}
                </MdOutlinedButton>
                <MdFilledButton type="submit">
                  <span className="material-symbols-outlined text-base" slot="icon">
                    save
                  </span>
                  <span>{lang === 'vi' ? 'Lưu từ vựng' : 'Save Word'}</span>
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT TOPIC (MD3 SPEC) ================= */}
      {isTopicModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                {editingTopic
                  ? lang === 'vi'
                    ? 'Chỉnh sửa chủ đề'
                    : 'Edit Topic'
                  : topicParentId
                  ? lang === 'vi'
                    ? 'Thêm chủ đề con'
                    : 'Add Subtopic'
                  : lang === 'vi'
                  ? 'Thêm chủ đề gốc'
                  : 'Add Root Topic'}
              </h3>
              <MdIconButton onClick={() => setIsTopicModalOpen(false)}>
                <span className="material-symbols-outlined text-xl">close</span>
              </MdIconButton>
            </div>

            <form onSubmit={handleSaveTopic} className="p-5 space-y-4">
              <MdFilledTextField
                label={lang === 'vi' ? 'Tên chủ đề *' : 'Topic Name *'}
                value={formTopicName}
                onInput={(e: any) => setFormTopicName(e.target.value)}
                style={{ width: '100%' }}
              />

              <MdFilledTextField
                label={lang === 'vi' ? 'Mô tả ngắn' : 'Description'}
                value={formTopicDesc}
                onInput={(e: any) => setFormTopicDesc(e.target.value)}
                style={{ width: '100%' }}
              />

              <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-end space-x-3">
                <MdOutlinedButton type="button" onClick={() => setIsTopicModalOpen(false)}>
                  {lang === 'vi' ? 'Hủy' : 'Cancel'}
                </MdOutlinedButton>
                <MdFilledButton type="submit">
                  <span>{lang === 'vi' ? 'Lưu' : 'Save'}</span>
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
