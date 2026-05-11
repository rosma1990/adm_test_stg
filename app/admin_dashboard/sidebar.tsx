'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/utils/supabase/client';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const getLinkClass = (path: string) => {
    const isActive = pathname === path || (path !== '/admin_dashboard' && pathname.startsWith(path));
    if (isActive) {
      return "flex items-center space-x-3 px-3 py-2 bg-blue-50 text-blue-700 rounded-md font-semibold cursor-pointer active:opacity-80 transition-all duration-200 ease-in-out";
    }
    return "flex items-center space-x-3 px-3 py-2 text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 transition-all cursor-pointer active:opacity-80 duration-200 ease-in-out rounded-md";
  };

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <nav className="hidden md:flex flex-col h-full py-6 px-4 space-y-2 fixed left-0 top-0 w-[280px] rounded-none border-r border-slate-200 bg-slate-50 font-inter text-sm font-medium z-50">
      <div className="mb-8 px-4 flex items-center space-x-3">
        <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary">
          <span className="material-symbols-outlined">mood</span>
        </div>
        <div>
          <h1 className="text-2xl font-black text-blue-600 tracking-tight font-h2">AGA</h1>
          <p className="text-xs text-slate-500 font-label-xs">Asociación Guatemalteca por el Autismo</p>
        </div>
      </div>

      <div className="flex-1 space-y-1">
        <Link className={getLinkClass('/admin_dashboard')} href="/admin_dashboard">
          <span className="material-symbols-outlined">dashboard</span>
          <span>Dashboard</span>
        </Link>
        <Link className={getLinkClass('/admin_dashboard/expedientes')} href="/admin_dashboard/expedientes">
          <span className="material-symbols-outlined">folder</span>
          <span>Expedientes</span>
        </Link>
        <Link className={getLinkClass('/admin_dashboard/citas')} href="/admin_dashboard/citas">
          <span className="material-symbols-outlined">event</span>
          <span>Citas</span>
        </Link>
        <Link className={getLinkClass('/admin_dashboard/usuarios')} href="/admin_dashboard/usuarios">
          <span className="material-symbols-outlined">group</span>
          <span>Usuarios</span>
        </Link>
        <Link className={getLinkClass('/admin_dashboard/seguridad')} href="/admin_dashboard/seguridad">
          <span className="material-symbols-outlined">security</span>
          <span>Seguridad</span>
        </Link>
        <Link className={getLinkClass('/admin_dashboard/reportes')} href="#">
          <span className="material-symbols-outlined">analytics</span>
          <span>Reportes</span>
        </Link>
      </div>

      <div className="mt-auto space-y-1 pt-4 border-t border-slate-200">
        <Link className={getLinkClass('/admin_dashboard/help')} href="#">
          <span className="material-symbols-outlined">help</span>
          <span>Help Center</span>
        </Link>
        <button onClick={handleLogout} className="w-full flex items-center space-x-3 px-3 py-2 text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 transition-all cursor-pointer active:opacity-80 duration-200 ease-in-out rounded-md">
          <span className="material-symbols-outlined">logout</span>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </nav>
  );
}
