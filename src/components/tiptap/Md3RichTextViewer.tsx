'use client';

import React, { useMemo } from 'react';
import { RichTextReadOnly, ResizableImage, TableImproved } from 'mui-tiptap';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Youtube from '@tiptap/extension-youtube';
import type { AnyExtension } from '@tiptap/core';
import type { SxProps } from '@mui/material/styles';

import { useApp } from '@/context/AppContext';
import { Md3TiptapThemeProvider } from './Md3TiptapTheme';
import { AudioExtension, VideoExtension } from './mediaExtensions';

export interface Md3RichTextViewerProps {
  /** HTML or JSON string content to display */
  content: string;
  /** Optional extra CSS classes */
  className?: string;
  /** Optional custom sx styles */
  sx?: SxProps;
  /** Dark mode override (defaults to AppContext.isDark) */
  isDark?: boolean;
  /** Additional custom extensions */
  customExtensions?: AnyExtension[];
}

export function Md3RichTextViewer({
  content,
  className = '',
  sx,
  isDark: isDarkProp,
  customExtensions,
}: Md3RichTextViewerProps) {
  const appContext = useApp();
  const isDark = isDarkProp ?? appContext?.isDark ?? false;

  const extensions = useMemo(() => {
    return [
      StarterKit.configure({
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: true,
      }),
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
      TableImproved,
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
      ...(customExtensions ?? []),
    ];
  }, [customExtensions]);

  if (!content) {
    return null;
  }

  return (
    <Md3TiptapThemeProvider isDark={isDark}>
      <div className={`md3-tiptap-content w-full ${className}`}>
        <RichTextReadOnly
          content={content}
          extensions={extensions}
          sx={{
            '& .ProseMirror': {
              padding: 0,
              fontFamily: '"Google Sans Text", "Google Sans", sans-serif',
              fontSize: '15px',
              lineHeight: 1.6,
              color: isDark ? '#ffffff' : '#111827',
              backgroundColor: 'transparent',
            },
            ...((sx as object) || {}),
          }}
        />
      </div>
    </Md3TiptapThemeProvider>
  );
}

export default Md3RichTextViewer;
