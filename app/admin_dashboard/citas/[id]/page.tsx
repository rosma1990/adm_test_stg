import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { notFound } from 'next/navigation';
import CitaDetailClient from './CitaDetailClient';

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params;
  const appointmentId = resolvedParams.id;
  
  const supabase = await createClient();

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

  return <CitaDetailClient appointment={appointment} />;
}
