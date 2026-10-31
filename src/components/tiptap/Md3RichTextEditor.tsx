'use client';

import React, { useMemo, useCallback, useState, useRef } from 'react';
import {
  RichTextEditor,
  RichTextEditorRef,
  MenuControlsContainer,
  MenuSelectHeading,
  MenuDivider,
  MenuButton,
  MenuButtonBold,
  MenuButtonItalic,
  MenuButtonUnderline,
  MenuButtonStrikethrough,
  MenuButtonCode,
  MenuButtonTextColor,
  MenuButtonHighlightColor,
  MenuButtonAlignLeft,
  MenuButtonAlignCenter,
  MenuButtonAlignRight,
  MenuButtonAlignJustify,
  MenuButtonBulletedList,
  MenuButtonOrderedList,
  MenuButtonTaskList,
  MenuButtonBlockquote,
  MenuButtonCodeBlock,
  MenuButtonHorizontalRule,
  MenuButtonAddTable,
  MenuButtonEditLink,
  MenuButtonImageUpload,
  MenuButtonRemoveFormatting,
  MenuButtonUndo,
  MenuButtonRedo,
  LinkBubbleMenu,
  TableBubbleMenu,
  LinkBubbleMenuHandler,
  ResizableImage,
  TableImproved,
} from 'mui-tiptap';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Youtube from '@tiptap/extension-youtube';
import type { AnyExtension } from '@tiptap/core';

import { useApp } from '@/context/AppContext';
import { Md3TiptapThemeProvider } from './Md3TiptapTheme';
import { AudioExtension, VideoExtension, isYouTubeUrl } from './mediaExtensions';
import { MdDialog, MdTextButton, MdFilledTextField } from '@/components/md3';

// MD3 Standard Brand Color Swatches
const MD3_SWATCH_COLORS_LIGHT = [
  { value: '#ab2124', label: 'Brand Red' },
  { value: '#ffc000', label: 'Brand Yellow' },
  { value: '#111827', label: 'Black' },
  { value: '#ffffff', label: 'White' },
  { value: '#4b5563', label: 'Slate Gray' },
  { value: '#10b981', label: 'Emerald' },
  { value: '#3b82f6', label: 'Blue' },
  { value: '#8b5cf6', label: 'Purple' },
];

const MD3_SWATCH_COLORS_DARK = [
  { value: '#ffc000', label: 'Brand Yellow' },
  { value: '#ab2124', label: 'Brand Red' },
  { value: '#ffffff', label: 'Pure White' },
  { value: '#121316', label: 'Dark Surface' },
  { value: '#9ca3af', label: 'Light Gray' },
  { value: '#34d399', label: 'Mint Green' },
  { value: '#60a5fa', label: 'Sky Blue' },
  { value: '#a78bfa', label: 'Violet' },
];

export interface Md3RichTextEditorProps {
  /** Initial or current HTML/text content */
  content?: string;
  /** Alias for content */
  value?: string;
  /** Triggered on content change with the resulting HTML string */
  onChange?: (html: string) => void;
  /** Placeholder hint when the editor is empty */
  placeholder?: string;
  /** Whether the editor is editable */
  editable?: boolean;
  /** Disabled styling and interaction */
  disabled?: boolean;
  /** Minimum height of the editor area */
  minHeight?: string | number;
  /** Maximum height of the editor area (scrollable beyond this) */
  maxHeight?: string | number;
  /** Whether to hide the toolbar */
  hideToolbar?: boolean;
  /** Compact toolbar mode (ideal for choices/options) */
  compact?: boolean;
  /** Disable sticky toolbar header */
  disableStickyToolbar?: boolean;
  /** Custom image upload handler; defaults to Cloudflare R2 /api/r2 */
  onUploadImage?: (file: File) => Promise<string>;
  /** Optional extra Tiptap extensions */
  customExtensions?: AnyExtension[];
  /** Optional ref to control the underlying Tiptap editor */
  editorRef?: React.Ref<RichTextEditorRef>;
  /** Additional container CSS class names */
  className?: string;
  /** Dark mode override (otherwise inherits from AppContext) */
  isDark?: boolean;
  /** Language override ('vi' | 'en', otherwise inherits from AppContext) */
  lang?: 'vi' | 'en';
}

