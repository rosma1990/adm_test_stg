import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { redirect } from 'next/navigation';
import { normalizeRole, hasAccess, getDefaultRoute } from '@/lib/roles';
import { fetchInstitutionSchedule } from './actions';
import HorariosClient from './HorariosClient';

export default async function HorariosPage() {
  const supabase = await createClient();

  // ── 1. Auth & RBAC ────────────────────────────────────────
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRole = normalizeRole(user.user_metadata?.role);

  if (!hasAccess(userRole, '/admin_dashboard/horarios')) {
    redirect(getDefaultRoute(userRole));
  }

  // ── 2. Load active institutions ───────────────────────────
  const adminSupabase = createAdminClient();
  const { data: instituciones } = await adminSupabase
    .from('instituciones')
    .select('id, nombre')
    .eq('activa', true)
    .order('nombre');

  const allInstituciones = instituciones || [];

  // ── 3. Resolve current user's sede ───────────────────────
  let userSedeId: string | null = null;
  const userSedeMeta = user.user_metadata?.sede || '';

  if (userSedeMeta) {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userSedeMeta);
    let instQuery = adminSupabase.from('instituciones').select('id').eq('activa', true);
    instQuery = isUUID
      ? instQuery.eq('id', userSedeMeta)
      : instQuery.eq('nombre', userSedeMeta);
    const { data: inst } = await instQuery.maybeSingle();
    if (inst) userSedeId = inst.id;
  }

  // ── 4. Determine which instituciones to show ──────────────
  // Coordinador: only their sede
  // Superadmin: all
  let filteredInstituciones = allInstituciones;
  if (userRole === 'coordinador' && userSedeId) {
    filteredInstituciones = allInstituciones.filter(i => i.id === userSedeId);
  }

  // ── 5. Determine default institution to load ──────────────
  const defaultInstitucionId =
    userRole === 'coordinador'
      ? (userSedeId || filteredInstituciones[0]?.id || null)
      : (filteredInstituciones[0]?.id || null);

  // ── 6. Load initial schedule for the default institution ──
  const { data: initialSchedule } = defaultInstitucionId
    ? await fetchInstitutionSchedule(defaultInstitucionId)
    : { data: [] };

  return (
    <HorariosClient
      instituciones={filteredInstituciones}
      initialInstitucionId={defaultInstitucionId}
      initialSchedule={initialSchedule || []}
      currentUserRole={userRole}
      currentUserSedeId={userSedeId}
    />
  );
}
