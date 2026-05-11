'use server';

import { logSecurityEvent } from '@/lib/utils/auditLogger';

export async function logAuthEvent(email: string, status: 'Éxito' | 'Fallido', errorMsg?: string) {
  // Try to find the user in Supabase to get their role, but if they failed login we might not have it.
  // We'll log the email as the user_name for now.
  await logSecurityEvent({
    userName: email,
    userRole: 'Desconocido', // Or fetch from profile if we want
    action: 'Intento de Inicio de Sesión',
    module: 'Autenticación',
    details: status === 'Éxito' 
      ? `Inicio de sesión exitoso para "${email}"`
      : `Fallo de autenticación${errorMsg ? ` (${errorMsg})` : ''} para "${email}"`,
    status,
  });
}
