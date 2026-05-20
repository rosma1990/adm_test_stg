import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { redirect } from 'next/navigation';
import { BarChart, DonutChart } from './charts';
import { normalizeRole, hasAccess, getDefaultRoute } from '@/lib/roles';

// Helper to format dates
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('es-GT', { 
    day: 'numeric', 
    month: 'short', 
    year: 'numeric' 
  }).format(date);
};

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // RBAC: Check role access
  const { data: { user } } = await supabase.auth.getUser();
  const userMetadata = user?.user_metadata || {};
  const userRole = normalizeRole(userMetadata.role);

  if (user) {
    if (!hasAccess(userRole, '/admin_dashboard')) {
      redirect(getDefaultRoute(userRole));
    }
  }

  // Resolve Sede/Institution ID if not superadmin and has a registered sede
  let filterInstitucionId: string | null = null;
  if (userRole !== 'superadmin' && userMetadata.sede) {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userMetadata.sede);
    let instQuery = supabase.from('instituciones').select('id').eq('activa', true);
    if (isUUID) {
      instQuery = instQuery.eq('id', userMetadata.sede);
    } else {
      instQuery = instQuery.eq('nombre', userMetadata.sede);
    }
    const { data: inst } = await instQuery.maybeSingle();
    if (inst) {
      filterInstitucionId = inst.id;
    }
  }

  // 1. Total Tests
  let totalTestsQuery = supabase
    .from('assessments')
    .select('*', { count: 'exact', head: true });
  if (filterInstitucionId) {
    totalTestsQuery = totalTestsQuery.eq('institucion_id', filterInstitucionId);
  }
  const { count: totalTests } = await totalTestsQuery;

  // 2. Tests este mes
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  let testsThisMonthQuery = supabase
    .from('assessments')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', startOfMonth.toISOString());
  if (filterInstitucionId) {
    testsThisMonthQuery = testsThisMonthQuery.eq('institucion_id', filterInstitucionId);
  }
  const { count: testsThisMonth } = await testsThisMonthQuery;

  // 3. Posibles positivos (high and medium risk)
  let posiblesPositivosQuery = supabase
    .from('assessments')
    .select('*', { count: 'exact', head: true })
    .in('risk_level', ['high', 'medium']);
  if (filterInstitucionId) {
    posiblesPositivosQuery = posiblesPositivosQuery.eq('institucion_id', filterInstitucionId);
  }
  const { count: posiblesPositivos } = await posiblesPositivosQuery;

  // 4. Posibles negativos (low risk)
  let posiblesNegativosQuery = supabase
    .from('assessments')
    .select('*', { count: 'exact', head: true })
    .eq('risk_level', 'low');
  if (filterInstitucionId) {
    posiblesNegativosQuery = posiblesNegativosQuery.eq('institucion_id', filterInstitucionId);
  }
  const { count: posiblesNegativos } = await posiblesNegativosQuery;

  // Fetch all assessments for charts
  let assessmentsQuery = supabase
    .from('assessments')
    .select('created_at, risk_level, total_score');
  if (filterInstitucionId) {
    assessmentsQuery = assessmentsQuery.eq('institucion_id', filterInstitucionId);
  }
  const { data: assessments } = await assessmentsQuery;

  // Process data for Donut Chart
  const dist = { high: 0, medium: 0, low: 0 };
  let totalForChart = 0;
  assessments?.forEach(a => {
    totalForChart++;
    if (a.risk_level === 'high') dist.high++;
    if (a.risk_level === 'medium') dist.medium++;
    if (a.risk_level === 'low') dist.low++;
  });
  const donutData = [
    { name: 'high', value: dist.high },
    { name: 'medium', value: dist.medium },
    { name: 'low', value: dist.low }
  ];

  // Process data for Bar Chart (Tests por mes)
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const currentYear = new Date().getFullYear();
  const barDataMap = new Map(months.map(m => [m, 0]));
  
  assessments?.forEach(a => {
    const d = new Date(a.created_at);
    if (d.getFullYear() === currentYear) {
      const m = months[d.getMonth()];
      barDataMap.set(m, (barDataMap.get(m) || 0) + 1);
    }
  });
  const barData = months.map(m => ({ name: m, value: barDataMap.get(m) || 0 }));

  // 5. Recent Activity Table
  let recentActivityQuery = supabase
    .from('assessments')
    .select(`
      id,
      created_at,
      risk_level,
      total_score,
      children (
        nombre
      ),
      instituciones (
        nombre
      )
    `)
    .order('created_at', { ascending: false })
    .limit(5);
  if (filterInstitucionId) {
    recentActivityQuery = recentActivityQuery.eq('institucion_id', filterInstitucionId);
  }
  const { data: recentActivity } = await recentActivityQuery;

  return (
    <div className="max-w-container-max mx-auto space-y-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-h2 text-h2 text-on-surface">Dashboard General</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Resumen de la actividad clínica y evaluaciones.</p>
        </div>
        <div className="flex space-x-2">
          <button className="px-4 py-2 bg-surface-container text-on-surface rounded-DEFAULT border border-outline-variant font-label-md text-label-md hover:bg-surface-variant transition-colors flex items-center space-x-2">
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Exportar</span>
          </button>
        </div>
      </div>

      {/* KPIs Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-lg">
        {/* KPI 1 */}
        <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-label-md text-label-md text-on-surface-variant">Total Tests</h3>
            <div className="p-2 bg-primary-fixed rounded-lg text-primary flex items-center justify-center">
              <span className="material-symbols-outlined">assignment</span>
            </div>
          </div>
          <div>
            <div className="font-h1 text-h1 text-on-surface">{totalTests || 0}</div>
            <div className="flex items-center mt-2 text-emerald-600 font-label-xs text-label-xs">
              <span className="material-symbols-outlined text-[14px] mr-1">trending_up</span>
              <span>Actualizado hoy</span>
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-label-md text-label-md text-on-surface-variant">Tests este mes</h3>
            <div className="p-2 bg-secondary-fixed rounded-lg text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined">calendar_today</span>
            </div>
          </div>
          <div>
            <div className="font-h1 text-h1 text-on-surface">{testsThisMonth || 0}</div>
            <div className="flex items-center mt-2 text-emerald-600 font-label-xs text-label-xs">
              <span className="material-symbols-outlined text-[14px] mr-1">trending_up</span>
              <span>En curso</span>
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-label-md text-label-md text-on-surface-variant">Posibles positivos</h3>
            <div className="p-2 bg-error-container rounded-lg text-error flex items-center justify-center">
              <span className="material-symbols-outlined">warning</span>
            </div>
          </div>
          <div>
            <div className="font-h1 text-h1 text-on-surface">{posiblesPositivos || 0}</div>
            <div className="flex items-center mt-2 text-rose-600 font-label-xs text-label-xs">
              <span className="material-symbols-outlined text-[14px] mr-1">trending_up</span>
              <span>Requieren atención</span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-label-md text-label-md text-on-surface-variant">Posibles negativos</h3>
            <div className="p-2 bg-tertiary-fixed rounded-lg text-tertiary flex items-center justify-center">
              <span className="material-symbols-outlined">check_circle</span>
            </div>
          </div>
          <div>
            <div className="font-h1 text-h1 text-on-surface">{posiblesNegativos || 0}</div>
            <div className="flex items-center mt-2 text-slate-500 font-label-xs text-label-xs">
              <span className="material-symbols-outlined text-[14px] mr-1">trending_flat</span>
              <span>Riesgo bajo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        {/* Bar Chart Area */}
        <div className="lg:col-span-2 bg-surface-container-lowest p-lg rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-h3 text-h3 text-on-surface">Tests por mes</h3>
            <button className="p-1 hover:bg-surface-container rounded-DEFAULT text-on-surface-variant transition-colors">
              <span className="material-symbols-outlined">more_vert</span>
            </button>
          </div>
          <div className="flex-1 min-h-[300px] flex items-end relative overflow-hidden">
            <BarChart data={barData} />
          </div>
        </div>

        {/* Donut Chart Area */}
        <div className="bg-surface-container-lowest p-lg rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-h3 text-h3 text-on-surface">Distribución por nivel</h3>
            <button className="p-1 hover:bg-surface-container rounded-DEFAULT text-on-surface-variant transition-colors">
              <span className="material-symbols-outlined">more_vert</span>
            </button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center relative min-h-[250px]">
            <div className="w-full h-full flex items-center justify-center relative">
              <DonutChart data={donutData} />
            </div>
            {/* Legend */}
            <div className="w-full mt-6 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-error"></div>
                  <span className="text-on-surface-variant font-body-sm text-body-sm">Alto Riesgo</span>
                </div>
                <span className="font-label-md text-label-md">{totalForChart > 0 ? Math.round((dist.high / totalForChart) * 100) : 0}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-secondary"></div>
                  <span className="text-on-surface-variant font-body-sm text-body-sm">Riesgo Moderado</span>
                </div>
                <span className="font-label-md text-label-md">{totalForChart > 0 ? Math.round((dist.medium / totalForChart) * 100) : 0}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-primary"></div>
                  <span className="text-on-surface-variant font-body-sm text-body-sm">Bajo Riesgo</span>
                </div>
                <span className="font-label-md text-label-md">{totalForChart > 0 ? Math.round((dist.low / totalForChart) * 100) : 0}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-outline-variant overflow-hidden flex flex-col">
        <div className="p-lg border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest">
          <h3 className="font-h3 text-h3 text-on-surface">Actividad Reciente</h3>
          <a className="text-primary hover:text-surface-tint font-label-md text-label-md transition-colors flex items-center" href="#">
            Ver todos <span className="material-symbols-outlined text-[16px] ml-1">chevron_right</span>
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-bright border-b border-outline-variant">
                <th className="p-4 font-label-md text-label-md text-on-surface-variant font-medium">Nombre del Niño</th>
                <th className="p-4 font-label-md text-label-md text-on-surface-variant font-medium">Fecha</th>
                <th className="p-4 font-label-md text-label-md text-on-surface-variant font-medium">Sede</th>
                <th className="p-4 font-label-md text-label-md text-on-surface-variant font-medium">Nivel de Riesgo</th>
                <th className="p-4 font-label-md text-label-md text-on-surface-variant font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {recentActivity && recentActivity.length > 0 ? (
                recentActivity.map((activity: any) => {
                  let badgeBg = 'bg-surface-container';
                  let badgeText = 'text-on-surface';
                  let label = 'N/A';
                  
                  if (activity.risk_level === 'high') {
                    badgeBg = 'bg-error-container';
                    badgeText = 'text-on-error-container';
                    label = 'Alto';
                  } else if (activity.risk_level === 'medium') {
                    badgeBg = 'bg-secondary-container';
                    badgeText = 'text-on-secondary-container';
                    label = 'Moderado';
                  } else if (activity.risk_level === 'low') {
                    badgeBg = 'bg-primary-fixed';
                    badgeText = 'text-on-primary-fixed-variant';
                    label = 'Bajo';
                  }

                  const isComplete = activity.total_score !== null;

                  return (
                    <tr key={activity.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="p-4 font-body-sm text-body-sm text-on-surface font-medium">
                        {activity.children?.nombre || 'Desconocido'}
                      </td>
                      <td className="p-4 font-body-sm text-body-sm text-on-surface-variant">
                        {formatDate(activity.created_at)}
                      </td>
                      <td className="p-4 font-body-sm text-body-sm text-on-surface-variant">
                        {(activity.instituciones as any)?.nombre || activity.sede || 'Central'}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeBg} ${badgeText} font-label-xs text-label-xs`}>
                          {label}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center text-slate-600 font-body-sm text-body-sm">
                          <span className={`w-2 h-2 rounded-full ${isComplete ? 'bg-emerald-500' : 'bg-blue-500'} mr-2`}></span> 
                          {isComplete ? 'Completado' : 'En Proceso'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-on-surface-variant">
                    No hay actividad reciente.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
