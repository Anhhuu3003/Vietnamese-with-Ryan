'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';

export default function Footer() {
  const { lang, authStatus } = useApp();
  const currentYear = new Date().getFullYear();

  // Hide footer completely when teacher is authenticated
  if (authStatus.authenticated) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-[var(--app-border)] bg-[var(--app-card-bg)] py-6 text-center text-xs text-[var(--app-text-secondary)] transition-colors">
      <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          © {currentYear} Vietnamese with Ryan. All rights reserved.
        </div>
        <div className="flex items-center space-x-4">
          <Link href="/privacy" className="hover:underline text-[var(--app-text-secondary)]">
            {lang === 'vi' ? 'Chính sách bảo mật' : 'Privacy Policy'}
          </Link>
          <span>•</span>
          <Link href="/terms" className="hover:underline text-[var(--app-text-secondary)]">
            {lang === 'vi' ? 'Điều khoản dịch vụ' : 'Terms of Service'}
          </Link>
        </div>
      </div>
    </footer>
  );
}
