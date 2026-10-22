import type { Metadata } from 'next';
import './globals.css';
import MaterialWebLoader from '@/components/MaterialWebLoader';
import { AppProvider } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import MobileTopBar from '@/components/MobileTopBar';
import BottomNav from '@/components/BottomNav';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Vietnamese with Ryan',
  description: 'Vietnamese with Ryan - Web App đồng bộ hoạt động & điểm số Google Classroom',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Vietnamese with Ryan',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:ital,wght@0,400;0,500;0,700;1,400;1,500;1,700&family=Google+Sans+Text:ital,wght@0,400;0,500;0,700;1,400;1,500;1,700&family=Roboto:wght@300;400;500;700&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#ab2124" />
      </head>
      <body className="min-h-screen antialiased bg-[var(--app-bg)] text-[var(--app-text)] font-sans transition-colors">
        <MaterialWebLoader />
        <AppProvider>
          <div className="min-h-screen flex flex-col md:flex-row">
            {/* Desktop Left Sidebar (hidden on mobile) */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Mobile Top Bar (only visible on mobile screens < md) */}
              <MobileTopBar />

              {/* Page Body: pb-20 on mobile to not be covered by BottomNav, pb-6 on desktop */}
              <main className="flex-1 flex flex-col pb-20 md:pb-6">{children}</main>

              {/* Footer */}
              <Footer />
            </div>

            {/* Mobile Bottom Navigation Bar (only visible on mobile screens < md) */}
            <BottomNav />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
