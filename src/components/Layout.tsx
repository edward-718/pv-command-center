import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { Toaster } from './Toaster';
import { useStore } from '@/store/useStore';

export function Layout() {
  const location = useLocation();
  const generateNotifications = useStore((s) => s.generateNotifications);

  useEffect(() => {
    generateNotifications();
    const timer = setInterval(generateNotifications, 60 * 1000);
    return () => clearInterval(timer);
  }, [generateNotifications]);

  return (
    <div className="h-full flex bg-ink-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-50 bg-cobalt-600 text-white px-3 py-2 rounded-lg text-[12px] font-medium shadow-panel"
      >
        跳转到主内容
      </a>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main id="main-content" className="flex-1 overflow-y-auto scrollbar-thin">
          <div
            className="max-w-[1440px] mx-auto px-8 py-7 animate-fade-in"
            key={location.pathname}
          >
            <Outlet />
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}
