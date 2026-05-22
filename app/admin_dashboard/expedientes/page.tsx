import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import Link from 'next/link';
import DownloadPDFButton from './DownloadPDFButton';
import { resolveInstitution } from '@/lib/institutions';

function getRiskBadgeClasses(risk: string | null) {
  switch (risk?.toLowerCase()) {
    case 'high':
    case 'alto':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800';
    case 'medium':
    case 'medio':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800';
    case 'low':
    case 'bajo':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800';
    default:
      return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
  }
}

function getRiskLabel(risk: string | null) {
  switch (risk?.toLowerCase()) {
    case 'high': return 'Alto';
    case 'medium': return 'Medio';
    case 'low': return 'Bajo';
    default: return 'No evaluado';
  }
}

function getStatusContent(status: string | null) {
  switch (status?.toLowerCase()) {
    case 'confirmed':
      return (
        <div className="flex items-center gap-1.5 text-primary font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">event</span>
          Cita Agendada
        </div>
      );
    case 'pending':
      return (
        <div className="flex items-center gap-1.5 text-orange-600 dark:text-orange-400 font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">pending_actions</span>
          Pendiente Cita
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
        <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400 font-label-xs text-label-xs">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          Archivado
        </div>
      );
  }
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('es-GT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  return formatter.format(date);
}

export default async function ExpedientesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedSearchParams = await searchParams;
  const page = parseInt(resolvedSearchParams.page as string || '1', 10);
  const pageSize = 5;
  const start = (page - 1) * pageSize;
  const end = start + pageSize - 1;

  const riskFilter = resolvedSearchParams.risk as string || '';
  const dateStartStr = resolvedSearchParams.dateStart as string || '';
  const dateEndStr = resolvedSearchParams.dateEnd as string || '';
  const childNameFilter = resolvedSearchParams.childName as string || '';

  let dateError = '';
  if (dateStartStr && dateEndStr && new Date(dateStartStr) > new Date(dateEndStr)) {
    dateError = 'La fecha de fin debe ser posterior a la fecha de inicio';
  }

  const supabase = await createClient();

  // Get logged-in user details to filter by institution
  const { data: { user } } = await supabase.auth.getUser();
  const userMetadata = user?.user_metadata || {};
  const role = userMetadata.role ? userMetadata.role.toLowerCase() : 'especialista';

  let filterInstitucionId: string | null = null;
  if (role !== 'superadmin' && userMetadata.sede) {
    const inst = await resolveInstitution(userMetadata.sede);
    if (inst) {
      filterInstitucionId = inst.id;
    }
  }

  let query;
  if (childNameFilter) {
    query = supabase
      .from('assessments')
      .select(`
        id,
        folio_number,
        conducted_at,
        total_score,
        risk_level,
        sede,
        children!inner (
          id,
          nombre,
          sexo,
          meses_edad
        ),
        appointments (
          status
        ),
        instituciones (
          nombre
        )
      `, { count: 'exact' });
  } else {
    query = supabase
      .from('assessments')
      .select(`
        id,
        folio_number,
        conducted_at,
        total_score,
        risk_level,
        sede,
        children (
          id,
          nombre,
          sexo,
          meses_edad
        ),
        appointments (
          status
        ),
        instituciones (
          nombre
        )
      `, { count: 'exact' });
  }

  if (filterInstitucionId) {
    query = query.eq('institucion_id', filterInstitucionId);
  }

  if (riskFilter) {
    query = query.eq('risk_level', riskFilter);
  }

  if (dateStartStr && !dateError) {
    query = query.gte('conducted_at', dateStartStr);
  }
  if (dateEndStr && !dateError) {
    // Add 23:59:59 to include the whole day for the end date
    query = query.lte('conducted_at', `${dateEndStr}T23:59:59Z`);
  }

  if (childNameFilter) {
    query = query.ilike('children.nombre', `%${childNameFilter}%`);
  }

  query = query.order('conducted_at', { ascending: false }).range(start, end);

  const { data: assessments, count, error } = await query;

  if (error) {
    console.error('Error fetching assessments:', error);
  }

  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;

  const buildQueryString = (newPage: number) => {
    const params = new URLSearchParams();
    params.set('page', newPage.toString());
    if (riskFilter) params.set('risk', riskFilter);
    if (dateStartStr) params.set('dateStart', dateStartStr);
    if (dateEndStr) params.set('dateEnd', dateEndStr);
    if (childNameFilter) params.set('childName', childNameFilter);
    return `?${params.toString()}`;
  };

  return (
    <>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="font-h1 text-h1 text-on-surface mb-1 font-bold text-2xl text-slate-800">Tests realizados</h2>
          <p className="text-on-surface-variant font-body-sm text-body-sm text-slate-500">Gestión y visualización del historial de evaluaciones M-CHAT-R/F.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-sm shadow-sm opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined text-[18px]">table_chart</span>
            Exportar Excel
          </button>
          <button disabled className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg font-medium text-sm shadow-sm opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <form method="GET" action="/admin_dashboard/expedientes" className="bg-white border border-slate-200 rounded-xl p-5 mb-8 shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-slate-800 font-medium text-sm">
          <span className="material-symbols-outlined text-[20px]">filter_list</span>
          <span>Filtros Avanzados</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Date Range */}
          <div className="flex flex-col gap-2 relative">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha Test (Desde - Hasta)</label>
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <input name="dateStart" defaultValue={dateStartStr} className={`w-full min-w-0 px-2 py-2 bg-white border ${dateError ? 'border-red-400' : 'border-slate-300'} rounded-lg focus:border-primary focus:ring-1 focus:ring-primary outline-none text-slate-700 text-sm transition-colors`} type="date" title="Fecha de inicio" />
              <input name="dateEnd" defaultValue={dateEndStr} className={`w-full min-w-0 px-2 py-2 bg-white border ${dateError ? 'border-red-400' : 'border-slate-300'} rounded-lg focus:border-primary focus:ring-1 focus:ring-primary outline-none text-slate-700 text-sm transition-colors`} type="date" title="Fecha de fin" />
            </div>
            {dateError && <span className="absolute -bottom-5 left-0 text-[10px] text-red-500 whitespace-nowrap">{dateError}</span>}
          </div>
          {/* Risk Level */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nivel de Riesgo</label>
            <div className="relative">
              <select name="risk" defaultValue={riskFilter} className="w-full pl-4 pr-10 py-2 bg-white border border-slate-300 rounded-lg focus:border-primary focus:ring-1 focus:ring-primary outline-none text-slate-700 text-sm appearance-none transition-colors">
                <option value="">Todos los niveles</option>
                <option value="low">Riesgo Bajo</option>
                <option value="medium">Riesgo Medio</option>
                <option value="high">Riesgo Alto</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none text-[18px]">expand_more</span>
            </div>
          </div>
          {/* Nombre del Niño */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nombre del Niño</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 text-[18px]">search</span>
              <input
                name="childName"
                defaultValue={childNameFilter}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg focus:border-primary focus:ring-1 focus:ring-primary outline-none text-slate-700 text-sm transition-colors"
                placeholder="Buscar por nombre..."
                type="text"
              />
            </div>
          </div>
          {/* Specialist */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Especialista (Omitido temporalmente)</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 text-[18px]">person_search</span>
              <input disabled className="w-full pl-10 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-lg outline-none text-slate-400 text-sm" placeholder="No disponible" type="text" />
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-3 border-t border-slate-200 pt-4">
          <Link href="/admin_dashboard/expedientes" className="px-4 py-2 text-slate-500 hover:text-slate-800 font-medium text-sm transition-colors flex items-center">
            Limpiar Filtros
          </Link>
          <button type="submit" className="px-6 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors font-medium text-sm">
            Aplicar Filtros
          </button>
        </div>
      </form>

      {/* Main Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider w-16">#</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Paciente</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Edad</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Sede</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Puntaje</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Riesgo</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Seguimiento</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {assessments?.map((assessment) => {
                const child = assessment.children as any;
                const status = assessment.appointments && (assessment.appointments as any[]).length > 0
                  ? (assessment.appointments as any[])[0].status
                  : null;

                return (
                  <tr key={assessment.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {`#NTEST-${assessment.conducted_at ? new Date(assessment.conducted_at).getFullYear() : new Date().getFullYear()}-${assessment.folio_number || 'N/A'}`}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-900">{child?.nombre || 'Desconocido'}</span>
                        <span className="text-xs text-slate-500">{child?.sexo || '-'} · ID: {child?.id?.split('-')[0] || '-'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">{formatDate(assessment.conducted_at)}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{child?.meses_edad || '-'}m</td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {(assessment.instituciones as any)?.nombre || assessment.sede || 'Central'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900 text-center font-medium">
                      {assessment.total_score !== null ? `${assessment.total_score}/20` : '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getRiskBadgeClasses(assessment.risk_level)}`}>
                        {getRiskLabel(assessment.risk_level)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusContent(status)}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Link
                        href={`/admin_dashboard/expedientes/${assessment.id}`}
                        className="inline-block p-1.5 text-slate-400 hover:text-primary rounded-md hover:bg-slate-100 transition-colors"
                        title="Ver Detalle"
                      >
                        <span className="material-symbols-outlined text-[20px]">visibility</span>
                      </Link>
                      <DownloadPDFButton assessmentId={assessment.id} variant="icon" />
                    </td>
                  </tr>
                );
              })}

              {(!assessments || assessments.length === 0) && (
                <tr>
                  <td colSpan={9} className="px-6 py-8 text-center text-slate-500 text-sm">
                    No hay tests que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-white">
            <div className="flex flex-1 justify-between sm:hidden">
              {hasPrev ? (
                <Link href={buildQueryString(page - 1)} className="relative inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50">Anterior</Link>
              ) : (
                <button disabled className="relative inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-300 bg-white">Anterior</button>
              )}
              {hasNext ? (
                <Link href={buildQueryString(page + 1)} className="ml-3 relative inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50">Siguiente</Link>
              ) : (
                <button disabled className="ml-3 relative inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-300 bg-white">Siguiente</button>
              )}
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Mostrando <span className="font-medium text-slate-900">{start + 1}</span> a <span className="font-medium text-slate-900">{Math.min(end + 1, totalCount)}</span> de <span className="font-medium text-slate-900">{totalCount}</span> resultados
                </p>
              </div>
              <div>
                <nav aria-label="Pagination" className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  {hasPrev ? (
                    <Link href={buildQueryString(page - 1)} className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-slate-300 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50">
                      <span className="sr-only">Anterior</span>
                      <span className="material-symbols-outlined">chevron_left</span>
                    </Link>
                  ) : (
                    <button disabled className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-slate-300 bg-white text-sm font-medium text-slate-300">
                      <span className="sr-only">Anterior</span>
                      <span className="material-symbols-outlined">chevron_left</span>
                    </button>
                  )}

                  <span className="relative inline-flex items-center px-4 py-2 border border-slate-300 bg-white text-sm font-medium text-slate-700">
                    Página {page} de {totalPages}
                  </span>

                  {hasNext ? (
                    <Link href={buildQueryString(page + 1)} className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-slate-300 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50">
                      <span className="sr-only">Siguiente</span>
                      <span className="material-symbols-outlined">chevron_right</span>
                    </Link>
                  ) : (
                    <button disabled className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-slate-300 bg-white text-sm font-medium text-slate-300">
                      <span className="sr-only">Siguiente</span>
                      <span className="material-symbols-outlined">chevron_right</span>
                    </button>
                  )}
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="h-12"></div>
    </>
  );
}
