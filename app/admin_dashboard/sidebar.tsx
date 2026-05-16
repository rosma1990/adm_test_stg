'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/utils/supabase/client';
import { type UserRole, getAllowedRoutes } from '@/lib/roles';

type SidebarProps = {
  userRole: UserRole;
  institutionLogo: string | null;
  institutionName: string | null;
};

export default function Sidebar({ userRole, institutionLogo, institutionName }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const allowedRoutes = getAllowedRoutes(userRole);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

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

  const navContent = (
    <>
      <div className="mb-8 px-4 flex items-center space-x-3">
        <div className="w-10 h-10 flex items-center justify-center flex-shrink-0 rounded-lg overflow-hidden">
          {institutionLogo ? (
            <img
              src={institutionLogo}
              alt={institutionName || 'Institución'}
              className="w-10 h-10 object-contain"
            />
          ) : (
            <Image
              src="/neuro-test-logo.png"
              alt="NEURO TEST Logo"
              width={40}
              height={40}
            />
          )}
        </div>
        <div className="min-w-0">
          {institutionName ? (
            <>
              <h1
                className={`leading-tight tracking-tight ${institutionName.length > 30 ? 'text-xs' : institutionName.length > 20 ? 'text-sm' : 'text-base'}`}
                style={{
                  fontFamily: 'var(--font-inter-next), Inter, sans-serif',
                  fontWeight: 700,
                  color: '#002D62',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  wordBreak: 'break-word',
                }}
              >
                {institutionName}
              </h1>
              <p className="text-[10px] text-slate-400 font-label-xs tracking-wide uppercase mt-0.5">NEURO TEST</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl tracking-tight" style={{ fontFamily: 'var(--font-inter-next), Inter, sans-serif', fontWeight: 700, color: '#002D62' }}>NEURO TEST</h1>
              <p className="text-xs text-slate-500 font-label-xs">Panel de Administración</p>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-1">
        {allowedRoutes.map((route) => (
          <Link key={route.path} className={getLinkClass(route.path)} href={route.path}>
            <span className="material-symbols-outlined">{route.icon}</span>
            <span>{route.label}</span>
          </Link>
        ))}
      </div>

      <div className="mt-auto space-y-1 pt-4 border-t border-slate-200">
        <button onClick={handleLogout} className="w-full flex items-center space-x-3 px-3 py-2 text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 transition-all cursor-pointer active:opacity-80 duration-200 ease-in-out rounded-md">
          <span className="material-symbols-outlined">logout</span>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-[60] p-2 rounded-lg bg-white shadow-md border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
        aria-label="Abrir menú"
      >
        <span className="material-symbols-outlined">menu</span>
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-[70] transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <nav
        className={`md:hidden fixed left-0 top-0 h-full w-[280px] z-[80] flex flex-col py-6 px-4 space-y-2 bg-slate-50 border-r border-slate-200 font-inter text-sm font-medium transform transition-transform duration-300 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Cerrar menú"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
        {navContent}
      </nav>

      {/* Desktop sidebar */}
      <nav className="hidden md:flex flex-col h-full py-6 px-4 space-y-2 fixed left-0 top-0 w-[280px] rounded-none border-r border-slate-200 bg-slate-50 font-inter text-sm font-medium z-50">
        {navContent}
      </nav>
    </>
  );
}
