'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/utils/supabase/client';

type AuditLog = {
  id: string;
  created_at: string;
  user_name: string;
  user_role: string;
  action: string;
  module: string;
  details: string;
  ip_address: string;
  status: string;
};

export default function SeguridadClient() {
  const supabase = createClient();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchLogs();
  }, [page, moduleFilter, statusFilter, dateFilter, searchQuery]);

  async function fetchLogs() {
    setLoading(true);
    try {
      let query = supabase.from('audit_logs').select('*', { count: 'exact' });

      // Apply Filters
      if (moduleFilter) {
        query = query.eq('module', moduleFilter);
      }
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }
      if (dateFilter) {
        // Date filter: exactly matches the day
        const startOfDay = new Date(`${dateFilter}T00:00:00.000Z`).toISOString();
        const endOfDay = new Date(`${dateFilter}T23:59:59.999Z`).toISOString();
        query = query.gte('created_at', startOfDay).lte('created_at', endOfDay);
      }
      if (searchQuery) {
        query = query.or(`user_name.ilike.%${searchQuery}%,ip_address.ilike.%${searchQuery}%`);
      }

      // Order and Pagination
      query = query.order('created_at', { ascending: false });
      
      const from = (page - 1) * itemsPerPage;
      const to = from + itemsPerPage - 1;
      query = query.range(from, to);

      const { data, count, error } = await query;
      
      if (error) throw error;
      
      if (data) {
        setLogs(data as AuditLog[]);
      }
      if (count !== null) {
        setTotalCount(count);
      }
    } catch (error: any) {
      console.error('Error fetching audit logs:', error?.message || JSON.stringify(error));
    } finally {
      setLoading(false);
    }
  }

  // Formatting date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const isToday = date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    
    const timeString = date.toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit', hour12: true });
    
    if (isToday) {
      return `Hoy, ${timeString}`;
    }
    
    return `${date.toLocaleDateString('es-GT', { day: '2-digit', month: 'short', year: 'numeric' })}, ${timeString}`;
  };

  const totalPages = Math.ceil(totalCount / itemsPerPage);

  // Summaries (these would ideally be fetched with separate counts, but for simplicity we calculate if we don't have real time aggregations, or we fetch separate counts)
  // To avoid complex aggregations, we can fetch count separately for the Bento grid
  const [stats, setStats] = useState({ lecturas: 0, inicios: 0, cambios: 0, alertas: 0 });

  useEffect(() => {
    async function fetchStats() {
      try {
        // lecturas
        const resLecturas = await supabase.from('audit_logs').select('*', { count: 'exact', head: true }).eq('action', 'Acceso a Expediente Sensible');
        // inicios
        const resInicios = await supabase.from('audit_logs').select('*', { count: 'exact', head: true }).eq('action', 'Intento de Inicio de Sesión');
        // cambios
        const resCambios = await supabase.from('audit_logs').select('*', { count: 'exact', head: true }).in('action', ['Creación de Usuario', 'Modificación de Usuario', 'Modificación de Estado']);
        // alertas
        const resAlertas = await supabase.from('audit_logs').select('*', { count: 'exact', head: true }).eq('status', 'Fallido');

        setStats({
          lecturas: resLecturas.count || 0,
          inicios: resInicios.count || 0,
          cambios: resCambios.count || 0,
          alertas: resAlertas.count || 0,
        });
      } catch (e: any) {
        console.error('Error in fetchStats:', e?.message || JSON.stringify(e));
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="p-xl max-w-container-max mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-xl">
        <div>
          <div className="flex items-center gap-3 mb-xs">
            <h2 className="font-h2 text-h2 text-slate-900">Registros de Seguridad y Auditoría</h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
              Alta Prioridad
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-slate-500 max-w-2xl">
            Monitoreo en tiempo real de los accesos a expedientes, inicios de sesión y modificaciones críticas. 
            Es vital mantener la privacidad y seguridad de los datos sensibles (Ley HIPAA / normativas de privacidad).
          </p>
        </div>
        <button className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 px-lg py-2.5 rounded-xl font-label-md flex items-center gap-2 transition-all shadow-sm active:scale-95">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>download</span>
          <span>Exportar PDF</span>
        </button>
      </div>

      {/* Security Overview Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-md mb-lg">
        <div className="bg-white rounded-xl p-md border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">visibility</span>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Lecturas Clínicas</p>
            <p className="text-xl font-bold text-slate-900">{stats.lecturas}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl p-md border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">login</span>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Inicios Sesión</p>
            <p className="text-xl font-bold text-slate-900">{stats.inicios}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl p-md border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">admin_panel_settings</span>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Cambios Admin</p>
            <p className="text-xl font-bold text-slate-900">{stats.cambios}</p>
          </div>
        </div>
        <div className="bg-red-50 rounded-xl p-md border border-red-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-white text-red-600 flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[24px]">warning</span>
          </div>
          <div>
            <p className="text-xs text-red-600 font-semibold uppercase tracking-wider">Alertas</p>
            <p className="text-xl font-bold text-red-700">{stats.alertas}</p>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-md mb-lg">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">calendar_today</span>
              <input 
                type="date" 
                className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20" 
                value={dateFilter}
                onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
              />
            </div>
            <select 
              className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20"
              value={moduleFilter}
              onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}
            >
              <option value="">Todos los Módulos</option>
              <option value="Autenticación">Autenticación</option>
              <option value="Expedientes">Expedientes</option>
              <option value="Citas">Citas</option>
              <option value="Gestión de Personal">Gestión de Personal</option>
            </select>
            <select 
              className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            >
              <option value="">Todos los Estados</option>
              <option value="Éxito">Éxito</option>
              <option value="Fallido">Fallido / Alerta</option>
            </select>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
              <input 
                className="w-full bg-white border border-slate-200 rounded-lg py-2 pl-10 pr-4 text-sm focus:ring-primary/20 focus:border-primary outline-none" 
                placeholder="Buscar por usuario o IP..." 
                type="text" 
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Logs Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-lg py-4 font-label-md text-slate-600 w-48">Fecha y Hora</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Usuario</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Acción / Módulo</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Detalles</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Dirección IP</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-lg py-8 text-center text-slate-500">
                    Cargando registros...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-lg py-8 text-center text-slate-500">
                    No se encontraron registros.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-lg py-4 text-sm text-slate-600 whitespace-nowrap">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-lg py-4">
                      <p className="text-sm font-semibold text-slate-900">{log.user_name}</p>
                      <p className="text-xs text-slate-500">{log.user_role}</p>
                    </td>
                    <td className="px-lg py-4">
                      <p className="text-sm font-medium text-slate-800">{log.action}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                        {log.module}
                      </p>
                    </td>
                    <td className="px-lg py-4 text-sm text-slate-600 max-w-xs truncate" title={log.details}>
                      {log.details}
                    </td>
                    <td className="px-lg py-4 text-sm font-mono text-slate-500">
                      {log.ip_address}
                    </td>
                    <td className="px-lg py-4">
                      {log.status === 'Éxito' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Éxito
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                          Fallido
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="px-lg py-4 bg-slate-50 flex items-center justify-between border-t border-slate-200">
          <p className="text-sm text-slate-500">
            Mostrando {totalCount === 0 ? 0 : (page - 1) * itemsPerPage + 1} - {Math.min(page * itemsPerPage, totalCount)} de {totalCount} registros
          </p>
          <div className="flex gap-2">
            <button 
              className="p-2 border border-slate-200 rounded-lg bg-white text-slate-400 hover:text-slate-600 disabled:opacity-50" 
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>chevron_left</span>
            </button>
            
            {Array.from({ length: Math.min(5, totalPages) }).map((_, idx) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = idx + 1;
              } else {
                pageNum = page - 2 + idx;
                if (page < 3) pageNum = idx + 1;
                else if (page > totalPages - 2) pageNum = totalPages - 4 + idx;
              }

              if (pageNum > totalPages) return null;

              return (
                <button 
                  key={pageNum}
                  className={`px-3 py-1 border rounded-lg text-sm transition-colors ${
                    page === pageNum 
                      ? 'bg-white border-slate-300 font-semibold text-slate-900' 
                      : 'bg-white border-slate-200 font-medium text-slate-500 hover:bg-slate-50'
                  }`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}

            <button 
              className="p-2 border border-slate-200 rounded-lg bg-white text-slate-400 hover:text-slate-600 disabled:opacity-50"
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>chevron_right</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
