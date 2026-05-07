import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import CitasClient from './CitasClient';

export default async function CitasPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedSearchParams = await searchParams;
  const view = resolvedSearchParams.view as string || 'calendar';
  const searchTerm = (resolvedSearchParams.search as string || '').toLowerCase();
  const page = parseInt(resolvedSearchParams.page as string || '1', 10);
  
  const monthParam = resolvedSearchParams.month as string;
  let currentDate = new Date();
  if (monthParam) {
    const parsed = new Date(monthParam + '-01T00:00:00');
    if (!isNaN(parsed.getTime())) {
      currentDate = parsed;
    }
  }

  const supabase = await createClient();

  const { data: rawAppointments, error } = await supabase
    .from('appointments')
    .select(`
      id,
      appointment_datetime,
      status,
      notes,
      assessments (
        id,
        folio_number,
        children (
          id,
          nombre,
          sexo,
          meses_edad,
          parents (
            id,
            nombre,
            telefono
          )
        )
      )
    `)
    .order('appointment_datetime', { ascending: false })
    .limit(500);

  if (error) {
    console.error("Error fetching appointments:", error);
  }

  let filteredAppointments = (rawAppointments || []).filter(appt => {
    if (!searchTerm) return true;
    const childName = (appt.assessments as any)?.children?.nombre?.toLowerCase() || '';
    const parentName = (appt.assessments as any)?.children?.parents?.nombre?.toLowerCase() || '';
    return childName.includes(searchTerm) || parentName.includes(searchTerm);
  });

  const pendingCount = (rawAppointments || []).filter(a => a.status === 'pending').length;
  
  const today = new Date();
  const todayString = today.toISOString().split('T')[0];
  const todayCount = (rawAppointments || []).filter(a => {
    if (!a.appointment_datetime) return false;
    return a.appointment_datetime.startsWith(todayString);
  }).length;

  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  startOfWeek.setHours(0,0,0,0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);
  
  const weekCount = (rawAppointments || []).filter(a => {
    if (!a.appointment_datetime) return false;
    const d = new Date(a.appointment_datetime);
    return d >= startOfWeek && d < endOfWeek;
  }).length;

  const confirmedMonthCount = (rawAppointments || []).filter(a => {
    if (!a.appointment_datetime || a.status !== 'confirmed') return false;
    const d = new Date(a.appointment_datetime);
    return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  }).length;

  const kpis = {
    pending: pendingCount,
    today: todayCount,
    week: weekCount,
    monthConfirmed: confirmedMonthCount
  };

  return (
    <CitasClient 
      appointments={filteredAppointments} 
      initialView={view} 
      initialSearch={searchTerm}
      initialMonth={currentDate.toISOString()}
      kpis={kpis}
      page={page}
    />
  );
}
