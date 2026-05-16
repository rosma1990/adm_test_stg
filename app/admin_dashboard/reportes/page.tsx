import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';
import { normalizeRole, hasAccess, getDefaultRoute } from '@/lib/roles';

export default async function ReportesPage() {
  // RBAC: Check role access
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const role = normalizeRole(user.user_metadata?.role);
    if (!hasAccess(role, '/admin_dashboard/reportes')) {
      redirect(getDefaultRoute(role));
    }
  }

  return (
    <div className="max-w-container-max mx-auto space-y-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-h2 text-h2 text-on-surface">Reportes Avanzados</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Generación y exportación de datos clínicos y operativos.
          </p>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
        {/* Report Card 1 — Evaluaciones M-CHAT-R/F */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant p-lg flex flex-col">
          <div className="flex items-start gap-3 mb-md">
            <div className="w-10 h-10 rounded-lg bg-primary-fixed/30 flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>assignment</span>
            </div>
            <div>
              <h3 className="font-h3 text-h3 text-on-surface mb-1">Evaluaciones M-CHAT-R/F</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Exportar datos clínicos y resultados de riesgo de evaluaciones de pacientes.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-lg mt-auto">
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Rango de fechas</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Últimos 30 días</option>
                <option>Último trimestre</option>
                <option>Año actual</option>
              </select>
            </div>
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Sede</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Todas las sedes</option>
                <option>Sede Central</option>
                <option>Sede Norte</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-auto pt-3 border-t border-outline-variant">
            <button className="bg-primary text-on-primary font-label-md text-label-md py-2 px-4 rounded-lg hover:bg-on-primary-fixed-variant transition-colors flex items-center gap-1 flex-1 justify-center">
              <span className="material-symbols-outlined text-[18px]">download</span>
              Generar Reporte
            </button>
            <button className="bg-surface text-primary border border-primary font-label-md text-label-md py-2 px-2 rounded-lg hover:bg-primary-fixed/20 transition-colors flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            </button>
          </div>
        </div>

        {/* Report Card 2 — Productividad de Especialistas */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant p-lg flex flex-col">
          <div className="flex items-start gap-3 mb-md">
            <div className="w-10 h-10 rounded-lg bg-secondary-fixed/30 flex items-center justify-center text-secondary shrink-0">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>person_play</span>
            </div>
            <div>
              <h3 className="font-h3 text-h3 text-on-surface mb-1">Productividad de Especialistas</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Seguimiento de evaluaciones y sesiones completadas por miembro del equipo.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-lg mt-auto">
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Rango de fechas</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Mes actual</option>
                <option>Mes anterior</option>
                <option>Personalizado</option>
              </select>
            </div>
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Especialidad</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Todos los roles</option>
                <option>Psicólogos</option>
                <option>Terapeutas</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-auto pt-3 border-t border-outline-variant">
            <button className="bg-primary text-on-primary font-label-md text-label-md py-2 px-4 rounded-lg hover:bg-on-primary-fixed-variant transition-colors flex items-center gap-1 flex-1 justify-center">
              <span className="material-symbols-outlined text-[18px]">download</span>
              Generar Reporte
            </button>
            <button className="bg-surface text-primary border border-primary font-label-md text-label-md py-2 px-2 rounded-lg hover:bg-primary-fixed/20 transition-colors flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">table_view</span>
            </button>
          </div>
        </div>

        {/* Report Card 3 — Distribución por Sedes */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant p-lg flex flex-col">
          <div className="flex items-start gap-3 mb-md">
            <div className="w-10 h-10 rounded-lg bg-tertiary-fixed/30 flex items-center justify-center text-tertiary shrink-0">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
            </div>
            <div>
              <h3 className="font-h3 text-h3 text-on-surface mb-1">Distribución por Sedes</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Comparar actividad regional, volumen de pacientes y recursos.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-lg mt-auto">
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Período</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Trimestre actual</option>
                <option>Año hasta la fecha</option>
              </select>
            </div>
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Métrica</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Nuevos Pacientes</option>
                <option>Sesiones Completadas</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-auto pt-3 border-t border-outline-variant">
            <button className="bg-primary text-on-primary font-label-md text-label-md py-2 px-4 rounded-lg hover:bg-on-primary-fixed-variant transition-colors flex items-center gap-1 flex-1 justify-center">
              <span className="material-symbols-outlined text-[18px]">download</span>
              Descargar PDF
            </button>
          </div>
        </div>

        {/* Report Card 4 — Demografía de Pacientes */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant p-lg flex flex-col">
          <div className="flex items-start gap-3 mb-md">
            <div className="w-10 h-10 rounded-lg bg-error-container/50 flex items-center justify-center text-error shrink-0">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>demography</span>
            </div>
            <div>
              <h3 className="font-h3 text-h3 text-on-surface mb-1">Demografía de Pacientes</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Exportar datos de edad, demografía y distribución de riesgo agregados.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-lg mt-auto">
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Rango de Edad</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Todos (0-18 años)</option>
                <option>16-30 meses</option>
                <option>3-5 años</option>
              </select>
            </div>
            <div>
              <label className="block font-label-xs text-label-xs text-on-surface-variant mb-1">Nivel de Riesgo</label>
              <select className="w-full bg-surface-container-low border border-outline-variant rounded-md py-2 px-2 text-body-sm font-body-sm focus:outline-none focus:border-primary transition-colors">
                <option>Todos los niveles</option>
                <option>Alto Riesgo</option>
                <option>Riesgo Medio</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-auto pt-3 border-t border-outline-variant">
            <button className="bg-primary text-on-primary font-label-md text-label-md py-2 px-4 rounded-lg hover:bg-on-primary-fixed-variant transition-colors flex items-center gap-1 flex-1 justify-center">
              <span className="material-symbols-outlined text-[18px]">download</span>
              Descargar Excel
            </button>
          </div>
        </div>
      </div>

      {/* Historial de Reportes Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant overflow-hidden">
        <div className="px-lg py-md border-b border-outline-variant bg-surface-bright">
          <h3 className="font-h3 text-h3 text-on-surface">Historial de Reportes</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="py-2 px-lg font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider">Nombre del reporte</th>
                <th className="py-2 px-lg font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider">Fecha de generación</th>
                <th className="py-2 px-lg font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider">Formato</th>
                <th className="py-2 px-lg font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              <tr className="hover:bg-surface-container-low/50 transition-colors">
                <td className="py-3 px-lg font-body-sm text-body-sm text-on-surface">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-surface-tint opacity-70">description</span>
                    Evaluaciones_Octubre_2023
                  </div>
                </td>
                <td className="py-3 px-lg font-body-sm text-body-sm text-on-surface-variant">Oct 24, 2023 - 14:30</td>
                <td className="py-3 px-lg">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-secondary-fixed/30 text-on-secondary-container">PDF</span>
                </td>
                <td className="py-3 px-lg text-right">
                  <button className="text-primary hover:text-on-primary-fixed-variant transition-colors font-label-md text-label-md">Descargar</button>
                </td>
              </tr>
              <tr className="hover:bg-surface-container-low/50 transition-colors">
                <td className="py-3 px-lg font-body-sm text-body-sm text-on-surface">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-surface-tint opacity-70">table</span>
                    Productividad_Trimestre3
                  </div>
                </td>
                <td className="py-3 px-lg font-body-sm text-body-sm text-on-surface-variant">Oct 01, 2023 - 09:15</td>
                <td className="py-3 px-lg">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-tertiary-fixed/30 text-on-tertiary-container">CSV</span>
                </td>
                <td className="py-3 px-lg text-right">
                  <button className="text-primary hover:text-on-primary-fixed-variant transition-colors font-label-md text-label-md">Descargar</button>
                </td>
              </tr>
              <tr className="hover:bg-surface-container-low/50 transition-colors">
                <td className="py-3 px-lg font-body-sm text-body-sm text-on-surface">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-surface-tint opacity-70">description</span>
                    Demografia_General_SedeCentral
                  </div>
                </td>
                <td className="py-3 px-lg font-body-sm text-body-sm text-on-surface-variant">Sep 15, 2023 - 11:45</td>
                <td className="py-3 px-lg">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-secondary-fixed/30 text-on-secondary-container">PDF</span>
                </td>
                <td className="py-3 px-lg text-right">
                  <button className="text-primary hover:text-on-primary-fixed-variant transition-colors font-label-md text-label-md">Descargar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="px-lg py-2 border-t border-outline-variant bg-surface-bright flex items-center justify-between">
          <span className="font-body-sm text-body-sm text-on-surface-variant">Mostrando últimos 3 reportes generados</span>
          <button className="text-primary hover:text-on-primary-fixed-variant font-label-md text-label-md transition-colors">Ver todos</button>
        </div>
      </div>
    </div>
  );
}
