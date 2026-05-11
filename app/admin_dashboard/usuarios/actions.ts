'use server';

import { createAdminClient } from '@/lib/utils/supabase/admin';
import { revalidatePath } from 'next/cache';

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

  try {
    const { data, error } = await adminAuthClient.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: rawData,
    });

    if (error) {
      console.error('Error creating user via admin API:', error);
      return { success: false, error: error.message };
    }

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
    }
  };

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
      return { success: false, error: error.message };
    }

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
      return { success: false, error: error.message };
    }

    revalidatePath('/admin_dashboard/usuarios');
    return { success: true, data: data.user };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error inesperado' };
  }
}
