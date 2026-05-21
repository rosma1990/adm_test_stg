'use server';

import { createClient } from '@/lib/utils/supabase/server';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { normalizeRole } from '@/lib/roles';
import { logSecurityEvent } from '@/lib/utils/auditLogger';
import { revalidatePath } from 'next/cache';
import { resolveInstitution } from '@/lib/institutions';

const VALID_STATUSES = ['pending', 'confirmed', 'cancelled', 'assigned', 'completed'] as const;
type AppointmentStatus = typeof VALID_STATUSES[number];

export async function updateAppointment(
  appointmentId: string,
  data: {
    status?: string;
    notes?: string;
    specialist_id?: string | null;
  }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('No autorizado');
  }

  // 1. Get current appointment
  const { data: appointment, error: fetchErr } = await supabase
    .from('appointments')
    .select('*, assessments(*, children(*))')
    .eq('id', appointmentId)
    .single();

  if (fetchErr || !appointment) {
    throw new Error('Cita no encontrada');
  }

  // 2. Multi-tenancy authorization check
  const userMetadata = user.user_metadata || {};
  const userRole = normalizeRole(userMetadata.role);

  if (userRole !== 'superadmin' && userMetadata.sede) {
    const inst = await resolveInstitution(userMetadata.sede);
    if (inst && appointment.institucion_id !== inst.id) {
      await logSecurityEvent({
        userName: user.user_metadata?.full_name || user.email || 'Desconocido',
        userRole: user.user_metadata?.role || 'Admin',
        action: 'Modificación de Cita No Autorizada',
        module: 'Citas',
        details: `Intento no autorizado de modificar la cita ${appointmentId}`,
        status: 'Fallido'
      });
      throw new Error('No autorizado');
    }
  }

  // 3. Perform update using admin client to bypass RLS (since we already authorized)
  const adminSupabase = createAdminClient();
  const updatePayload: {
    status?: string;
    notes?: string;
    specialist_id?: string | null;
  } = {};
  if (data.status) {
    if (!VALID_STATUSES.includes(data.status as AppointmentStatus)) {
      throw new Error(`Estado inválido: ${data.status}. Los estados permitidos son: ${VALID_STATUSES.join(', ')}`);
    }
    updatePayload.status = data.status;
  }
  if (data.notes !== undefined) updatePayload.notes = data.notes;
  if (data.specialist_id !== undefined) updatePayload.specialist_id = data.specialist_id;

  const { data: updatedData, error: updateErr } = await adminSupabase
    .from('appointments')
    .update(updatePayload)
    .eq('id', appointmentId)
    .select();

  if (updateErr || !updatedData || updatedData.length === 0) {
    console.error('Error updating appointment:', updateErr || 'No rows updated');
    throw new Error('Error al actualizar la cita en la base de datos');
  }

  // 4. Log audit event
  const assessment = Array.isArray(appointment.assessments) ? appointment.assessments[0] : appointment.assessments;
  const child = Array.isArray(assessment?.children) ? assessment?.children[0] : assessment?.children;
  const childName = child?.nombre || 'Desconocido';

  await logSecurityEvent({
    userName: user.user_metadata?.full_name || user.email || 'Desconocido',
    userRole: user.user_metadata?.role || 'Admin',
    action: 'Modificación de Cita',
    module: 'Citas',
    details: `Actualizó cita para paciente ${childName} (Estado: ${data.status || appointment.status})`,
    status: 'Éxito'
  });

  revalidatePath(`/admin_dashboard/citas/${appointmentId}`);
  revalidatePath('/admin_dashboard/citas');
  
  return { success: true };
}

