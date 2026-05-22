'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateAppointment, getAvailableSlotsForDate, rescheduleAppointment } from './actions';
import { UserRole } from '@/lib/roles';

function getRiskLabel(risk: string | null) {
  switch (risk?.toLowerCase()) {
    case 'high':
      return {
        label: 'RIESGO ALTO',
        classes: 'bg-error-container text-on-error-container border-error/20',
        interpretation: 'El puntaje actual indica una alta probabilidad de espectro autista. Se requiere evaluación clínica inmediata por especialista.'
      };
    case 'medium':
      return {
        label: 'RIESGO MEDIO',
        classes: 'bg-amber-100 text-amber-800 border-amber-200',
        interpretation: 'El puntaje actual indica un riesgo moderado de espectro autista. Se sugiere seguimiento.'
      };
    case 'low':
      return {
        label: 'RIESGO BAJO',
        classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        interpretation: 'El puntaje actual indica un riesgo bajo de espectro autista.'
      };
    default:
      return {
        label: 'NO DEFINIDO',
        classes: 'bg-slate-100 text-slate-800 border-slate-200',
        interpretation: 'Aún no se ha calculado el nivel de riesgo para este paciente.'
      };
  }
}

function formatDate(dateString: string | null | undefined) {
  if (!dateString) return 'Sin fecha';
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('es-GT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  return formatter.format(date).replace(/^\w/, c => c.toUpperCase());
}



function formatTime(dateString: string | null | undefined) {
  if (!dateString) return 'Sin hora';
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('es-GT', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  return formatter.format(date);
}

function getStatusLabel(status: string | null) {
  switch (status?.toLowerCase()) {
    case 'confirmed': return 'CONFIRMADA';
    case 'pending': return 'PENDIENTE';
    case 'cancelled': return 'CANCELADA';
    case 'assigned': return 'ASIGNADA';
    default: return 'DESCONOCIDO';
  }
}

export interface Specialist {
  id: string;
  name: string;
  email: string;
}

export interface Child {
  id?: string;
  nombre?: string;
  meses_edad?: number;
  sexo?: string;
  fecha_nacimiento?: string;
  parents?: {
    id?: string;
    nombre?: string;
    telefono?: string;
    email?: string;
  } | {
    id?: string;
    nombre?: string;
    telefono?: string;
    email?: string;
  }[];
}

export interface Assessment {
  id?: string;
  folio_number?: string;
  conducted_at?: string;
  risk_level?: string;
  total_score?: number;
  notes?: string;
  children?: Child | Child[];
}

export interface Appointment {
  id: string;
  appointment_datetime: string;
  status: string;
  notes?: string;
  institucion_id: string;
  created_at: string;
  assessments?: Assessment | Assessment[];
}

export interface Slot {
  id: string;
  start_time: string;
  end_time: string;
  age_group_label: string;
  isAvailable: boolean;
}

export default function CitaDetailClient({
  appointment,
  specialists = [],
  initialSpecialist = null,
  userRole,
  institutionSchedules = [],
}: {
  appointment: Appointment;
  specialists?: Specialist[];
  initialSpecialist?: Specialist | null;
  userRole: UserRole;
  institutionSchedules?: { day_of_week: number; before_days: number | null }[];
}) {
  console.log('CitaDetailClient received specialists:', specialists?.length);
  const router = useRouter();

  const assessment = Array.isArray(appointment.assessments)
    ? appointment.assessments[0]
    : appointment.assessments;

  const child = assessment && (
    Array.isArray(assessment.children)
      ? assessment.children[0]
      : assessment.children
  );

  const parent = child && (
    Array.isArray(child.parents)
      ? child.parents[0]
      : child.parents
  );

  const riskInfo = getRiskLabel(assessment?.risk_level || null);

  // States
  const [internalNotes, setInternalNotes] = useState(appointment.notes || '');
  const [selectedSpecialist, setSelectedSpecialist] = useState<Specialist | null>(initialSpecialist);
  const [appointmentStatus, setAppointmentStatus] = useState<string>(appointment.status || 'pending');
  const [appointmentDateTime, setAppointmentDateTime] = useState<string>(appointment.appointment_datetime || '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchSpecialist, setSearchSpecialist] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  // States for rescheduling
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [selectedRescheduleDate, setSelectedRescheduleDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Custom Interactive Calendar States
  const [isCalendarDropdownOpen, setIsCalendarDropdownOpen] = useState(false);
  const [currentCalDate, setCurrentCalDate] = useState<Date>(() => {
    if (appointment.appointment_datetime) {
      return new Date(appointment.appointment_datetime);
    }
    return new Date();
  });

  // Timezone-safe format helper for rescheduling dates
  const formatRescheduleDateStr = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-').map(Number);
    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${day} de ${months[month - 1]} de ${year}`;
  };

  // Calendar logic helpers
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => {
    const day = new Date(y, m, 1).getDay();
    return day === 0 ? 6 : day - 1; // Monday = 0, Sunday = 6
  };

  // Check if calendar date is allowed by institution configuration and before_days lead time
  const isDateEnabled = (cellDate: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkDate = new Date(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
    
    const diffTime = checkDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    const weekday = checkDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const schedule = institutionSchedules.find(s => s.day_of_week === weekday);
    if (!schedule) {
      return false; // Not a configured weekday for appointments
    }

    const beforeDaysLimit = (schedule.before_days !== null && schedule.before_days !== undefined)
      ? schedule.before_days
      : 3;

    return diffDays >= beforeDaysLimit;
  };

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed': return 'bg-emerald-100 text-emerald-850 border-emerald-200';
      case 'pending': return 'bg-amber-100 text-amber-850 border-amber-200';
      case 'cancelled': return 'bg-red-100 text-red-850 border-red-200';
      case 'assigned': return 'bg-blue-100 text-blue-850 border-blue-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const handleSelectSpecialist = (s: Specialist) => {
    setSelectedSpecialist(s);
    if (appointmentStatus === 'pending') {
      setAppointmentStatus('assigned');
    }
  };

  const handleRemoveSpecialist = () => {
    setSelectedSpecialist(null);
    if (appointmentStatus === 'assigned') {
      setAppointmentStatus('pending');
    }
    setIsModalOpen(false);
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      await updateAppointment(appointment.id, {
        status: appointmentStatus,
        notes: internalNotes,
        specialist_id: selectedSpecialist ? selectedSpecialist.id : null
      });
      showToast('Cambios guardados con éxito', 'success');
    } catch (e) {
      const err = e as Error;
      showToast(err.message || 'Error al guardar los cambios', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelAppointment = async () => {
    setIsSaving(true);
    try {
      await updateAppointment(appointment.id, {
        status: 'cancelled'
      });
      setAppointmentStatus('cancelled');
      setIsCancelModalOpen(false);
      showToast('Cita cancelada con éxito', 'success');
      if (userRole !== 'superadmin') {
        setTimeout(() => {
          router.push('/admin_dashboard/citas');
        }, 1500);
      }
    } catch (e) {
      const err = e as Error;
      showToast(err.message || 'Error al cancelar la cita', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReactivateAppointment = async () => {
    if (!confirm('¿Estás seguro de que deseas habilitar de nuevo esta cita?')) return;
    setIsSaving(true);
    try {
      const nextStatus = selectedSpecialist ? 'assigned' : 'pending';
      await updateAppointment(appointment.id, {
        status: nextStatus
      });
      setAppointmentStatus(nextStatus);
      showToast('Cita habilitada con éxito', 'success');
    } catch (e) {
      const err = e as Error;
      showToast(err.message || 'Error al habilitar la cita', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDateChange = async (dateVal: string) => {
    setSelectedRescheduleDate(dateVal);
    setSelectedSlotId('');
    if (!dateVal) {
      setAvailableSlots([]);
      return;
    }
    setIsLoadingSlots(true);
    try {
      const res = await getAvailableSlotsForDate(
        appointment.institucion_id,
        dateVal,
        child?.meses_edad || null,
        appointment.id
      );
      setAvailableSlots(res.slots || []);
    } catch (err) {
      console.error('Error fetching available slots:', err);
      showToast('Error al obtener horarios disponibles', 'error');
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!selectedRescheduleDate || !selectedSlotId) {
      showToast('Por favor selecciona una fecha y un horario.', 'error');
      return;
    }
    const selectedSlot = availableSlots.find(s => s.id === selectedSlotId);
    if (!selectedSlot) return;
    
    setIsSaving(true);
    try {
      const newDateTimeStr = `${selectedRescheduleDate}T${selectedSlot.start_time}:00-06:00`;
      await rescheduleAppointment(appointment.id, newDateTimeStr);
      setAppointmentDateTime(newDateTimeStr);
      showToast('Cita reagendada con éxito', 'success');
      setIsRescheduleModalOpen(false);
    } catch (e) {
      const err = e as Error;
      showToast(err.message || 'Error al reagendar la cita', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredSpecialists = (specialists || []).filter(s =>
    (s.name ?? '').toLowerCase().includes(searchSpecialist.toLowerCase()) ||
    (s.email ?? '').toLowerCase().includes(searchSpecialist.toLowerCase())
  );

  // Calculate days for the custom calendar grid
  const calYear = currentCalDate.getFullYear();
  const calMonth = currentCalDate.getMonth();
  const calDaysInMonth = getDaysInMonth(calYear, calMonth);
  const calFirstDay = getFirstDayOfMonth(calYear, calMonth);
  const calDaysInPrevMonth = getDaysInMonth(calYear, calMonth - 1);
  const calDays: { day: number; isCurrentMonth: boolean; date: Date }[] = [];

  // Previous month filler
  for (let i = 0; i < calFirstDay; i++) {
    const d = calDaysInPrevMonth - calFirstDay + i + 1;
    calDays.push({
      day: d,
      isCurrentMonth: false,
      date: new Date(calYear, calMonth - 1, d)
    });
  }

  // Current month
  for (let i = 1; i <= calDaysInMonth; i++) {
    calDays.push({
      day: i,
      isCurrentMonth: true,
      date: new Date(calYear, calMonth, i)
    });
  }

  // Next month filler
  const calRemainingDays = 42 - calDays.length; // 6 rows * 7 days
  for (let i = 1; i <= calRemainingDays; i++) {
    calDays.push({
      day: i,
      isCurrentMonth: false,
      date: new Date(calYear, calMonth + 1, i)
    });
  }

  console.log('CitaDetailClient Render - specialists prop count:', specialists?.length);
  console.log('CitaDetailClient Render - filtered count:', filteredSpecialists.length);

  return (
    <div className="max-w-[1440px] mx-auto w-full">
      {/* Breadcrumbs & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <nav className="flex items-center gap-2 text-slate-500 mb-2">
            <span className="text-xs font-semibold">Citas</span>
            <span className="material-symbols-outlined text-sm">chevron_right</span>
            <span className="text-xs font-semibold text-primary">Detalle de Cita #{assessment?.folio_number || 'N/A'}</span>
          </nav>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Detalle de Cita</h2>
        </div>
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 bg-white border border-slate-300 px-4 py-2 rounded-xl text-primary font-medium hover:bg-slate-50 transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined">arrow_back</span>
          Volver
        </button>
      </div>

      {/* Bento Grid Layout for Details */}
      <div className="grid grid-cols-12 gap-6">

        {/* Left Column: Patient and Caregiver */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Child Info Section */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>child_care</span>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold text-slate-900">{child?.nombre || 'Desconocido'}</h3>
                  <p className="text-slate-500 text-sm">
                    Expediente: {`#NTEST-${assessment?.conducted_at ? new Date(assessment.conducted_at).getFullYear() : new Date().getFullYear()}-${assessment?.folio_number || 'N/A'}`}
                  </p>
                </div>
              </div>
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold border uppercase tracking-wider ${riskInfo.classes}`}>
                {riskInfo.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-100">
              <div className="space-y-1">
                <p className="text-xs text-slate-400 uppercase tracking-tight font-semibold">Edad</p>
                <p className="text-sm font-medium text-slate-700">{child?.meses_edad ? `${child.meses_edad} meses` : 'No especificada'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-slate-400 uppercase tracking-tight font-semibold">Sexo</p>
                <p className="text-sm font-medium text-slate-700 capitalize">{child?.sexo || 'No especificado'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-slate-400 uppercase tracking-tight font-semibold">Fecha de Nacimiento</p>
                <p className="text-sm font-medium text-slate-700">{formatDate(child?.fecha_nacimiento)}</p>
              </div>
            </div>
          </section>

          {/* Caregiver and Specialist Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Caregiver Info */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">family_history</span>
                <h4 className="text-lg font-semibold text-slate-800">Datos del Cuidador</h4>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-500 text-sm">person</span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Nombre</p>
                    <p className="text-sm font-medium text-slate-800">{parent?.nombre || 'Desconocido'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-500 text-sm">phone</span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Teléfono</p>
                    <p className="text-sm font-medium text-slate-800">{parent?.telefono || 'No especificado'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-500 text-sm">mail</span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Email</p>
                    <p className="text-sm font-medium text-slate-800 break-all">{parent?.email || 'No especificado'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Appointment Status */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">calendar_month</span>
                <h4 className="text-lg font-semibold text-slate-800">Asignación</h4>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-xs text-slate-500">Estado</span>
                  <span className={`px-3 py-1 border text-xs rounded-full font-bold ${getStatusBadgeClass(appointmentStatus)}`}>
                    {getStatusLabel(appointmentStatus)}
                  </span>
                </div>
                <div className="space-y-3 pt-2">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-slate-400 text-[20px]">calendar_today</span>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Fecha de la Cita</p>
                        <p className="text-sm font-semibold text-slate-800">{formatDate(appointmentDateTime)}</p>
                      </div>
                    </div>
                    <div className="h-px bg-slate-100/70"></div>
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-slate-400 text-[20px]">schedule</span>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Hora de la Cita</p>
                        <p className="text-sm font-semibold text-slate-800">{formatTime(appointmentDateTime)}</p>
                      </div>
                    </div>
                  </div>
                  <div className="h-px bg-slate-100 my-1"></div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-slate-400">medical_services</span>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Especialista Asignado</p>
                        <p className="text-sm font-semibold text-slate-800">
                          {selectedSpecialist ? selectedSpecialist.name : 'Sin asignar'}
                        </p>
                        {selectedSpecialist && (
                          <p className="text-xs text-slate-500">{selectedSpecialist.email}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => { setSearchSpecialist(''); setIsModalOpen(true); }}
                      className="p-2 hover:bg-slate-100 rounded-lg text-primary transition-colors flex items-center justify-center border border-slate-200 shadow-sm"
                      title="Asignar especialista"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Internal Notes */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">notes</span>
                <h4 className="text-lg font-semibold text-slate-800">Notas Internas</h4>
              </div>
              <button
                onClick={() => document.getElementById('internal-notes-textarea')?.focus()}
                className="text-primary text-xs font-bold hover:underline"
              >
                Editar nota
              </button>
            </div>
            <textarea
              id="internal-notes-textarea"
              className="w-full h-32 p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-sm focus:ring-1 focus:ring-primary focus:border-primary resize-none outline-none focus:bg-white transition-colors"
              placeholder="Agregar observaciones..."
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
            />
          </section>

        </div>

        {/* Right Column: Results and Actions */}
        <div className="col-span-12 lg:col-span-4 space-y-6">

          {/* Test Results Glassmorphism/Detailed Card */}
          <section className="bg-primary text-white p-6 rounded-xl shadow-xl relative overflow-hidden">
            {/* Decorative Circle */}
            <div className="absolute -right-12 -top-12 w-32 h-32 bg-white/10 rounded-full"></div>

            <h4 className="text-lg font-semibold mb-6 flex items-center gap-2 relative z-10">
              <span className="material-symbols-outlined">analytics</span>
              Resultados del Test
            </h4>

            <div className="flex flex-col items-center mb-8 relative z-10">
              <div className="relative w-32 h-32 flex items-center justify-center mb-4">
                <svg className="w-full h-full transform -rotate-90">
                  <circle className="text-white/20" cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" strokeWidth="8"></circle>
                  <circle
                    className="text-white"
                    cx="64" cy="64" fill="transparent" r="58"
                    stroke="currentColor"
                    strokeDasharray="364.4"
                    strokeDashoffset={364.4 - (364.4 * (assessment?.total_score || 0) / 20)}
                    strokeWidth="8"
                  ></circle>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold">{assessment?.total_score !== undefined ? assessment.total_score : '--'}/20</span>
                  <span className="text-[10px] uppercase opacity-80 mt-1">Puntaje Total</span>
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg border border-white/20 relative z-10">
              <p className="text-xs font-semibold uppercase opacity-80 mb-1">Interpretación de Riesgo</p>
              <p className="text-sm font-medium">{riskInfo.interpretation}</p>
            </div>

            <div className="mt-6 flex justify-between items-center text-xs opacity-80 relative z-10">
              <span>Última Actualización</span>
              <span>{formatDate(appointment.created_at)}</span>
            </div>
          </section>

          {/* Quick Actions Card */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h4 className="text-lg font-semibold text-slate-800 mb-6">Acciones</h4>
            <div className="flex flex-col gap-3">
              {appointmentStatus === 'cancelled' ? (
                userRole === 'superadmin' && (
                  <button
                    onClick={handleReactivateAppointment}
                    disabled={isSaving}
                    className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-lg">check_circle</span>
                    Habilitar cita
                  </button>
                )
              ) : (
                <>
                  <button
                    onClick={handleSaveChanges}
                    disabled={isSaving}
                    className="w-full py-3 bg-primary text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-lg">
                      {isSaving ? 'sync' : 'save'}
                    </span>
                    {isSaving ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedRescheduleDate('');
                      setAvailableSlots([]);
                      setSelectedSlotId('');
                      setIsRescheduleModalOpen(true);
                    }}
                    disabled={isSaving}
                    className="w-full py-3 bg-white border-2 border-primary text-primary rounded-xl font-bold text-sm hover:bg-blue-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-lg">event_repeat</span>
                    Reagendar
                  </button>
                  <div className="h-px bg-slate-100 my-2"></div>
                  <button
                    onClick={() => setIsCancelModalOpen(true)}
                    disabled={isSaving}
                    className="w-full py-3 bg-transparent text-red-650 font-bold text-sm hover:bg-red-50 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-lg">cancel</span>
                    Cancelar cita
                  </button>
                </>
              )}
            </div>
          </section>

        </div>

      </div>

      {/* Specialist Assignment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300">
          <div 
            style={{ width: '450px', minWidth: '320px', maxWidth: '100vw' }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-950">Asignar Especialista</h3>
                <p className="text-xs text-slate-500 mt-1">Selecciona un especialista para atender esta cita</p>
              </div>
              <button
                onClick={() => { setSearchSpecialist(''); setIsModalOpen(false); }}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-50 rounded-lg"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-400 text-sm">search</span>
              <input
                type="text"
                placeholder="Buscar por nombre o correo..."
                value={searchSpecialist}
                onChange={(e) => setSearchSpecialist(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none border-none p-0 focus:ring-0"
              />
              {searchSpecialist && (
                <button
                  onClick={() => setSearchSpecialist('')}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-[400px] overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {filteredSpecialists.length > 0 ? (
                filteredSpecialists.map((s, idx) => {
                  const isSelected = selectedSpecialist?.id === s.id;
                  return (
                    <div
                      key={s.id || idx}
                      onClick={() => handleSelectSpecialist(s)}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer w-full text-left ${isSelected
                          ? 'border-primary bg-blue-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                    >
                      <div className="font-bold text-slate-900 text-base">
                        {s.name || 'Sin nombre'}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        {s.email || 'Sin correo'}
                      </div>
                      {isSelected && (
                        <div className="mt-2 text-xs font-bold text-primary flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">check_circle</span>
                          Especialista Seleccionado
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <span className="material-symbols-outlined text-slate-300 text-4xl">person_off</span>
                  <p className="text-sm text-slate-500 mt-2 font-medium">No se encontraron especialistas para esta institución</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <button
                onClick={handleRemoveSpecialist}
                className="px-4 py-2 text-xs font-semibold text-red-650 hover:bg-red-50 rounded-lg transition-colors"
              >
                Desasignar
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-primary text-white hover:bg-blue-700 rounded-lg text-xs font-semibold transition-colors shadow-sm"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {isRescheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300">
          <div 
            style={{ width: '480px', minWidth: '320px', maxWidth: '100vw' }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-fade-in"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-950">Reagendar Cita</h3>
                <p className="text-xs text-slate-500 mt-1">Selecciona una nueva fecha y hora para la cita</p>
              </div>
              <button
                onClick={() => setIsRescheduleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-50 rounded-lg"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[650px] md:max-h-[75vh] overflow-y-auto bg-slate-50/30">
              {/* Date Input */}
              <div className="space-y-2 relative">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Fecha de la Cita</label>
                
                {/* Custom Calendar Trigger */}
                <button
                  type="button"
                  onClick={() => setIsCalendarDropdownOpen(!isCalendarDropdownOpen)}
                  className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm hover:border-slate-300 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-left"
                >
                  <div className="flex items-center text-slate-800">
                    <span className="material-symbols-outlined text-slate-400 mr-3">calendar_today</span>
                    <span className="text-sm font-medium">
                      {selectedRescheduleDate 
                        ? formatRescheduleDateStr(selectedRescheduleDate)
                        : 'Selecciona una fecha...'}
                    </span>
                  </div>
                  <span 
                    className="material-symbols-outlined text-slate-400 text-[20px] transition-transform duration-200" 
                    style={{ transform: isCalendarDropdownOpen ? 'rotate(180deg)' : 'none' }}
                  >
                    expand_more
                  </span>
                </button>

                {/* Custom Interactive Calendar Popup */}
                {isCalendarDropdownOpen && (
                  <div className="w-full mt-2 bg-white border border-slate-150 rounded-2xl shadow-sm p-4 animate-fade-in flex flex-col relative">
                    {/* Month navigation */}
                    <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
                      <button
                        type="button"
                        onClick={() => setCurrentCalDate(new Date(calYear, calMonth - 1, 1))}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">chevron_left</span>
                      </button>
                      
                      <span className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                        {currentCalDate.toLocaleDateString('es-GT', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase())}
                      </span>
                      
                      <button
                        type="button"
                        onClick={() => setCurrentCalDate(new Date(calYear, calMonth + 1, 1))}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">chevron_right</span>
                      </button>
                    </div>

                    {/* Weekday headers */}
                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase mb-2">
                      <span>L</span>
                      <span>M</span>
                      <span>M</span>
                      <span>J</span>
                      <span>V</span>
                      <span>S</span>
                      <span>D</span>
                    </div>

                    {/* Days grid */}
                    <div className="grid grid-cols-7 gap-1.5 justify-items-center">
                      {calDays.map((calDay, idx) => {
                        const cellDateStr = `${calDay.date.getFullYear()}-${String(calDay.date.getMonth() + 1).padStart(2, '0')}-${String(calDay.date.getDate()).padStart(2, '0')}`;
                        const isSelected = selectedRescheduleDate === cellDateStr;
                        const enabled = isDateEnabled(calDay.date);
                        
                        const today = new Date();
                        const isTodayDate = calDay.date.getDate() === today.getDate() &&
                                           calDay.date.getMonth() === today.getMonth() &&
                                           calDay.date.getFullYear() === today.getFullYear();

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={!enabled}
                            onClick={() => {
                              handleDateChange(cellDateStr);
                              setIsCalendarDropdownOpen(false);
                            }}
                            className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all relative ${
                              !enabled
                                ? 'text-slate-300 bg-transparent cursor-not-allowed line-through'
                                : isSelected
                                ? 'bg-primary text-white shadow-md'
                                : calDay.isCurrentMonth
                                ? 'text-slate-800 hover:bg-slate-100 hover:text-primary cursor-pointer'
                                : 'text-slate-400 hover:bg-slate-100 hover:text-primary cursor-pointer'
                            }`}
                          >
                            {calDay.day}
                            {isTodayDate && !isSelected && (
                              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick actions footer */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          handleDateChange('');
                          setIsCalendarDropdownOpen(false);
                        }}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                      >
                        Borrar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const today = new Date();
                          setCurrentCalDate(today);
                        }}
                        className="text-primary hover:text-blue-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                      >
                        Hoy
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Time Slots */}
              {selectedRescheduleDate && (
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Horarios Disponibles</label>
                  
                  {isLoadingSlots ? (
                    <div className="flex flex-col items-center justify-center py-8 space-y-2">
                      <span className="material-symbols-outlined animate-spin text-primary text-3xl">sync</span>
                      <p className="text-xs text-slate-500 font-medium">Buscando horarios...</p>
                    </div>
                  ) : availableSlots.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {availableSlots.map((slot) => {
                        const isSelected = selectedSlotId === slot.id;
                        return (
                          <button
                            key={slot.id}
                            disabled={!slot.isAvailable}
                            onClick={() => setSelectedSlotId(slot.id)}
                            className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between h-20 ${
                              !slot.isAvailable
                                ? 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                                : isSelected
                                ? 'bg-blue-50 border-primary shadow-sm'
                                : 'bg-white border-slate-200 hover:border-slate-300 active:bg-slate-50'
                            }`}
                          >
                            <span className={`text-base font-bold flex items-center gap-1.5 ${
                              isSelected ? 'text-primary' : 'text-slate-800'
                            }`}>
                              <span className="material-symbols-outlined text-[16px]">schedule</span>
                              {slot.start_time} - {slot.end_time}
                            </span>
                            <span className="text-[10px] font-medium text-slate-450 uppercase tracking-tight">
                              {slot.isAvailable ? slot.age_group_label : 'Ocupado / No Disponible'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-white border border-slate-200 rounded-xl p-6">
                      <span className="material-symbols-outlined text-slate-300 text-4xl">event_busy</span>
                      <p className="text-sm text-slate-500 mt-2 font-medium">No hay horarios configurados para este día de la semana o el rango de edad del niño.</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsRescheduleModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                disabled={isSaving || !selectedRescheduleDate || !selectedSlotId}
                onClick={handleConfirmReschedule}
                className="px-4 py-2 bg-primary text-white hover:bg-blue-700 rounded-lg text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
              >
                {isSaving ? 'Reagendando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300">
          <div 
            style={{ width: '450px', minWidth: '320px', maxWidth: '100vw' }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-fade-in"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-650">
                  <span className="material-symbols-outlined text-2xl font-semibold">warning</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-950">Cancelar Cita</h3>
                  <p className="text-xs text-slate-500 mt-1">Confirmar cancelación</p>
                </div>
              </div>
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-50 rounded-lg"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-6 bg-slate-50/50 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                ¿Estás seguro de que deseas cancelar la cita para el paciente <strong className="text-slate-800 font-semibold">{child?.nombre || 'Desconocido'}</strong>?
              </p>
              
              <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex gap-3">
                <span className="material-symbols-outlined text-red-600 text-[20px] shrink-0">info</span>
                <div className="text-xs text-red-800 leading-relaxed">
                  Las citas canceladas se ocultarán de los calendarios activos. Solo los administradores podrán habilitarlas de nuevo si es necesario.
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Mantener cita
              </button>
              <button
                onClick={handleCancelAppointment}
                disabled={isSaving}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-semibold transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                {isSaving ? 'Cancelando...' : 'Sí, cancelar cita'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl shadow-2xl z-[100] flex items-center gap-3 transition-all duration-300 transform translate-y-0 opacity-100 ${
          toastMsg.type === 'success' 
            ? 'bg-emerald-50 border-2 border-emerald-200 text-emerald-800' 
            : 'bg-red-50 border-2 border-red-200 text-red-800'
        }`}>
          <span className="material-symbols-outlined text-[24px]">
            {toastMsg.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <p className="font-bold text-sm">{toastMsg.text}</p>
          <button onClick={() => setToastMsg(null)} className="ml-4 opacity-70 hover:opacity-100 transition-opacity">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
}
