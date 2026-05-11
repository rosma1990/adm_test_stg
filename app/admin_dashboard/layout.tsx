import React from 'react';
import Sidebar from './sidebar';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { session }, error } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  const userMetadata = session.user?.user_metadata || {};
  const avatarUrl = userMetadata.avatar_url;

  return (
    <div className="bg-background text-on-background font-body-sm text-body-sm h-screen w-full overflow-hidden flex">
      {/* SideNavBar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col ml-0 md:ml-[280px] h-screen">
        {/* TopNavBar */}
        <header className="fixed top-0 right-0 left-0 md:left-[280px] h-16 flex justify-between items-center px-8 z-30 bg-white border-b border-slate-200 shadow-sm font-inter antialiased text-sm font-medium">
          <div className="flex items-center flex-1">
            <div className="relative w-64 mr-4 hidden md:block">
              <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400">search</span>
              <input className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-DEFAULT bg-slate-50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-sm transition-all text-on-surface" placeholder="Buscar..." type="text" />
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button className="text-slate-500 hover:bg-slate-50 hover:text-blue-600 transition-colors p-2 rounded-full cursor-pointer active:opacity-80 transition-all relative">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
            </button>
            <button className="text-slate-500 hover:bg-slate-50 hover:text-blue-600 transition-colors px-3 py-1.5 rounded-DEFAULT border border-slate-200 cursor-pointer active:opacity-80 transition-all hidden sm:block">
              Settings
            </button>
            <div className="w-8 h-8 rounded-full bg-primary-fixed-dim overflow-hidden border border-slate-200 cursor-pointer flex items-center justify-center">
              {avatarUrl ? (
                <img alt="User Avatar" className="w-full h-full object-cover" src={avatarUrl} />
              ) : (
                <span className="material-symbols-outlined text-primary">account_circle</span>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard Canvas */}
        <main className="flex-1 overflow-y-auto mt-16 p-lg bg-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
