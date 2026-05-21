'use server';

import { createClient } from '@/lib/utils/supabase/server';
import { createAdminClient } from '@/lib/utils/supabase/admin';
import { normalizeRole } from '@/lib/roles';
import { logSecurityEvent } from '@/lib/utils/auditLogger';

export type ScheduleSlot = {
  start_time: string;       // "HH:MM"
  end_time: string;         // "HH:MM"
  age_min_months: number | null;  // NULL = sin límite inferior
  age_max_months: number | null;  // NULL = sin límite superior
  age_group_label: string;        // Etiqueta legible, ej: "0 – 24 meses"
};

export type DaySchedule = {
  day_of_week: number; // 0=Dom … 6=Sab
  slots: ScheduleSlot[];
};

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// ─────────────────────────────────────────────────────────────
// Fetch the current schedule for an institution
// ─────────────────────────────────────────────────────────────
export async function fetchInstitutionSchedule(
  institucionId: string
): Promise<{ data: DaySchedule[] | null; error: string | null }> {
  const supabase = await createClient();

  const { data: schedules, error: schedErr } = await supabase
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
    .order('day_of_week');

  if (schedErr) {
    console.error('[fetchInstitutionSchedule] error:', schedErr);
    return { data: null, error: schedErr.message };
  }

  const result: DaySchedule[] = (schedules || []).map((s: any) => ({
    day_of_week: s.day_of_week,
    slots: (s.institution_schedule_slots || []).map((sl: any) => ({
      start_time: sl.start_time?.slice(0, 5) ?? '',
      end_time: sl.end_time?.slice(0, 5) ?? '',
      age_min_months: sl.age_min_months ?? null,
      age_max_months: sl.age_max_months ?? null,
      age_group_label: sl.age_group_label ?? 'Todas las edades',
    })),
  }));

  return { data: result, error: null };
}

// ─────────────────────────────────────────────────────────────
// Save (replace) the full schedule for an institution.
// Each day in daySchedules has its OWN independent set of slots.
// Each slot can be conditioned to a specific age range (in months).
// ─────────────────────────────────────────────────────────────
export async function saveInstitutionSchedule(
  institucionId: string,
  daySchedules: DaySchedule[]
): Promise<{ success: boolean; error: string | null }> {
  const supabase = await createClient();
  const adminSupabase = createAdminClient();

  // ── 1. Auth & RBAC ────────────────────────────────────────
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'No autenticado.' };

  const userRole = normalizeRole(user.user_metadata?.role);
  const userSede = user.user_metadata?.sede || '';

  if (userRole !== 'superadmin' && userRole !== 'coordinador') {
    return { success: false, error: 'Sin permisos para configurar horarios.' };
  }

  // Coordinador can only update their own sede
  if (userRole === 'coordinador') {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userSede);
    let instQuery = adminSupabase.from('instituciones').select('id').eq('activa', true);
    instQuery = isUUID ? instQuery.eq('id', userSede) : instQuery.eq('nombre', userSede);
    const { data: inst } = await instQuery.maybeSingle();

    if (!inst || inst.id !== institucionId) {
      await logSecurityEvent({
        userName: user.user_metadata?.full_name || user.email || 'Desconocido',
        userRole,
        action: 'Acceso No Autorizado',
        module: 'Horarios',
        details: `Intento de modificar horario de institución ajena (${institucionId})`,
        status: 'Fallido',
      });
      return { success: false, error: 'No tienes permiso para modificar esta institución.' };
    }
  }

  // ── 2. Validate each day's slots ─────────────────────────
  for (const day of daySchedules) {
    const dayName = DAY_NAMES[day.day_of_week] ?? `Día ${day.day_of_week}`;
    for (const slot of day.slots) {
      if (!slot.start_time || !slot.end_time) {
        return { success: false, error: `${dayName}: todos los bloques deben tener hora de inicio y fin.` };
      }
      if (slot.start_time >= slot.end_time) {
        return {
          success: false,
          error: `${dayName}: bloque "${slot.start_time}-${slot.end_time}" inválido — la hora de inicio debe ser anterior a la de fin.`,
        };
      }
      if (
        slot.age_min_months !== null &&
        slot.age_max_months !== null &&
        slot.age_min_months >= slot.age_max_months
      ) {
        return {
          success: false,
          error: `${dayName}: la edad mínima debe ser menor que la edad máxima en el bloque "${slot.age_group_label}".`,
        };
      }
    }
  }

  // ── 3. Only persist days with at least one slot ──────────
  const activeDaySchedules = daySchedules.filter(d => d.slots.length > 0);

  // ── 4. Atomic replace ────────────────────────────────────
  const { error: delErr } = await adminSupabase
    .from('institution_schedules')
    .delete()
    .eq('institucion_id', institucionId);

  if (delErr) {
    console.error('[saveInstitutionSchedule] delete error:', delErr);
    return { success: false, error: 'Error al limpiar los horarios anteriores.' };
  }

  if (activeDaySchedules.length === 0) {
    await logSecurityEvent({
      userName: user.user_metadata?.full_name || user.email || 'Desconocido',
      userRole,
      action: 'Modificación de Horario',
      module: 'Horarios',
      details: `Horario de institución ${institucionId} vaciado.`,
      status: 'Éxito',
    });
    return { success: true, error: null };
  }

  // Insert one row per active day
  const scheduleRows = activeDaySchedules.map(d => ({
    institucion_id: institucionId,
    day_of_week: d.day_of_week,
  }));

  const { data: insertedSchedules, error: insSchErr } = await adminSupabase
    .from('institution_schedules')
    .insert(scheduleRows)
    .select('id, day_of_week');

  if (insSchErr || !insertedSchedules) {
    console.error('[saveInstitutionSchedule] insert schedules error:', insSchErr);
    return { success: false, error: `Error al guardar los días: ${insSchErr?.message ?? 'desconocido'}` };
  }

  const scheduleMap = new Map<number, string>(
    insertedSchedules.map(s => [s.day_of_week as number, s.id as string])
  );

  // Build slot rows — each slot carries its own age range
  const slotRows = activeDaySchedules.flatMap(d =>
    d.slots.map(slot => ({
      schedule_id: scheduleMap.get(d.day_of_week)!,
      start_time: slot.start_time,
      end_time: slot.end_time,
      age_min_months: slot.age_min_months ?? null,
      age_max_months: slot.age_max_months ?? null,
      age_group_label: slot.age_group_label || 'Todas las edades',
    }))
  );

  if (slotRows.length > 0) {
    const { error: insSlotErr } = await adminSupabase
      .from('institution_schedule_slots')
      .insert(slotRows);

    if (insSlotErr) {
      console.error('[saveInstitutionSchedule] insert slots error:', insSlotErr);
      return { success: false, error: `Error al guardar los bloques: ${insSlotErr.message}` };
    }
  }

  // ── 5. Audit log ─────────────────────────────────────────
  const totalSlots = activeDaySchedules.reduce((s, d) => s + d.slots.length, 0);
  await logSecurityEvent({
    userName: user.user_metadata?.full_name || user.email || 'Desconocido',
    userRole,
    action: 'Modificación de Horario',
    module: 'Horarios',
    details: `Horario actualizado para institución ${institucionId}. Días: ${activeDaySchedules.length}. Bloques totales: ${totalSlots}.`,
    status: 'Éxito',
  });

  return { success: true, error: null };
}