export function Md3RichTextEditor({
  content,
  value,
  onChange,
  placeholder,
  editable = true,
  disabled = false,
  minHeight = '200px',
  maxHeight,
  hideToolbar = false,
  compact = false,
  disableStickyToolbar = false,
  onUploadImage,
  customExtensions,
  editorRef,
  className = '',
  isDark: isDarkProp,
  lang: langProp,
}: Md3RichTextEditorProps) {
  const appContext = useApp();
  const isDark = isDarkProp ?? appContext?.isDark ?? false;
  const lang = langProp ?? appContext?.lang ?? 'vi';
  const showSnackbar = appContext?.showSnackbar;

  const initialContent = value ?? content ?? '';
  const isVi = lang === 'vi';
  const placeholderText = placeholder ?? (isVi ? 'Nhập nội dung văn bản...' : 'Enter text content...');

  // Media insertion dialog states
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [editorInstance, setEditorInstance] = useState<any>(null);
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const uploadedTemporaryUrlRef = useRef<string | null>(null);

  const deleteStorageMedia = async (url: string) => {
    if (!url || typeof url !== 'string') return;
    try {
      await fetch('/api/r2', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
    } catch {}
  };

  // Setup extensions
  const extensions = useMemo(() => {
    return [
      StarterKit.configure({
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        autolink: true,
        openOnClick: false,
      }),
      LinkBubbleMenuHandler,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      TableImproved.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      ResizableImage,
      AudioExtension,
      VideoExtension,
      Youtube.configure({
        inline: false,
        nocookie: true,
        allowFullscreen: true,
      }),
      Placeholder.configure({
        placeholder: placeholderText,
      }),
      ...(customExtensions ?? []),
    ];
  }, [placeholderText, customExtensions]);

  // Handle uploading images (Cloudflare R2 with fallback to base64)
  const handleUploadFiles = useCallback(
    async (files: File[]) => {
      const results = await Promise.all(
        files.map(async (file) => {
          try {
            if (onUploadImage) {
              const url = await onUploadImage(file);
              return { src: url, alt: file.name };
            }

            // Default upload to Cloudflare R2
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', 'tiptap');

            const res = await fetch('/api/r2', {
              method: 'POST',
              body: formData,
            });

            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              throw new Error(data.error || 'Failed to upload to Cloudflare R2');
            }

            const data = await res.json();
            if (showSnackbar) {
              showSnackbar(
                isVi
                  ? 'Đã tải ảnh lên Cloudflare R2 thành công!'
                  : 'Image uploaded to Cloudflare R2 successfully!',
                'success'
              );
            }
            return { src: data.url, alt: file.name };
          } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            console.warn('R2 upload failed, fallback to base64 DataURL:', errorMessage);
            return new Promise<{ src: string; alt: string }>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve({ src: reader.result as string, alt: file.name });
              reader.onerror = () => resolve({ src: '', alt: file.name });
              reader.readAsDataURL(file);
            });
          }
        })
      );

      return results.filter((img) => Boolean(img.src));
    },
    [onUploadImage, showSnackbar, isVi]
  );

  // Handle uploading audio file
  const handleAudioFileUpload = async (file: File) => {
    try {
      setUploadingAudio(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'quiz-audio');

      const res = await fetch('/api/r2', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Audio upload failed');

      if (uploadedTemporaryUrlRef.current && uploadedTemporaryUrlRef.current !== data.url) {
        deleteStorageMedia(uploadedTemporaryUrlRef.current);
      }
      uploadedTemporaryUrlRef.current = data.url;

      setMediaUrlInput(data.url);
      if (showSnackbar) {
        showSnackbar(
          isVi ? 'Đã tải file âm thanh lên thành công!' : 'Audio uploaded successfully!',
          'success'
        );
      }
    } catch (err: any) {
      if (showSnackbar) {
        showSnackbar(
          `${isVi ? 'Lỗi tải file âm thanh: ' : 'Error uploading audio: '}${err.message}`,
          'error'
        );
      }
    } finally {
      setUploadingAudio(false);
    }
  };

  // Handle uploading video file
  const handleVideoFileUpload = async (file: File) => {
    try {
      setUploadingVideo(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'quiz-video');

      const res = await fetch('/api/r2', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Video upload failed');

      if (uploadedTemporaryUrlRef.current && uploadedTemporaryUrlRef.current !== data.url) {
        deleteStorageMedia(uploadedTemporaryUrlRef.current);
      }
      uploadedTemporaryUrlRef.current = data.url;

      setMediaUrlInput(data.url);
      if (showSnackbar) {
        showSnackbar(
          isVi ? 'Đã tải video lên thành công!' : 'Video uploaded successfully!',
          'success'
        );
      }
    } catch (err: any) {
      if (showSnackbar) {
        showSnackbar(
          `${isVi ? 'Lỗi tải video: ' : 'Error uploading video: '}${err.message}`,
          'error'
        );
      }
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleInsertAudio = () => {
    if (!mediaUrlInput.trim()) return;
    if (editorInstance) {
      editorInstance
        .chain()
        .focus()
        .insertContent({
          type: 'audio',
          attrs: { src: mediaUrlInput.trim(), controls: true },
        })
        .run();
    }
    uploadedTemporaryUrlRef.current = null;
    setAudioModalOpen(false);
    setMediaUrlInput('');
  };

  const handleCloseAudioModal = () => {
    if (uploadedTemporaryUrlRef.current) {
      deleteStorageMedia(uploadedTemporaryUrlRef.current);
      uploadedTemporaryUrlRef.current = null;
    }
    setAudioModalOpen(false);
    setMediaUrlInput('');
  };

  const handleInsertVideo = () => {
    const url = mediaUrlInput.trim();
    if (!url) return;
    if (editorInstance) {
      if (isYouTubeUrl(url)) {
        editorInstance.commands.setYoutubeVideo({ src: url });
      } else {
        editorInstance
          .chain()
          .focus()
          .insertContent({
            type: 'video',
            attrs: { src: url, controls: true },
          })
          .run();
      }
    }
    uploadedTemporaryUrlRef.current = null;
    setVideoModalOpen(false);
    setMediaUrlInput('');
  };

  const handleCloseVideoModal = () => {
    if (uploadedTemporaryUrlRef.current) {
      deleteStorageMedia(uploadedTemporaryUrlRef.current);
      uploadedTemporaryUrlRef.current = null;
    }
    setVideoModalOpen(false);
    setMediaUrlInput('');
  };

  const swatchColors = isDark ? MD3_SWATCH_COLORS_DARK : MD3_SWATCH_COLORS_LIGHT;

  return (
    <Md3TiptapThemeProvider isDark={isDark}>
      <div
        className={`md3-tiptap-container w-full transition-all duration-200 ${className}`}
        style={{
          opacity: disabled ? 0.6 : 1,
          pointerEvents: disabled ? 'none' : 'auto',
        }}
      >
        <RichTextEditor
          ref={editorRef}
          content={initialContent}
          extensions={extensions}
          editable={editable && !disabled}
          onUpdate={({ editor }) => {
            onChange?.(editor.getHTML());
          }}
          renderControls={
            hideToolbar
              ? undefined
              : (editor) => (
                  <MenuControlsContainer className="md3-tiptap-menubar">
                    {compact ? (
                      /* Compact Toolbar (ideal for answer choices/options) */
                      <>
                        <MenuButtonBold />
                        <MenuButtonItalic />
                        <MenuButtonUnderline />
                        <MenuButtonCode />

                        <MenuDivider />

                        <MenuButtonTextColor
                          swatchColors={swatchColors}
                          defaultTextColor={isDark ? '#ffffff' : '#111827'}
                        />
                        <MenuButtonHighlightColor
                          swatchColors={swatchColors}
                          defaultMarkColor={isDark ? '#ffc000' : '#ffff00'}
                        />

                        <MenuDivider />

                        {/* Media insertion controls: Image, Audio, Video */}
                        <MenuButtonImageUpload onUploadFiles={handleUploadFiles} />
                        <MenuButton
                          tooltipLabel={isVi ? 'Chèn âm thanh (Audio)' : 'Insert Audio'}
                          onClick={() => {
                            setEditorInstance(editor);
                            setMediaUrlInput('');
                            setAudioModalOpen(true);
                          }}
                        >
                          <span className="material-symbols-outlined text-base">volume_up</span>
                        </MenuButton>
                        <MenuButton
                          tooltipLabel={isVi ? 'Chèn video (YouTube / File)' : 'Insert Video (YouTube / File)'}
                          onClick={() => {
                            setEditorInstance(editor);
                            setMediaUrlInput('');
                            setVideoModalOpen(true);
                          }}
                        >
                          <span className="material-symbols-outlined text-base">movie</span>
                        </MenuButton>

                        <MenuDivider />

                        <MenuButtonRemoveFormatting />
                        <MenuButtonUndo />
                        <MenuButtonRedo />
                      </>
                    ) : (
                      /* Full MD3 Toolbar */
                      <>
                        {/* Headings */}
                        <MenuSelectHeading
                          labels={
                            isVi
                              ? {
                                  paragraph: 'Đoạn văn',
                                  heading1: 'Tiêu đề 1',
                                  heading2: 'Tiêu đề 2',
                                  heading3: 'Tiêu đề 3',
                                  heading4: 'Tiêu đề 4',
                                  heading5: 'Tiêu đề 5',
                                  heading6: 'Tiêu đề 6',
                                  empty: 'Đổi kiểu…',
                                }
                              : undefined
                          }
                        />

                        <MenuDivider />

                        {/* Basic Formatting */}
                        <MenuButtonBold />
                        <MenuButtonItalic />
                        <MenuButtonUnderline />
                        <MenuButtonStrikethrough />
                        <MenuButtonCode />

                        <MenuDivider />

                        {/* Colors */}
                        <MenuButtonTextColor
                          swatchColors={swatchColors}
                          defaultTextColor={isDark ? '#ffffff' : '#111827'}
                        />
                        <MenuButtonHighlightColor
                          swatchColors={swatchColors}
                          defaultMarkColor={isDark ? '#ffc000' : '#ffff00'}
                        />

                        <MenuDivider />

                        {/* Alignment */}
                        <MenuButtonAlignLeft />
                        <MenuButtonAlignCenter />
                        <MenuButtonAlignRight />
                        <MenuButtonAlignJustify />

                        <MenuDivider />

                        {/* Lists */}
                        <MenuButtonBulletedList />
                        <MenuButtonOrderedList />
                        <MenuButtonTaskList />

                        <MenuDivider />

                        {/* Block formatting & Media (Image, Audio, Video, Table, Link) */}
                        <MenuButtonBlockquote />
                        <MenuButtonCodeBlock />
                        <MenuButtonHorizontalRule />
                        <MenuButtonAddTable />
                        <MenuButtonEditLink />

                        <MenuButtonImageUpload onUploadFiles={handleUploadFiles} />
                        <MenuButton
                          tooltipLabel={isVi ? 'Chèn âm thanh (Audio)' : 'Insert Audio'}
                          onClick={() => {
                            setEditorInstance(editor);
                            setMediaUrlInput('');
                            setAudioModalOpen(true);
                          }}
                        >
                          <span className="material-symbols-outlined text-base">volume_up</span>
                        </MenuButton>
                        <MenuButton
                          tooltipLabel={isVi ? 'Chèn video (YouTube / File)' : 'Insert Video (YouTube / File)'}
                          onClick={() => {
                            setEditorInstance(editor);
                            setMediaUrlInput('');
                            setVideoModalOpen(true);
                          }}
                        >
                          <span className="material-symbols-outlined text-base">movie</span>
                        </MenuButton>

                        <MenuDivider />

                        {/* History & Formatting */}
                        <MenuButtonRemoveFormatting />
                        <MenuButtonUndo />
                        <MenuButtonRedo />
                      </>
                    )}
                  </MenuControlsContainer>
                )
          }
          RichTextFieldProps={{
            variant: 'standard',
            MenuBarProps: {
              disableSticky: disableStickyToolbar,
            },
          }}
          sx={{
            '& .ProseMirror': {
              minHeight: typeof minHeight === 'number' ? `${minHeight}px` : minHeight,
              maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight || 'none',
              overflowY: maxHeight ? 'auto' : 'visible',
              padding: '14px 18px',
              fontFamily: '"Google Sans Text", "Google Sans", sans-serif',
              fontSize: '15px',
              lineHeight: 1.6,
              color: isDark ? '#ffffff' : '#111827',
              backgroundColor: isDark ? '#121316' : '#ffffff',
            },
          }}
        >
          {() => (
            <>
              <LinkBubbleMenu />
              <TableBubbleMenu />
            </>
          )}
        </RichTextEditor>
      </div>

      {/* MD3 Modal: Insert Audio */}
      {audioModalOpen && (
        <MdDialog
          open={audioModalOpen}
          onClose={handleCloseAudioModal}
          maxWidth="max-w-md"
          zIndex={160}
        >
          <div slot="headline" className="flex items-center space-x-2.5 text-[var(--app-title)]">
            <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">volume_up</span>
            </div>
            <span className="font-bold text-lg">
              {isVi ? 'Chèn âm thanh' : 'Insert Audio'}
            </span>
          </div>

          <div slot="content" className="py-3 space-y-4">
            {/* File upload option */}
            <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-2">
              <span className="text-xs font-bold text-[var(--app-title)] block">
                {isVi ? '1. Tải tệp âm thanh từ máy (MP3, WAV, M4A, OGG)' : '1. Upload Audio File'}
              </span>
              <input
                type="file"
                accept="audio/*"
                disabled={uploadingAudio}
                onChange={(e) => {
                  if (e.target.files?.[0]) handleAudioFileUpload(e.target.files[0]);
                }}
                className="text-xs w-full cursor-pointer file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[var(--app-primary)] file:text-white dark:file:text-black cursor-pointer"
              />
              {uploadingAudio && (
                <p className="text-xs text-[var(--app-primary)] font-semibold animate-pulse">
                  {isVi ? 'Đang tải tệp lên Cloudflare R2...' : 'Uploading to Cloudflare R2...'}
                </p>
              )}
            </div>

            {/* URL input option */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[var(--app-title)] block">
                {isVi ? '2. Hoặc nhập đường dẫn âm thanh (URL)' : '2. Or Audio URL'}
              </span>
              <MdFilledTextField
                placeholder="https://...mp3"
                value={mediaUrlInput}
                onInput={(e: any) => setMediaUrlInput(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            {mediaUrlInput && (
              <div className="p-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)]">
                <audio controls src={mediaUrlInput} className="w-full h-8" />
              </div>
            )}
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={handleCloseAudioModal}>
              {isVi ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <button
              type="button"
              onClick={handleInsertAudio}
              disabled={!mediaUrlInput.trim() || uploadingAudio}
              className="px-5 py-2.5 rounded-full font-bold text-sm bg-[var(--app-primary)] text-white dark:text-black transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
            >
              <span className="material-symbols-outlined text-base">check</span>
              <span>{isVi ? 'Chèn âm thanh' : 'Insert Audio'}</span>
            </button>
          </div>
        </MdDialog>
      )}

      {/* MD3 Modal: Insert Video */}
      {videoModalOpen && (
        <MdDialog
          open={videoModalOpen}
          onClose={handleCloseVideoModal}
          maxWidth="max-w-md"
          zIndex={160}
        >
          <div slot="headline" className="flex items-center space-x-2.5 text-[var(--app-title)]">
            <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">movie</span>
            </div>
            <span className="font-bold text-lg">
              {isVi ? 'Chèn video (YouTube / File)' : 'Insert Video'}
            </span>
          </div>

          <div slot="content" className="py-3 space-y-4">
            {/* URL input (YouTube or MP4) */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[var(--app-title)] block">
                {isVi ? '1. Đường dẫn YouTube hoặc Video URL' : '1. YouTube or Video URL'}
              </span>
              <MdFilledTextField
                placeholder="https://www.youtube.com/watch?v=... hoặc .mp4"
                value={mediaUrlInput}
                onInput={(e: any) => setMediaUrlInput(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            {/* File upload option */}
            <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-2">
              <span className="text-xs font-bold text-[var(--app-title)] block">
                {isVi ? '2. Hoặc tải tệp video từ máy (MP4, WebM)' : '2. Or Upload Video File'}
              </span>
              <input
                type="file"
                accept="video/*"
                disabled={uploadingVideo}
                onChange={(e) => {
                  if (e.target.files?.[0]) handleVideoFileUpload(e.target.files[0]);
                }}
                className="text-xs w-full cursor-pointer file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[var(--app-primary)] file:text-white dark:file:text-black cursor-pointer"
              />
              {uploadingVideo && (
                <p className="text-xs text-[var(--app-primary)] font-semibold animate-pulse">
                  {isVi ? 'Đang tải video lên Cloudflare R2...' : 'Uploading to Cloudflare R2...'}
                </p>
              )}
            </div>

            {mediaUrlInput && (
              <div className="p-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)]">
                {isYouTubeUrl(mediaUrlInput) ? (
                  <p className="text-xs text-green-600 dark:text-green-400 font-semibold p-2">
                    ✓ {isVi ? 'Đã nhận diện liên kết YouTube!' : 'Valid YouTube link detected!'}
                  </p>
                ) : (
                  <video controls src={mediaUrlInput} className="w-full max-h-40 rounded-lg object-contain bg-black" />
                )}
              </div>
            )}
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={handleCloseVideoModal}>
              {isVi ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <button
              type="button"
              onClick={handleInsertVideo}
              disabled={!mediaUrlInput.trim() || uploadingVideo}
              className="px-5 py-2.5 rounded-full font-bold text-sm bg-[var(--app-primary)] text-white dark:text-black transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
            >
              <span className="material-symbols-outlined text-base">check</span>
              <span>{isVi ? 'Chèn video' : 'Insert Video'}</span>
            </button>
          </div>
        </MdDialog>
      )}
    </Md3TiptapThemeProvider>
  );
}

export default Md3RichTextEditor;
