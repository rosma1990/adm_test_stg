import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { notFound } from 'next/navigation';
import CitaDetailClient from './CitaDetailClient';
import { logSecurityEvent } from '@/lib/utils/auditLogger';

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
      assessments (
        id,
        folio_number,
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

  if (error || !appointment) {
    console.error("Error fetching appointment details:", error);
    notFound();
  }

  if (user) {
    const assessment = Array.isArray(appointment.assessments) ? appointment.assessments[0] : appointment.assessments;
    const child = Array.isArray(assessment?.children) ? assessment?.children[0] : assessment?.children;
    const childName = child?.nombre || 'Desconocido';
    await logSecurityEvent({
      userName: user.user_metadata?.full_name || user.email || 'Desconocido',
      userRole: user.user_metadata?.role || 'Admin',
      action: 'Acceso a Detalle de Cita',
      module: 'Citas',
      details: `Visualizó detalles de cita para paciente ${childName}`,
      status: 'Éxito'
    });
  }

  return <CitaDetailClient appointment={appointment} />;
}
