'use server';

import { createAdminClient } from '@/lib/utils/supabase/admin';
import { createClient } from '@/lib/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { logSecurityEvent } from '@/lib/utils/auditLogger';

async function getAdminUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    return {
      userName: user.user_metadata?.full_name || user.email,
      userRole: user.user_metadata?.role || 'Admin',
    };
  }
  return { userName: 'Desconocido', userRole: 'Desconocido' };
}

export async function createUser(formData: FormData) {
  const adminAuthClient = createAdminClient().auth.admin;

  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const rawData = {
    full_name: formData.get('fullName') as string,
    phone: formData.get('phone') as string,
    role: formData.get('role') as string,
    sede: formData.get('sede') as string,
    username: formData.get('username') as string,
    status: 'Activo',
  };

  const supabase = await createClient();
  const { data: { user: caller } } = await supabase.auth.getUser();
  if (!caller) {
    return { success: false, error: 'No autorizado' };
  }
  const callerMetadata = caller.user_metadata || {};
  const callerRole = callerMetadata.role ? callerMetadata.role.toLowerCase() : 'especialista';
  const callerSede = callerMetadata.sede || '';

  if (callerRole === 'coordinador') {
    const requestedRole = rawData.role?.toLowerCase();
    if (requestedRole === 'superadmin') {
      return { success: false, error: 'Un coordinador no puede crear administradores globales' };
    }
    
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(callerSede);
    let instQuery = supabase.from('instituciones').select('id, nombre').eq('activa', true);
    if (isUUID) {
      instQuery = instQuery.eq('id', callerSede);
    } else {
      instQuery = instQuery.eq('nombre', callerSede);
    }
    const { data: inst } = await instQuery.maybeSingle();
    if (inst) {
      if (rawData.sede !== inst.id && rawData.sede !== inst.nombre) {
        return { success: false, error: 'Un coordinador solo puede crear usuarios para su propia sede' };
      }
    } else {
      return { success: false, error: 'La sede del coordinador no se pudo verificar' };
    }
  }

  try {
    const { data, error } = await adminAuthClient.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: rawData,
    });

    if (error) {
      console.error('Error creating user via admin API:', error);
      const admin = await getAdminUser();
      await logSecurityEvent({
        ...admin,
        action: 'Creación de Usuario',
        module: 'Gestión de Personal',
        details: `Intento fallido al crear usuario "${rawData.full_name}"`,
        status: 'Fallido'
      });
      return { success: false, error: error.message };
    }

    const admin = await getAdminUser();
    await logSecurityEvent({
      ...admin,
      action: 'Creación de Usuario',
      module: 'Gestión de Personal',
      details: `Creó un nuevo perfil para "${rawData.full_name}"`,
      status: 'Éxito'
    });

    revalidatePath('/admin_dashboard/usuarios');
    return { success: true, data: data.user };
  } catch (err: any) {
    console.error('Unexpected error creating user:', err);
    return { success: false, error: err.message || 'Error inesperado' };
  }
}

