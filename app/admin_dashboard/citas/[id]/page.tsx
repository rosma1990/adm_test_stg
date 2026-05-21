import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { notFound } from 'next/navigation';
import { normalizeRole } from '@/lib/roles';
import CitaDetailClient from './CitaDetailClient';
import { logSecurityEvent } from '@/lib/utils/auditLogger';
import { resolveInstitution, cleanString } from '@/lib/institutions';

export interface Specialist {
  id: string;
  name: string;
  email: string;
}

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params;
  const appointmentId = resolvedParams.id;
  
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
 
  const { data: appointment, error } = await supabase
    .from('appointments')
    .select(`
      id,
      appointment_datetime,
      status,
      notes,
      created_at,
      institucion_id,
      specialist_id,
      assessments (
        id,
        folio_number,
        conducted_at,
        risk_level,
        total_score,
        notes,
        children (
          id,
          nombre,
          fecha_nacimiento,
          sexo,
          meses_edad,
          parents (
            id,
            nombre,
            telefono,
            email
          )
        )
      )
    `)
    .eq('id', appointmentId)
    .single();

  if (error) {
    console.error("Error fetching appointment details:", error);
    notFound();
  }
  if (!appointment) {
    notFound();
  }

  // Resolve Sede / Institution ID if not superadmin and validate access
  const userMetadata = user?.user_metadata || {};
  const userRole = normalizeRole(userMetadata.role);
  
  if (userRole !== 'superadmin' && appointment.status === 'cancelled') {
    notFound();
  }

  if (userRole !== 'superadmin' && userMetadata.sede) {
    const inst = await resolveInstitution(userMetadata.sede);
    if (inst && appointment.institucion_id !== inst.id) {
      if (user) {
        await logSecurityEvent({
          userName: user.user_metadata?.full_name || user.email || 'Desconocido',
          userRole: user.user_metadata?.role || 'Admin',
          action: 'Acceso No Autorizado',
          module: 'Citas',
          details: `Intento de acceso no autorizado a la cita ${appointmentId}`,
          status: 'Fallido'
        });
      }
      notFound();
    }
  }

  // Resolve institution name for the appointment's sede
  let institutionName: string | null = null;
  if (appointment.institucion_id) {
    const { data: instData } = await supabase
      .from('instituciones')
      .select('id, nombre')
      .eq('id', appointment.institucion_id)
      .maybeSingle();
    institutionName = instData?.nombre || null;
  }

  // Fetch all active specialists using admin client and filter by institution
  const adminAuthClient = createAdminClient().auth.admin;
  const { data: usersResult } = await adminAuthClient.listUsers({ perPage: 1000 });
  console.log('Fetched users count:', usersResult?.users?.length ?? 0);
  let specialists: Specialist[] = [];
  let currentSpecialist: Specialist | null = null;
  if (usersResult?.users && usersResult.users.length > 0) {
    const allUsers = usersResult.users;
    specialists = allUsers
      .filter(u => {
        const role = (u.user_metadata?.role || '').toLowerCase();
        if (role !== 'especialista') return false;
        const userSede = u.user_metadata?.sede || '';
        if (!userSede) return false;
        
        const cleanUserSede = cleanString(userSede);
        const cleanInstName = institutionName ? cleanString(institutionName) : '';

        return (
          userSede === appointment.institucion_id ||
          (cleanInstName && cleanUserSede === cleanInstName)
        );
      })
      .map(u => ({
        id: u.id,
        name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'Especialista',
        email: u.email || ''
      }));
    console.log('Specialists for this institution:', specialists.length);
  } else {
    console.warn('No users fetched from admin client');
    specialists = [];
  }
  if (appointment.specialist_id) {
    currentSpecialist = specialists.find(s => s.id === appointment.specialist_id) || null;
  }

  // Fetch institution schedule configurations (active weekdays & buffer lead days)
  let institutionSchedules: { day_of_week: number; before_days: number | null }[] = [];
  if (appointment.institucion_id) {
    const { data: schedData, error: schedErr } = await supabase
      .from('institution_schedules')
      .select('day_of_week, before_days')
      .eq('institucion_id', appointment.institucion_id);
    if (schedErr) {
      console.error('Error fetching schedules for rescheduling constraints:', schedErr);
    } else {
      institutionSchedules = schedData || [];
    }
  }

  console.log('Specialists passed to client (final):', specialists.length);
  console.log('Institution schedules constraints count:', institutionSchedules.length);

  return (
    <CitaDetailClient 
      appointment={appointment} 
      specialists={specialists} 
      initialSpecialist={currentSpecialist} 
      userRole={userRole}
      institutionSchedules={institutionSchedules}
    />
  );
}