// Helper to convert UTC timestamp to America/Guatemala timezone parts
function getGTDateTimeParts(dateString: string) {
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Guatemala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  
  const parts = formatter.formatToParts(date);
  const year = parts.find(p => p.type === 'year')?.value || '1970';
  const month = parts.find(p => p.type === 'month')?.value || '01';
  const day = parts.find(p => p.type === 'day')?.value || '01';
  const hour = parts.find(p => p.type === 'hour')?.value || '00';
  const minute = parts.find(p => p.type === 'minute')?.value || '00';
  
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}`
  };
}

interface DBInstitutionScheduleSlot {
  id: string;
  start_time: string;
  end_time: string;
  age_min_months: number | null;
  age_max_months: number | null;
  age_group_label: string | null;
}

interface BookedAppointment {
  appointment_datetime: string;
}

interface FormattedSlot {
  id: string;
  start_time: string;
  end_time: string;
  age_group_label: string;
  isAvailable: boolean;
}

// Fetch available slots for an institution on a specific date, validating child age and existing bookings
export async function getAvailableSlotsForDate(
  institucionId: string,
  dateStr: string, // YYYY-MM-DD
  childAgeInMonths: number | null,
  excludeAppointmentId?: string
) {
  const supabase = await createClient();

  // 1. Get day of week for the date string in America/Guatemala timezone (-06:00 offset)
  const date = new Date(`${dateStr}T00:00:00-06:00`);
  const dayOfWeek = date.getDay(); // 0=Sunday ... 6=Saturday

  // 2. Fetch the institution's schedule slots for this day of week
  const { data: schedule, error: schedErr } = await supabase
    .from('institution_schedules')
    .select(`
      id,
      day_of_week,
      institution_schedule_slots (
        id,
        start_time,
        end_time,
        age_min_months,
        age_max_months,
        age_group_label
      )
    `)
    .eq('institucion_id', institucionId)
    .eq('day_of_week', dayOfWeek)
    .maybeSingle();

  if (schedErr) {
    console.error('Error fetching schedules:', schedErr);
    return { slots: [] };
  }

  let slots: DBInstitutionScheduleSlot[] = (schedule?.institution_schedule_slots || []) as unknown as DBInstitutionScheduleSlot[];
  
  // Filter slots by child age in months if provided
  if (childAgeInMonths !== null && childAgeInMonths !== undefined) {
    slots = slots.filter((sl: DBInstitutionScheduleSlot) => {
      const minOk = sl.age_min_months === null || sl.age_min_months <= childAgeInMonths;
      const maxOk = sl.age_max_months === null || sl.age_max_months > childAgeInMonths;
      return minOk && maxOk;
    });
  }

  // 3. Fetch booked appointments for that institution on that date (excluding cancelled ones)
  const startDay = `${dateStr}T00:00:00-06:00`;
  const endDay = `${dateStr}T23:59:59-06:00`;

  let q = supabase
    .from('appointments')
    .select('appointment_datetime')
    .eq('institucion_id', institucionId)
    .neq('status', 'cancelled')
    .gte('appointment_datetime', startDay)
    .lte('appointment_datetime', endDay);

  if (excludeAppointmentId) {
    q = q.neq('id', excludeAppointmentId);
  }

  const { data: booked, error: bookErr } = await q;

  if (bookErr) {
    console.error('Error fetching booked appointments:', bookErr);
  }

  // Extract HH:MM in GT timezone for already booked appointments
  const bookedTimes: string[] = [];
  if (booked) {
    (booked as unknown as BookedAppointment[]).forEach((app) => {
      if (app.appointment_datetime) {
        const parts = getGTDateTimeParts(app.appointment_datetime);
        bookedTimes.push(parts.timeStr);
      }
    });
  }

  // Map slots to a clean structure
  const formattedSlots = slots.map((sl: DBInstitutionScheduleSlot): FormattedSlot => {
    const startStr = (sl.start_time || '').slice(0, 5); // "HH:MM"
    const endStr = (sl.end_time || '').slice(0, 5); // "HH:MM"
    return {
      id: sl.id,
      start_time: startStr,
      end_time: endStr,
      age_group_label: sl.age_group_label || 'Todas las edades',
      isAvailable: !bookedTimes.includes(startStr)
    };
  });

  // Sort slots by start_time ascending
  formattedSlots.sort((a: FormattedSlot, b: FormattedSlot) => a.start_time.localeCompare(b.start_time));

  return { slots: formattedSlots };
}

// Reschedule an appointment to a new date and time
export async function rescheduleAppointment(
  appointmentId: string,
  newDateTimeStr: string // YYYY-MM-DDTHH:MM:SS-06:00
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('No autorizado');
  }

  // 1. Get current appointment
  const { data: appointment, error: fetchErr } = await supabase
    .from('appointments')
    .select('*, assessments(*, children(*))')
    .eq('id', appointmentId)
    .single();

  if (fetchErr || !appointment) {
    throw new Error('Cita no encontrada');
  }

  // 2. Perform RBAC validation
  const userMetadata = user.user_metadata || {};
  const userRole = normalizeRole(userMetadata.role);

  if (userRole !== 'superadmin' && userMetadata.sede) {
    const inst = await resolveInstitution(userMetadata.sede);
    if (inst && appointment.institucion_id !== inst.id) {
      await logSecurityEvent({
        userName: user.user_metadata?.full_name || user.email || 'Desconocido',
        userRole: user.user_metadata?.role || 'Admin',
        action: 'Reagendamiento No Autorizado',
        module: 'Citas',
        details: `Intento no autorizado de reagendar la cita ${appointmentId}`,
        status: 'Fallido'
      });
      throw new Error('No autorizado');
    }
  }

  // 3. Update appointment datetime in Supabase using admin client
  const adminSupabase = createAdminClient();
  const { data: updatedData, error: updateErr } = await adminSupabase
    .from('appointments')
    .update({ appointment_datetime: newDateTimeStr })
    .eq('id', appointmentId)
    .select();

  if (updateErr || !updatedData || updatedData.length === 0) {
    console.error('Error rescheduling appointment:', updateErr);
    throw new Error('Error al reagendar la cita en la base de datos');
  }

  // 4. Log audit event
  const assessment = Array.isArray(appointment.assessments) ? appointment.assessments[0] : appointment.assessments;
  const child = Array.isArray(assessment?.children) ? assessment?.children[0] : assessment?.children;
  const childName = child?.nombre || 'Desconocido';

  await logSecurityEvent({
    userName: user.user_metadata?.full_name || user.email || 'Desconocido',
    userRole: user.user_metadata?.role || 'Admin',
    action: 'Reagendamiento de Cita',
    module: 'Citas',
    details: `Reagendó cita para paciente ${childName} a la fecha y hora: ${newDateTimeStr}`,
    status: 'Éxito'
  });

  revalidatePath(`/admin_dashboard/citas/${appointmentId}`);
  revalidatePath('/admin_dashboard/citas');
  
  return { success: true };
}