export async function updateUser(userId: string, formData: FormData) {
  const adminAuthClient = createAdminClient().auth.admin;

  const password = formData.get('password') as string | null;
  const status = formData.get('status') as string;
  
  const updates: any = {
    user_metadata: {
      phone: formData.get('phone') as string,
      status: status,
      role: formData.get('role') as string,
      sede: formData.get('sede') as string,
    }
  };

  const supabase = await createClient();
  const { data: { user: caller } } = await supabase.auth.getUser();
  if (!caller) {
    return { success: false, error: 'No autorizado' };
  }
  const callerMetadata = caller.user_metadata || {};
  const callerRole = callerMetadata.role ? callerMetadata.role.toLowerCase() : 'especialista';
  const callerSede = callerMetadata.sede || '';

  if (callerRole === 'coordinador') {
    const requestedRole = updates.user_metadata.role?.toLowerCase();
    if (requestedRole === 'superadmin') {
      return { success: false, error: 'Un coordinador no puede promover a un administrador global' };
    }

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(callerSede);
    let instQuery = supabase.from('instituciones').select('id, nombre').eq('activa', true);
    if (isUUID) {
      instQuery = instQuery.eq('id', callerSede);
    } else {
      instQuery = instQuery.eq('nombre', callerSede);
    }
    const { data: inst } = await instQuery.maybeSingle();
    if (inst) {
      if (updates.user_metadata.sede !== inst.id && updates.user_metadata.sede !== inst.nombre) {
        return { success: false, error: 'Un coordinador solo puede actualizar usuarios para su propia sede' };
      }

      // Check if target user belongs to caller's sede
      const { data: targetUser, error: targetError } = await adminAuthClient.getUserById(userId);
      if (targetError || !targetUser) {
        return { success: false, error: 'Usuario no encontrado' };
      }
      const targetUserSede = targetUser.user.user_metadata?.sede;
      if (targetUserSede !== inst.id && targetUserSede !== inst.nombre && targetUser.user.id !== caller.id) {
        return { success: false, error: 'No tienes permiso para modificar usuarios de otras sedes' };
      }
    } else {
      return { success: false, error: 'La sede del coordinador no se pudo verificar' };
    }
  }

  if (password && password.trim() !== '') {
    updates.password = password;
  }

  // To truly prevent login, we can use ban_duration. If "Inactivo", ban for 10 years.
  // If "Activo", remove ban.
  if (status === 'Inactivo') {
    updates.ban_duration = '876000h'; // 100 years
  } else if (status === 'Activo') {
    updates.ban_duration = 'none';
  }

  try {
    // We first get the current user to merge metadata properly
    const { data: currentUser, error: fetchError } = await adminAuthClient.getUserById(userId);
    if (fetchError) throw fetchError;

    updates.user_metadata = {
      ...currentUser.user.user_metadata,
      ...updates.user_metadata,
    };

    const { data, error } = await adminAuthClient.updateUserById(userId, updates);

    if (error) {
      console.error('Error updating user via admin API:', error);
      const admin = await getAdminUser();
      await logSecurityEvent({
        ...admin,
        action: 'Modificación de Usuario',
        module: 'Gestión de Personal',
        details: `Fallo al actualizar el perfil de "${currentUser.user.user_metadata?.full_name || userId}"`,
        status: 'Fallido'
      });
      return { success: false, error: error.message };
    }

    const admin = await getAdminUser();
    await logSecurityEvent({
      ...admin,
      action: 'Modificación de Usuario',
      module: 'Gestión de Personal',
      details: `Actualizó el perfil de "${currentUser.user.user_metadata?.full_name || userId}"`,
      status: 'Éxito'
    });

    revalidatePath('/admin_dashboard/usuarios');
    return { success: true, data: data.user };
  } catch (err: any) {
    console.error('Unexpected error updating user:', err);
    return { success: false, error: err.message || 'Error inesperado' };
  }
}

export async function toggleUserStatus(userId: string, currentStatus: string) {
  const adminAuthClient = createAdminClient().auth.admin;
  const newStatus = currentStatus === 'Activo' ? 'Inactivo' : 'Activo';
  
  const updates: any = {
    user_metadata: {
      status: newStatus,
    }
  };

  const supabase = await createClient();
  const { data: { user: caller } } = await supabase.auth.getUser();
  if (!caller) {
    return { success: false, error: 'No autorizado' };
  }
  const callerMetadata = caller.user_metadata || {};
  const callerRole = callerMetadata.role ? callerMetadata.role.toLowerCase() : 'especialista';
  const callerSede = callerMetadata.sede || '';

  if (callerRole === 'coordinador') {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(callerSede);
    let instQuery = supabase.from('instituciones').select('id, nombre').eq('activa', true);
    if (isUUID) {
      instQuery = instQuery.eq('id', callerSede);
    } else {
      instQuery = instQuery.eq('nombre', callerSede);
    }
    const { data: inst } = await instQuery.maybeSingle();
    if (inst) {
      const { data: targetUser, error: targetError } = await adminAuthClient.getUserById(userId);
      if (targetError || !targetUser) {
        return { success: false, error: 'Usuario no encontrado' };
      }
      const targetUserSede = targetUser.user.user_metadata?.sede;
      if (targetUserSede !== inst.id && targetUserSede !== inst.nombre && targetUser.user.id !== caller.id) {
        return { success: false, error: 'No tienes permiso para modificar usuarios de otras sedes' };
      }
    } else {
      return { success: false, error: 'La sede del coordinador no se pudo verificar' };
    }
  }

  if (newStatus === 'Inactivo') {
    updates.ban_duration = '876000h';
  } else {
    updates.ban_duration = 'none';
  }

  try {
    const { data: currentUser, error: fetchError } = await adminAuthClient.getUserById(userId);
    if (fetchError) throw fetchError;

    updates.user_metadata = {
      ...currentUser.user.user_metadata,
      status: newStatus,
    };

    const { data, error } = await adminAuthClient.updateUserById(userId, updates);

    if (error) {
      const admin = await getAdminUser();
      await logSecurityEvent({
        ...admin,
        action: 'Modificación de Estado',
        module: 'Gestión de Personal',
        details: `Fallo al cambiar el estado a ${newStatus} para "${currentUser.user.user_metadata?.full_name || userId}"`,
        status: 'Fallido'
      });
      return { success: false, error: error.message };
    }

    const admin = await getAdminUser();
    await logSecurityEvent({
      ...admin,
      action: 'Modificación de Estado',
      module: 'Gestión de Personal',
      details: `Actualizó el estado a ${newStatus} para "${currentUser.user.user_metadata?.full_name || userId}"`,
      status: 'Éxito'
    });

    revalidatePath('/admin_dashboard/usuarios');
    return { success: true, data: data.user };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error inesperado' };
  }
}
