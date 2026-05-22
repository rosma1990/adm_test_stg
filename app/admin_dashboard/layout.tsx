import React from 'react';
import Sidebar from './sidebar';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';
import { normalizeRole } from '@/lib/roles';
import { resolveInstitution } from '@/lib/institutions';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  // Use getUser() for reliable server-side auth + metadata (including Google avatar)
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  const userMetadata = user.user_metadata || {};
  const avatarUrl = userMetadata.avatar_url || userMetadata.picture;
  const userRole = normalizeRole(userMetadata.role);

  const userName = userMetadata.full_name || userMetadata.nombre || userMetadata.name || user.email?.split('@')[0] || 'Usuario';
  const getRoleLabel = (role: string) => {
    switch (role.toLowerCase()) {
      case 'superadmin':
        return 'Superadministrador';
      case 'coordinador':
        return 'Coordinador';
      case 'especialista':
        return 'Especialista';
      default:
        return role.charAt(0).toUpperCase() + role.slice(1);
    }
  };
  const roleLabel = getRoleLabel(userRole);

  // Fetch institution branding for the sidebar
  let institutionLogo: string | null = null;
  let institutionName: string | null = null;
  if (userMetadata.sede) {
    const inst = await resolveInstitution(userMetadata.sede);
    if (inst) {
      institutionLogo = inst.logo_url;
      institutionName = inst.nombre;
    }
  }

  return (
    <div className="bg-background text-on-background font-body-sm text-body-sm h-screen w-full overflow-hidden flex">
      {/* SideNavBar */}
      <Sidebar
        userRole={userRole}
        institutionLogo={institutionLogo}
        institutionName={institutionName}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col ml-0 md:ml-[280px] h-screen min-w-0 overflow-x-hidden">
        {/* TopNavBar */}
        <header className="fixed top-0 right-0 left-0 md:left-[280px] h-16 flex justify-between items-center px-4 md:px-8 z-30 bg-white border-b border-slate-200 shadow-sm font-inter antialiased text-sm font-medium">
          <div className="flex items-center flex-1">
            {/* Spacer for mobile hamburger button */}
            <div className="w-12 md:hidden"></div>
          </div>
          <div className="flex items-center space-x-2 md:space-x-3 min-w-0">
            <div className="flex flex-col text-right mr-1.5 min-w-0">
              <span className="text-xs font-semibold text-slate-800 leading-tight max-w-[120px] sm:max-w-[240px] truncate block" title={userName}>
                {userName}
              </span>
              <span className="text-[10px] text-slate-500 leading-tight font-medium uppercase tracking-wider mt-0.5 truncate block">
                {roleLabel}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary-fixed-dim overflow-hidden border border-slate-200 cursor-pointer flex items-center justify-center flex-shrink-0">
              {avatarUrl ? (
                <img alt="User Avatar" className="w-full h-full object-cover" src={avatarUrl} referrerPolicy="no-referrer" />
              ) : (
                <span className="material-symbols-outlined text-primary">account_circle</span>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard Canvas */}
        <main className="flex-1 overflow-y-auto mt-16 p-md md:p-lg bg-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
