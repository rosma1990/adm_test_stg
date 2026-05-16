import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';
import { normalizeRole, hasAccess, getDefaultRoute } from '@/lib/roles';
import InstitucionesClient from './InstitucionesClient';

export default async function InstitucionesPage() {
  // RBAC: Only superadmin can access instituciones management
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const role = normalizeRole(user.user_metadata?.role);
    if (!hasAccess(role, '/admin_dashboard/instituciones')) {
      redirect(getDefaultRoute(role));
    }
  }

  return <InstitucionesClient />;
}
