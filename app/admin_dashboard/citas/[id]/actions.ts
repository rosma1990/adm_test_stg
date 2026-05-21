'use server';

import { createClient } from '@/lib/utils/supabase/server';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { normalizeRole } from '@/lib/roles';
import { logSecurityEvent } from '@/lib/utils/auditLogger';
import { revalidatePath } from 'next/cache';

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
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userMetadata.sede);
    let instQuery = supabase.from('instituciones').select('id').eq('activa', true);
    if (isUUID) {
      instQuery = instQuery.eq('id', userMetadata.sede);
    } else {
      instQuery = instQuery.eq('nombre', userMetadata.sede);
    }
    const { data: inst } = await instQuery.maybeSingle();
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
  const updatePayload: any = {};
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
