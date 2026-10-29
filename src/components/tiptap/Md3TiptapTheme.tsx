'use client';

import { createTheme, ThemeProvider } from '@mui/material/styles';
import React from 'react';
import 'mui-tiptap';

/**
 * Creates an MUI Theme strictly aligned with Material Design 3 (Material You)
 * according to the project's brand guidelines (GEMINI.md):
 * - Primary Brand Red (#ab2124) in Light Mode / Brand Yellow (#ffc000) in Dark Mode
 * - Pure White / Deeper Dark backgrounds
 * - Rounded MD3 shape tokens (12px buttons, 16px container/menus, 8px chips/tooltips, 28px dialogs)
 * - Google Sans typography
 * - Dark mode compliance (Pure white text, no dark text in dark mode)
 */
export function createMd3TiptapTheme(isDark: boolean) {
  const primaryColor = isDark ? '#ffc000' : '#ab2124';
  const onPrimaryColor = isDark ? '#000000' : '#ffffff';
  const primaryContainerBg = isDark ? 'rgba(255, 192, 0, 0.16)' : 'rgba(171, 33, 36, 0.08)';
  const hoverBg = isDark ? 'rgba(255, 192, 0, 0.12)' : 'rgba(171, 33, 36, 0.08)';
  const surfaceBg = isDark ? '#121316' : '#ffffff';
  const surfaceContainerLow = isDark ? '#17181d' : '#f9fafb';
  const textPrimary = isDark ? '#ffffff' : '#111827';
  const textSecondary = isDark ? '#ffc000' : '#4b5563';
  const borderLight = isDark ? '#23252c' : '#e5e7eb';

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: primaryColor,
        contrastText: onPrimaryColor,
      },
      background: {
        default: isDark ? '#090a0c' : '#ffffff',
        paper: surfaceBg,
      },
      text: {
        primary: textPrimary,
        secondary: textSecondary,
      },
      divider: borderLight,
    },
    typography: {
      fontFamily: '"Google Sans Text", "Google Sans", system-ui, -apple-system, sans-serif',
      button: {
        textTransform: 'none',
        fontFamily: '"Google Sans", sans-serif',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 16,
    },
    components: {
      MuiToggleButton: {
        styleOverrides: {
          root: {
            borderRadius: '12px !important',
            textTransform: 'none',
            fontFamily: '"Google Sans", sans-serif',
            fontSize: '12px',
            fontWeight: 600,
            padding: '4px 8px',
            margin: '1px 2px',
            border: 'none !important',
            color: textPrimary,
            transition: 'all 150ms cubic-bezier(0.2, 0, 0, 1.0)',
            '&:hover': {
              backgroundColor: hoverBg,
            },
            '&.Mui-selected': {
              backgroundColor: `${primaryContainerBg} !important`,
              color: `${primaryColor} !important`,
              '&:hover': {
                backgroundColor: isDark
                  ? 'rgba(255, 192, 0, 0.24) !important'
                  : 'rgba(171, 33, 36, 0.14) !important',
              },
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: '12px',
            padding: '6px',
            color: textPrimary,
            transition: 'all 150ms cubic-bezier(0.2, 0, 0, 1.0)',
            '&:hover': {
              backgroundColor: hoverBg,
            },
            '&.Mui-disabled': {
              opacity: 0.38,
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: '9999px',
            fontFamily: '"Google Sans", sans-serif',
            fontWeight: 600,
            padding: '6px 16px',
          },
          contained: {
            boxShadow: 'none',
            '&:hover': {
              boxShadow: '0 1px 3px 1px rgba(0,0,0,0.15)',
            },
          },
          outlined: {
            borderColor: borderLight,
            '&:hover': {
              borderColor: primaryColor,
              backgroundColor: hoverBg,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: '16px',
            border: `1px solid ${borderLight}`,
            backgroundColor: surfaceBg,
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: '16px',
            border: `1px solid ${borderLight}`,
            boxShadow: isDark
              ? '0 8px 24px -4px rgba(0,0,0,0.8)'
              : '0 8px 24px -4px rgba(0,0,0,0.12)',
          },
          list: {
            padding: '6px',
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: '10px',
            fontFamily: '"Google Sans Text", sans-serif',
            fontSize: '13px',
            margin: '2px 0',
            padding: '6px 12px',
            color: textPrimary,
            '&:hover': {
              backgroundColor: hoverBg,
            },
            '&.Mui-selected': {
              backgroundColor: `${primaryContainerBg} !important`,
              color: `${primaryColor} !important`,
              fontWeight: 700,
            },
          },
        },
      },
      MuiSelect: {
        styleOverrides: {
          root: {
            borderRadius: '12px',
            fontFamily: '"Google Sans", sans-serif',
            fontSize: '13px',
            fontWeight: 600,
            color: textPrimary,
            backgroundColor: surfaceContainerLow,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: borderLight,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: primaryColor,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: primaryColor,
              borderWidth: '1.5px',
            },
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            borderRadius: '8px',
            fontFamily: '"Google Sans", sans-serif',
            fontSize: '11px',
            fontWeight: 600,
            backgroundColor: isDark ? '#ffc000' : '#111827',
            color: isDark ? '#000000' : '#ffffff',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          },
          arrow: {
            color: isDark ? '#ffc000' : '#111827',
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: borderLight,
            margin: '0 4px',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: '28px',
            border: `1px solid ${borderLight}`,
            backgroundColor: surfaceBg,
            boxShadow: '0 12px 36px -4px rgba(0,0,0,0.25)',
          },
        },
      },
      // MUI Tiptap Component Overrides for MD3
      'MuiTiptap-FieldContainer': {
        styleOverrides: {
          root: {
            borderRadius: '16px',
            border: `1px solid ${borderLight}`,
            backgroundColor: surfaceBg,
            transition: 'border-color 150ms cubic-bezier(0.2, 0, 0, 1.0), box-shadow 150ms cubic-bezier(0.2, 0, 0, 1.0)',
            '&:hover': {
              borderColor: primaryColor,
            },
          },
          notchedOutline: {
            border: 'none',
          },
        },
      },
      'MuiTiptap-MenuBar': {
        styleOverrides: {
          root: {
            backgroundColor: surfaceContainerLow,
            borderBottom: `1px solid ${borderLight}`,
            padding: '4px 6px',
            borderTopLeftRadius: '16px',
            borderTopRightRadius: '16px',
          },
        },
      },
      'MuiTiptap-MenuControlsContainer': {
        styleOverrides: {
          root: {
            gap: '2px',
            alignItems: 'center',
          },
        },
      },
      'MuiTiptap-MenuDivider': {
        styleOverrides: {
          root: {
            borderColor: borderLight,
            height: '24px',
            margin: '0 4px',
          },
        },
      },
      'MuiTiptap-LinkBubbleMenu': {
        styleOverrides: {
          root: {
            borderRadius: '16px',
            border: `1px solid ${borderLight}`,
            backgroundColor: surfaceBg,
            boxShadow: isDark
              ? '0 8px 24px -4px rgba(0,0,0,0.8)'
              : '0 8px 24px -4px rgba(0,0,0,0.12)',
            padding: '4px',
          },
        },
      },
      'MuiTiptap-TableBubbleMenu': {
        styleOverrides: {
          root: {
            borderRadius: '16px',
            border: `1px solid ${borderLight}`,
            backgroundColor: surfaceBg,
            boxShadow: isDark
              ? '0 8px 24px -4px rgba(0,0,0,0.8)'
              : '0 8px 24px -4px rgba(0,0,0,0.12)',
            padding: '4px',
          },
        },
      },
    },
  });
}

interface Md3TiptapThemeProviderProps {
  isDark: boolean;
  children: React.ReactNode;
}

export function Md3TiptapThemeProvider({ isDark, children }: Md3TiptapThemeProviderProps) {
  const theme = React.useMemo(() => createMd3TiptapTheme(isDark), [isDark]);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
