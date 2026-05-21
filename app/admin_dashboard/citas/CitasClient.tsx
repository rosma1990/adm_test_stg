'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function getStatusContent(status: string | null) {
  switch (status?.toLowerCase()) {
    case 'confirmed':
      return (
        <div className="flex items-center gap-1.5 text-primary font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">event</span>
          Confirmada
        </div>
      );
    case 'pending':
      return (
        <div className="flex items-center gap-1.5 text-orange-600 dark:text-orange-400 font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">pending_actions</span>
          Pendiente
        </div>
      );
    case 'assigned':
      return (
        <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">assignment_turned_in</span>
          Asignada
        </div>
      );
    case 'cancelled':
      return (
        <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">cancel</span>
          Cancelada
        </div>
      );
    default:
      return (
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">help</span>
          Desconocido
        </div>
      );
  }
}

function formatDateFull(dateString: string) {
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('es-GT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return formatter.format(date);
}

function formatTime(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' });
}

export default function CitasClient({
  appointments,
  initialView,
  initialSearch,
  initialMonth,
  kpis,
  page,
}: {
  appointments: any[];
  initialView: string;
  initialSearch: string;
  initialMonth: string;
  kpis: { pending: number; today: number; week: number; monthConfirmed: number };
  page: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [view, setView] = useState(initialView);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [currentDate, setCurrentDate] = useState(new Date(initialMonth));
  
  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      updateURLParams({ search: searchTerm, page: '1' });
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const updateURLParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`?${params.toString()}`);
  };

  const handleViewChange = (newView: string) => {
    setView(newView);
    updateURLParams({ view: newView });
  };

  const handlePrevMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
    updateURLParams({ month: `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}` });
  };

  const handleNextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
    updateURLParams({ month: `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}` });
  };

  const handleToday = () => {
    const newDate = new Date();
    setCurrentDate(newDate);
    updateURLParams({ month: `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}` });
  };

  const formatMonthYear = (date: Date) => {
    return date.toLocaleDateString('es-GT', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase());
  };

  // Calendar logic
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1; // Monday = 0, Sunday = 6
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  
  const daysInPrevMonth = getDaysInMonth(year, month - 1);
  const calendarDays = [];

  // Previous month filler
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push({
      day: daysInPrevMonth - firstDay + i + 1,
      isCurrentMonth: false,
      date: new Date(year, month - 1, daysInPrevMonth - firstDay + i + 1)
    });
  }

  // Current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push({
      day: i,
      isCurrentMonth: true,
      date: new Date(year, month, i)
    });
  }

  // Next month filler
  const remainingDays = 42 - calendarDays.length; // 6 rows * 7 days
  for (let i = 1; i <= remainingDays; i++) {
    calendarDays.push({
      day: i,
      isCurrentMonth: false,
      date: new Date(year, month + 1, i)
    });
  }

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  const getAppointmentsForDate = (date: Date) => {
    const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return appointments.filter(a => a.appointment_datetime && a.appointment_datetime.startsWith(dateString));
  };

  // Pagination for list view
  const pageSize = 10;
  const totalPages = Math.ceil(appointments.length / pageSize);
  const startIdx = (page - 1) * pageSize;
  const paginatedAppointments = appointments.slice(startIdx, startIdx + pageSize);

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="font-h2 text-h2 text-slate-800 font-bold text-2xl">Citas</h2>
          <p className="font-body-sm text-body-sm text-slate-500 mt-1">Gestión y seguimiento de citas solicitadas por los cuidadores.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-slate-100 rounded-xl p-1 flex items-center shadow-inner border border-slate-200">
            <button 
              onClick={() => handleViewChange('list')}
              className={`px-4 py-1.5 rounded-lg text-sm transition-all ${view === 'list' ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-slate-600 hover:bg-slate-200'}`}
            >
              Lista
            </button>
            <button 
              onClick={() => handleViewChange('calendar')}
              className={`px-4 py-1.5 rounded-lg text-sm transition-all ${view === 'calendar' ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-slate-600 hover:bg-slate-200'}`}
            >
              Calendario
            </button>
          </div>
          <button 
            disabled 
            className="bg-blue-600 text-white text-sm font-medium py-2.5 px-5 rounded-xl shadow-sm flex items-center gap-2 opacity-50 cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Nueva cita manual
          </button>
        </div>
      </div>

      {/* KPI Summary Bar */}
      <div className="flex flex-wrap gap-4 mb-4">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
          <span className="text-sm text-slate-700">Citas pendientes: <span className="font-bold">{kpis.pending}</span></span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
          <span className="text-sm text-slate-700">Citas hoy: <span className="font-bold">{kpis.today}</span></span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-600"></div>
          <span className="text-sm text-slate-700">Citas esta semana: <span className="font-bold">{kpis.week}</span></span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
          <span className="text-sm text-slate-700">Citas confirmadas este mes: <span className="font-bold">{kpis.monthConfirmed}</span></span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Búsqueda</label>
            <input 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors" 
              placeholder="Niño/a o padre" 
              type="text"
            />
          </div>
          
          {view === 'calendar' && (
            <>
              <div className="w-48">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Mes</label>
                <div className="flex items-center gap-2">
                  <button onClick={handlePrevMonth} className="p-2 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700"><span className="material-symbols-outlined">chevron_left</span></button>
                  <span className="flex-1 text-center text-sm font-bold text-slate-800">{formatMonthYear(currentDate)}</span>
                  <button onClick={handleNextMonth} className="p-2 hover:bg-slate-100 rounded-lg border border-slate-200 text-slate-700"><span className="material-symbols-outlined">chevron_right</span></button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={handleToday} className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium py-2 px-4 rounded-lg transition-colors border border-slate-200">Hoy</button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* View Content */}
      {view === 'calendar' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-12">
          {/* Day Headers */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            <div className="px-3 py-2 text-xs text-center text-slate-500 uppercase font-bold">Lun</div>
            <div className="px-3 py-2 text-xs text-center text-slate-500 uppercase font-bold">Mar</div>
            <div className="px-3 py-2 text-xs text-center text-slate-500 uppercase font-bold">Mié</div>
            <div className="px-3 py-2 text-xs text-center text-slate-500 uppercase font-bold">Jue</div>
            <div className="px-3 py-2 text-xs text-center text-slate-500 uppercase font-bold">Vie</div>
            <div className="px-3 py-2 text-xs text-center uppercase font-bold text-red-500">Sáb</div>
            <div className="px-3 py-2 text-xs text-center uppercase font-bold text-red-500">Dom</div>
          </div>
          
          {/* Grid */}
          <div className="grid grid-cols-7 auto-rows-[minmax(120px,auto)] divide-x divide-y divide-slate-200/50">
            {calendarDays.map((calDay, idx) => {
              const dayAppts = getAppointmentsForDate(calDay.date);
              const today = isToday(calDay.date);
              
              return (
                <div key={idx} className={`p-2 flex flex-col gap-1.5 min-h-[120px] ${!calDay.isCurrentMonth ? 'bg-slate-50/50 opacity-70' : ''} ${today ? 'bg-blue-50/30' : ''}`}>
                  <span className={`text-xs font-bold ${today ? 'text-blue-600' : calDay.isCurrentMonth ? 'text-slate-800' : 'text-slate-400'}`}>
                    {calDay.day}
                    {!calDay.isCurrentMonth && idx < 7 ? ` ${calDay.date.toLocaleDateString('es-GT', { month: 'short' })}` : ''}
                    {!calDay.isCurrentMonth && idx >= 28 && calDay.day === 1 ? ` ${calDay.date.toLocaleDateString('es-GT', { month: 'short' })}` : ''}
                  </span>
                  
                  {dayAppts.map((appt, i) => {
                    const child = (appt.assessments as any)?.children;
                    const name = child?.nombre || 'Sin nombre';
                    const time = appt.appointment_datetime ? formatTime(appt.appointment_datetime) : '00:00';
                    
                    let bgClass = "bg-slate-100 border-slate-200 text-slate-800";
                    if (appt.status === 'confirmed') bgClass = "bg-emerald-100 border-emerald-200 text-emerald-800";
                    else if (appt.status === 'pending') bgClass = "bg-amber-100 border-amber-200 text-amber-800";
                    else if (appt.status === 'assigned') bgClass = "bg-blue-100 border-blue-200 text-blue-800";
                    else if (appt.status === 'cancelled') bgClass = "bg-red-100 border-red-200 text-red-800 opacity-70";
                    
                    return (
                      <div 
                        key={i} 
                        onClick={() => router.push(`/admin_dashboard/citas/${appt.id}`)}
                        className={`p-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer hover:shadow-md transition-shadow ${bgClass}`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="truncate mr-1">{time} - {name.split(' ')[0]}</span>
                          <span className="material-symbols-outlined text-[14px] opacity-70 hover:opacity-100 transition-opacity">visibility</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm mb-12">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha y Hora</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Niño/a</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Padre/Tutor</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Notas</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedAppointments.map((appt) => {
                  const child = (appt.assessments as any)?.children;
                  const parent = child?.parents;
                  
                  return (
                    <tr key={appt.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 text-sm text-slate-700 font-medium">
                        {appt.appointment_datetime ? formatDateFull(appt.appointment_datetime) : 'Sin fecha'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-slate-900">{child?.nombre || 'Desconocido'}</span>
                          <span className="text-xs text-slate-500">{child?.sexo || '-'} · {child?.meses_edad || '-'}m</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm text-slate-700">{parent?.nombre || '-'}</span>
                          <span className="text-xs text-slate-500">{parent?.telefono || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusContent(appt.status)}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 truncate max-w-[150px]">
                        {appt.notes || '-'}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => router.push(`/admin_dashboard/citas/${appt.id}`)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md hover:bg-slate-100 transition-colors" 
                          title="Ver Detalle"
                        >
                          <span className="material-symbols-outlined text-[20px]">visibility</span>
                        </button>
                        <button className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md hover:bg-slate-100 transition-colors" title="Editar">
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {appointments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500 text-sm">
                      No hay citas registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {appointments.length > 0 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-white">
              <div className="flex flex-1 justify-between sm:hidden">
                <button 
                  onClick={() => updateURLParams({ page: String(page - 1) })}
                  disabled={page <= 1}
                  className="relative inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50"
                >
                  Anterior
                </button>
                <button 
                  onClick={() => updateURLParams({ page: String(page + 1) })}
                  disabled={page >= totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50"
                >
                  Siguiente
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Mostrando <span className="font-medium text-slate-900">{startIdx + 1}</span> a <span className="font-medium text-slate-900">{Math.min(startIdx + pageSize, appointments.length)}</span> de <span className="font-medium text-slate-900">{appointments.length}</span> resultados
                  </p>
                </div>
                <div>
                  <nav aria-label="Pagination" className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    <button 
                      onClick={() => updateURLParams({ page: String(page - 1) })}
                      disabled={page <= 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-slate-300 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <span className="sr-only">Anterior</span>
                      <span className="material-symbols-outlined">chevron_left</span>
                    </button>
                    
                    <span className="relative inline-flex items-center px-4 py-2 border border-slate-300 bg-white text-sm font-medium text-slate-700">
                      Página {page} de {totalPages || 1}
                    </span>
                    
                    <button 
                      onClick={() => updateURLParams({ page: String(page + 1) })}
                      disabled={page >= totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-slate-300 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <span className="sr-only">Siguiente</span>
                      <span className="material-symbols-outlined">chevron_right</span>
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
