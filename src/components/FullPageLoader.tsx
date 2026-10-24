'use client';

import React from 'react';
import styles from './FullPageLoader.module.css';

interface FullPageLoaderProps {
  label?: string;
  sublabel?: string;
  fullPage?: boolean;
}

export default function FullPageLoader({
  label = 'Đang tải dữ liệu...',
  sublabel = 'Vietnamese with Ryan',
  fullPage = true,
}: FullPageLoaderProps) {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-8 max-w-sm px-4">
      {/* Book Loader Animation */}
      <div className={styles.loaderWrapper}>
        <div className={styles.book}>
          <div className={styles.bookPgShadow} />
          <div className={styles.bookPg} />
          <div className={`${styles.bookPg} ${styles.bookPg2}`} />
          <div className={`${styles.bookPg} ${styles.bookPg3}`} />
          <div className={`${styles.bookPg} ${styles.bookPg4}`} />
          <div className={`${styles.bookPg} ${styles.bookPg5}`} />
        </div>
      </div>

      {/* Text Branding & Status */}
      <div className="text-center space-y-1.5 pt-2">
        <h3 className="md-typescale-title-medium font-bold text-[var(--app-title)] tracking-tight">
          {label}
        </h3>
        {sublabel && (
          <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );

  // Always render fullPage overlay per project architectural rule:
  // "Thay tất cả các loader bằng màn hình loader full page (cho dù là load để tải cho toàn trang hay load cho một phần nào đó trên trang)"
  return (
    <div
      className="fixed inset-0 z-[9999] bg-[var(--app-bg)]/95 backdrop-blur-md flex flex-col items-center justify-center select-none transition-all duration-300"
      role="status"
      aria-live="polite"
    >
      {content}
    </div>
  );
}
