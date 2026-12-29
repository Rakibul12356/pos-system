import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { cn } from '@/lib/utils';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isPos = pathname.startsWith('/pos');

  return (
    <div className="flex h-[100dvh] min-h-0 bg-[#f5f7f6]">
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>

      <div
        className={cn(
          'fixed inset-0 z-40 lg:hidden',
          open ? 'pointer-events-auto' : 'pointer-events-none',
        )}
      >
        <button
          type="button"
          className={cn(
            'absolute inset-0 bg-slate-900/45 transition',
            open ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        />
        <div
          className={cn(
            'absolute left-0 top-0 h-full transition-transform',
            open ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <Sidebar forceExpanded onNavigate={() => setOpen(false)} />
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setOpen(true)} />
        <main
          className={cn(
            'min-h-0 flex-1',
            isPos ? 'overflow-hidden p-3' : 'overflow-auto p-3 sm:p-4 lg:p-6',
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
