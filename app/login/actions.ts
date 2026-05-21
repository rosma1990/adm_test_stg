'use server';

import { logSecurityEvent } from '@/lib/utils/auditLogger';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { createClient } from '@/lib/utils/supabase/server';

export async function logAuthEvent(email: string, status: 'Éxito' | 'Fallido', errorMsg?: string) {
  await logSecurityEvent({
    userName: email,
    userRole: 'Desconocido',
    action: 'Intento de Inicio de Sesión',
    module: 'Autenticación',
    details: status === 'Éxito' 
      ? `Inicio de sesión exitoso para "${email}"`
      : `Fallo de autenticación${errorMsg ? ` (${errorMsg})` : ''} para "${email}"`,
    status,
  });
}

/**
 * Server Action para autenticar a un usuario con control de fuerza bruta y bloqueo automático.
 */
export async function authenticateUserAction(email: string, password: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const adminSupabase = createAdminClient();

  // 1. Buscar al usuario por correo usando el cliente admin
  const { data: usersData, error: listError } = await adminSupabase.auth.admin.listUsers({ perPage: 1000 });
  if (listError) {
    console.error('Error listing users for verification:', listError);
    return { success: false, error: 'Error del sistema al iniciar sesión' };
  }

  const targetUser = usersData?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());

  // 2. Si el usuario existe, verificar si ya está inactivo/bloqueado
  const currentAttempts = targetUser?.user_metadata?.failed_login_attempts || 0;
  if (targetUser) {
    const isBanned = !!(targetUser.banned_until && new Date(targetUser.banned_until) > new Date());
    const isInactive = targetUser.user_metadata?.status === 'Inactivo';
    
    if (isBanned || isInactive || currentAttempts >= 3) {
      // Sincronizar el estado en los metadatos si está baneado o superó intentos pero no figura inactivo
      if ((isBanned || currentAttempts >= 3) && !isInactive) {
        await adminSupabase.auth.admin.updateUserById(targetUser.id, {
          user_metadata: { ...targetUser.user_metadata, status: 'Inactivo' }
        });
      }
      return {
        success: false,
        error: 'Esta cuenta ha sido bloqueada. Contacte al administrador para restablecer el acceso.'
      };
    }
  }

  // 3. Intentar iniciar sesión con el cliente Supabase del servidor
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (authError) {
    // Registrar el intento fallido en los logs de auditoría de seguridad
    await logAuthEvent(email, 'Fallido', authError.message);

    // Si el usuario existe en el sistema, evaluar si alcanza el límite de 3 intentos fallidos
    if (targetUser) {
      const newAttempts = currentAttempts + 1;
      
      // Actualizar el contador en los metadatos
      await adminSupabase.auth.admin.updateUserById(targetUser.id, {
        user_metadata: {
          ...targetUser.user_metadata,
          failed_login_attempts: newAttempts
        }
      });

      if (newAttempts >= 3) {
        // Bloquear al usuario
        await adminSupabase.auth.admin.updateUserById(targetUser.id, {
          ban_duration: '876000h',
          user_metadata: {
            ...targetUser.user_metadata,
            status: 'Inactivo',
            failed_login_attempts: newAttempts,
            lock_reason: 'Exceso de intentos de inicio de sesión fallidos'
          }
        });

        await logSecurityEvent({
          userName: email,
          userRole: targetUser.user_metadata?.role || 'Desconocido',
          action: 'Bloqueo de Cuenta',
          module: 'Autenticación',
          details: `Cuenta bloqueada automáticamente tras alcanzar 3 intentos fallidos consecutivos para "${email}"`,
          status: 'Fallido',
        });

        return {
          success: false,
          error: 'Su cuenta ha sido bloqueada tras 3 intentos fallidos. Contacte al administrador.'
        };
      } else {
        const remaining = 3 - newAttempts;
        return {
          success: false,
          error: `Credenciales inválidas. Le quedan ${remaining} intento(s) antes de que su cuenta sea bloqueada.`
        };
      }
    }

    // Mensaje de error genérico para cuentas no registradas (evita enumeración de usuarios)
    return {
      success: false,
      error: 'Credenciales inválidas o error en el inicio de sesión'
    };
  }

  // 4. Login Exitoso
  const user = authData.user;
  const userRole = user?.user_metadata?.role || 'Desconocido';

  // Si el usuario existe, reiniciar su contador de intentos fallidos a 0
  if (targetUser) {
    await adminSupabase.auth.admin.updateUserById(targetUser.id, {
      user_metadata: {
        ...targetUser.user_metadata,
        failed_login_attempts: 0
      }
    });
  }
  
  // Registrar el inicio de sesión exitoso en la auditoría
  await logSecurityEvent({
    userName: email,
    userRole: userRole,
    action: 'Intento de Inicio de Sesión',
    module: 'Autenticación',
    details: `Inicio de sesión exitoso para "${email}"`,
    status: 'Éxito',
  });

  return { success: true };
}


