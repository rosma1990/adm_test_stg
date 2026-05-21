import React from 'react';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';
import { normalizeRole, hasAccess, getDefaultRoute } from '@/lib/roles';
import UsuariosClient from './UsuariosClient';
import { resolveInstitution, cleanString } from '@/lib/institutions';

export default async function UsuariosPage() {
  // RBAC: Check role access
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const currentUserRole = normalizeRole(user?.user_metadata?.role);
  const currentUserSede = user?.user_metadata?.sede || '';

  if (user) {
    if (!hasAccess(currentUserRole, '/admin_dashboard/usuarios')) {
      redirect(getDefaultRoute(currentUserRole));
    }
  }

  // Fetch active instituciones for the sede selector
  const adminSupabase = createAdminClient();
  const { data: instituciones } = await adminSupabase
    .from('instituciones')
    .select('id, nombre')
    .eq('activa', true)
    .order('nombre');

  // Resolve Sede / Institution ID if coordinator or not superadmin
  let userSedeName: string | null = null;
  let userSedeId: string | null = null;
  if (currentUserRole !== 'superadmin' && currentUserSede) {
    const inst = await resolveInstitution(currentUserSede);
    if (inst) {
      userSedeId = inst.id;
      userSedeName = inst.nombre;
    }
  }

  // Filter active instituciones if coordinator
  let filteredInstituciones = instituciones || [];
  if (currentUserRole === 'coordinador' && (userSedeId || userSedeName)) {
    filteredInstituciones = filteredInstituciones.filter(
      (inst) => inst.id === userSedeId || inst.nombre === userSedeName
    );
  }

  const adminAuthClient = createAdminClient().auth.admin;
  
  // Fetch users from Supabase Auth
  const { data, error } = await adminAuthClient.listUsers();
  
  let formattedUsers: any[] = [];
  
  if (!error && data?.users) {
    formattedUsers = data.users.map((userObj) => {
      const meta = userObj.user_metadata || {};
      const identities = userObj.identities || [];
      const isGoogle = identities.some(id => id.provider === 'google');
      
      // Formatting Last Access
      const lastAccessDate = userObj.last_sign_in_at ? new Date(userObj.last_sign_in_at) : null;
      let lastAccessStr = 'Nunca';
      
      if (lastAccessDate) {
        const today = new Date();
        const diffTime = Math.abs(today.getTime() - lastAccessDate.getTime());
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
          lastAccessStr = `Hoy, ${lastAccessDate.toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' })}`;
        } else if (diffDays === 1) {
          lastAccessStr = `Ayer, ${lastAccessDate.toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' })}`;
        } else {
          lastAccessStr = `Hace ${diffDays} días`;
        }
      }

      const status = userObj.banned_until ? 'Inactivo' : (meta.status || (userObj.confirmed_at ? 'Activo' : 'Pendiente'));

      return {
        id: userObj.id,
        name: meta.full_name || userObj.email?.split('@')[0] || 'Desconocido',
        email: userObj.email || '',
        role: meta.role || (isGoogle ? 'Usuario Google' : 'Usuario'),
        sede: meta.sede || 'No asignada',
        status: status,
        lastAccess: lastAccessStr,
        phone: meta.phone || '',
        avatar: meta.avatar_url || ''
      };
    });

    // If coordinator, filter user list by their sede
    if (currentUserRole === 'coordinador') {
      const cleanUserSedeName = userSedeName ? cleanString(userSedeName) : '';
      formattedUsers = formattedUsers.filter((u) => {
        if (u.id === user?.id) return true; // Always show self
        const uSede = u.sede;
        if (!uSede) return false;
        
        // Match UUID directly
        if (userSedeId && uSede === userSedeId) return true;
        
        // Match normalized name
        if (cleanUserSedeName && cleanString(uSede) === cleanUserSedeName) return true;
        
        return false;
      });
    }
  } else {
    console.error("Error fetching users:", error);
  }

  // Sort: superadmins/admins first, then alphabetically
  formattedUsers.sort((a, b) => {
    const roleA = a.role.toLowerCase();
    const roleB = b.role.toLowerCase();
    if (roleA.includes('admin') && !roleB.includes('admin')) return -1;
    if (!roleA.includes('admin') && roleB.includes('admin')) return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <UsuariosClient
      initialUsers={formattedUsers}
      instituciones={filteredInstituciones}
      currentUserRole={currentUserRole}
      currentUserSede={userSedeName || currentUserSede}
    />
  );
}
