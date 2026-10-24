'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useApp, ThemeMode } from '@/context/AppContext';
import { Language } from '@/lib/i18n';
import { MdMenuItem, MdDivider } from '@/components/md3';

export default function SettingsPage() {
  const { lang, setLang, t, themeMode, setThemeMode } = useApp();

  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false);
      }
      if (themeRef.current && !themeRef.current.contains(event.target as Node)) {
        setThemeMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const languageOptions: { key: Language; label: string; icon: string }[] = [
    { key: 'vi', label: 'Tiếng Việt', icon: 'translate' },
    { key: 'en', label: 'English', icon: 'language' },
  ];

  const themeOptions: { key: ThemeMode; label: string; icon: string }[] = [
    { key: 'system', label: t.themeSystem, icon: 'devices' },
    { key: 'light', label: t.themeLight, icon: 'light_mode' },
    { key: 'dark', label: t.themeDark, icon: 'dark_mode' },
  ];

  const currentLangLabel = languageOptions.find((o) => o.key === lang)?.label || 'Tiếng Việt';
  const currentLangIcon = languageOptions.find((o) => o.key === lang)?.icon || 'translate';

  const currentThemeLabel = themeOptions.find((o) => o.key === themeMode)?.label || t.themeSystem;
  const currentThemeIcon = themeOptions.find((o) => o.key === themeMode)?.icon || 'devices';

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Unified Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <div className="flex items-center space-x-2.5">
          <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">
            settings
          </span>
          <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
            {t.menuSettings}
          </h1>
        </div>
      </div>

      {/* Main Settings Card */}
      <div className="max-w-2xl">
        <div className="p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs space-y-8">
          {/* Section 1: Ngôn ngữ (Language) */}
          <div className="space-y-3">
            <label className="block md-typescale-title-medium font-bold text-[var(--app-title)]">
              {t.languageLabel}
            </label>

            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => {
                  setLangMenuOpen((prev) => !prev);
                  setThemeMenuOpen(false);
                }}
                className="w-full h-14 px-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-between cursor-pointer transition-colors text-left"
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <span className="material-symbols-outlined text-xl text-[var(--app-primary)] flex-shrink-0">
                    {currentLangIcon}
                  </span>
                  <span className="md-typescale-body-large font-medium text-[var(--app-text-primary)] truncate">
                    {currentLangLabel}
                  </span>
                </div>
                <span
                  className={`material-symbols-outlined text-xl text-[var(--app-text-secondary)] flex-shrink-0 transition-transform duration-200 ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  arrow_drop_down
                </span>
              </button>

              {/* Language Dropdown Menu */}
              {langMenuOpen && (
                <div
                  className="absolute left-0 right-0 top-full mt-2 bg-[var(--app-card-bg)] rounded-2xl md-elevation-3 border border-[var(--app-border)] py-1.5 z-50 overflow-hidden shadow-xl"
                  role="listbox"
                >
                  {languageOptions.map((opt) => {
                    const isSelected = opt.key === lang;
                    return (
                      <MdMenuItem
                        key={opt.key}
                        onClick={() => {
                          setLang(opt.key);
                          setLangMenuOpen(false);
                        }}
                      >
                        <span
                          className={`material-symbols-outlined text-xl ${
                            isSelected ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)]'
                          }`}
                          slot="start"
                        >
                          {opt.icon}
                        </span>
                        <div
                          slot="headline"
                          className={`md-typescale-body-large ${
                            isSelected
                              ? 'font-bold text-[var(--app-primary)]'
                              : 'font-medium text-[var(--app-text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </div>
                        {isSelected && (
                          <span
                            className="material-symbols-outlined text-xl text-[var(--app-primary)]"
                            slot="end"
                          >
                            check
                          </span>
                        )}
                      </MdMenuItem>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <MdDivider />

          {/* Section 2: Giao diện (Theme / Appearance) */}
          <div className="space-y-3">
            <label className="block md-typescale-title-medium font-bold text-[var(--app-title)]">
              {t.themeModeLabel}
            </label>

            <div className="relative" ref={themeRef}>
              <button
                type="button"
                onClick={() => {
                  setThemeMenuOpen((prev) => !prev);
                  setLangMenuOpen(false);
                }}
                className="w-full h-14 px-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-between cursor-pointer transition-colors text-left"
                aria-haspopup="listbox"
                aria-expanded={themeMenuOpen}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <span className="material-symbols-outlined text-xl text-[var(--app-primary)] flex-shrink-0">
                    {currentThemeIcon}
                  </span>
                  <span className="md-typescale-body-large font-medium text-[var(--app-text-primary)] truncate">
                    {currentThemeLabel}
                  </span>
                </div>
                <span
                  className={`material-symbols-outlined text-xl text-[var(--app-text-secondary)] flex-shrink-0 transition-transform duration-200 ${
                    themeMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  arrow_drop_down
                </span>
              </button>

              {/* Theme Dropdown Menu */}
              {themeMenuOpen && (
                <div
                  className="absolute left-0 right-0 top-full mt-2 bg-[var(--app-card-bg)] rounded-2xl md-elevation-3 border border-[var(--app-border)] py-1.5 z-50 overflow-hidden shadow-xl"
                  role="listbox"
                >
                  {themeOptions.map((opt) => {
                    const isSelected = opt.key === themeMode;
                    return (
                      <MdMenuItem
                        key={opt.key}
                        onClick={() => {
                          setThemeMode(opt.key);
                          setThemeMenuOpen(false);
                        }}
                      >
                        <span
                          className={`material-symbols-outlined text-xl ${
                            isSelected ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)]'
                          }`}
                          slot="start"
                        >
                          {opt.icon}
                        </span>
                        <div
                          slot="headline"
                          className={`md-typescale-body-large ${
                            isSelected
                              ? 'font-bold text-[var(--app-primary)]'
                              : 'font-medium text-[var(--app-text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </div>
                        {isSelected && (
                          <span
                            className="material-symbols-outlined text-xl text-[var(--app-primary)]"
                            slot="end"
                          >
                            check
                          </span>
                        )}
                      </MdMenuItem>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
