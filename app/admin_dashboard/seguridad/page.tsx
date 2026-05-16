import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';
import { normalizeRole, hasAccess, getDefaultRoute } from '@/lib/roles';
import SeguridadClient from './SeguridadClient';

export default async function SeguridadAuditoriaPage() {
  // RBAC: Only superadmin can access security logs
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const role = normalizeRole(user.user_metadata?.role);
    if (!hasAccess(role, '/admin_dashboard/seguridad')) {
      redirect(getDefaultRoute(role));
    }
  }

  return <SeguridadClient />;
}
