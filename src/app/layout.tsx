import type { Metadata } from 'next';
import './globals.css';
import MaterialWebLoader from '@/components/MaterialWebLoader';

export const metadata: Metadata = {
  title: 'Vietnamese with Ryan - Classroom & Grade Sync',
  description: 'Material Design 3 activities & grade sync system for Google Classroom',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body className="min-h-screen antialiased">
        <MaterialWebLoader />
        {children}
      </body>
    </html>
  );
}
