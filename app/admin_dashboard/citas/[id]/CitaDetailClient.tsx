'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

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

function formatDateTime(dateString: string | null | undefined) {
  if (!dateString) return 'Sin fecha';
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('es-GT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return formatter.format(date);
}

function getStatusLabel(status: string | null) {
  switch (status?.toLowerCase()) {
    case 'confirmed': return 'CONFIRMADA';
    case 'pending': return 'PENDIENTE';
    case 'cancelled': return 'CANCELADA';
    default: return 'DESCONOCIDO';
  }
}

export default function CitaDetailClient({ appointment }: { appointment: any }) {
  const router = useRouter();
  
  const assessment = appointment.assessments;
  const child = assessment?.children;
  const parent = child?.parents;
  
  const riskInfo = getRiskLabel(assessment?.risk_level);
  
  const [internalNotes, setInternalNotes] = useState(appointment.notes || assessment?.notes || '');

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
                  <p className="text-slate-500 text-sm">Expediente: #AGA-2023-{assessment?.folio_number || 'N/A'}</p>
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
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <span className="text-xs text-slate-500">Estado</span>
                  <span className="px-3 py-1 bg-slate-200 text-slate-700 text-xs rounded-full font-bold">
                    {getStatusLabel(appointment.status)}
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400">schedule</span>
                    <p className="text-sm font-medium text-slate-800">{formatDateTime(appointment.appointment_datetime)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400">medical_services</span>
                    <p className="text-sm font-medium text-slate-800">Dra. C. Morales</p>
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
              <button className="text-primary text-xs font-bold hover:underline">Editar nota</button>
            </div>
            <textarea 
              className="w-full h-32 p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-sm focus:ring-1 focus:ring-primary focus:border-primary resize-none outline-none" 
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
              <button className="w-full py-3 bg-primary text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-md">
                <span className="material-symbols-outlined text-lg">save</span>
                Guardar cambios
              </button>
              <button className="w-full py-3 bg-white border-2 border-primary text-primary rounded-xl font-bold text-sm hover:bg-blue-50 transition-all flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-lg">event_repeat</span>
                Reagendar
              </button>
              <div className="h-px bg-slate-100 my-2"></div>
              <button className="w-full py-3 bg-transparent text-red-600 font-bold text-sm hover:bg-red-50 rounded-xl transition-all flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-lg">cancel</span>
                Cancelar cita
              </button>
            </div>
          </section>

          {/* Activity History Placeholder */}
          <section className="bg-slate-50 p-6 rounded-xl border border-dashed border-slate-300">
            <h4 className="text-xs font-bold text-slate-500 uppercase mb-4 tracking-wider">Historial de Cambios</h4>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-xs font-bold text-slate-700">Cita Creada</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(appointment.created_at)} - Sistema</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-1.5 shrink-0"></div>
                <div>
                  <p className="text-xs font-bold text-slate-400">Notas Actualizadas</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Pendiente - Dra. Morales</p>
                </div>
              </div>
            </div>
          </section>

        </div>

      </div>
    </div>
  );
}
