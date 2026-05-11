import React from 'react';

// Mock Data for Audit Logs
const auditLogs = [
  {
    id: 'LOG-001',
    date: 'Hoy, 10:45 AM',
    user: 'Valeria Quiñónez',
    role: 'Superadmin',
    action: 'Modificación de Usuario',
    module: 'Gestión de Personal',
    details: 'Actualizó el estado a Inactivo para "Marco Ruiz"',
    ip: '190.148.14.202',
    status: 'Éxito',
  },
  {
    id: 'LOG-002',
    date: 'Hoy, 09:30 AM',
    user: 'Dra. Elena Martínez',
    role: 'Especialista',
    action: 'Acceso a Expediente Sensible',
    module: 'Expedientes',
    details: 'Visualizó resultados completos del paciente EXP-2024-089',
    ip: '190.148.15.111',
    status: 'Éxito',
  },
  {
    id: 'LOG-003',
    date: 'Ayer, 04:15 PM',
    user: 'Desconocido',
    role: 'Ninguno',
    action: 'Intento de Inicio de Sesión',
    module: 'Autenticación',
    details: 'Fallo de autenticación (contraseña incorrecta) para "admin@aga.org"',
    ip: '201.216.10.4',
    status: 'Fallido',
  },
  {
    id: 'LOG-004',
    date: 'Ayer, 02:22 PM',
    user: 'Roberto Méndez',
    role: 'Coordinador',
    action: 'Exportación de Datos',
    module: 'Reportes',
    details: 'Exportó reporte consolidado de citas de la Sede Occidente',
    ip: '181.174.102.55',
    status: 'Éxito',
  },
  {
    id: 'LOG-005',
    date: 'Hace 2 días',
    user: 'Valeria Quiñónez',
    role: 'Superadmin',
    action: 'Creación de Usuario',
    module: 'Gestión de Personal',
    details: 'Creó un nuevo perfil para "Dra. Elena Martínez"',
    ip: '190.148.14.202',
    status: 'Éxito',
  },
  {
    id: 'LOG-006',
    date: 'Hace 3 días',
    user: 'Claudia Sandoval',
    role: 'Especialista',
    action: 'Ingreso de Evaluación',
    module: 'M-CHAT-R/F',
    details: 'Completó evaluación M-CHAT-R/F para paciente EXP-2024-102',
    ip: '190.148.16.21',
    status: 'Éxito',
  }
];

export default function SeguridadAuditoriaPage() {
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
            <p className="text-xl font-bold text-slate-900">1,245</p>
          </div>
        </div>
        <div className="bg-white rounded-xl p-md border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">login</span>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Inicios Sesión</p>
            <p className="text-xl font-bold text-slate-900">892</p>
          </div>
        </div>
        <div className="bg-white rounded-xl p-md border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">admin_panel_settings</span>
          </div>
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Cambios Admin</p>
            <p className="text-xl font-bold text-slate-900">14</p>
          </div>
        </div>
        <div className="bg-red-50 rounded-xl p-md border border-red-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-white text-red-600 flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[24px]">warning</span>
          </div>
          <div>
            <p className="text-xs text-red-600 font-semibold uppercase tracking-wider">Alertas</p>
            <p className="text-xl font-bold text-red-700">3</p>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-md mb-lg">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">calendar_today</span>
              <input type="date" className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <select className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20">
              <option value="">Todos los Módulos</option>
              <option value="Autenticación">Autenticación</option>
              <option value="Expedientes">Expedientes</option>
              <option value="Gestión">Gestión de Personal</option>
            </select>
            <select className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20">
              <option value="">Todos los Estados</option>
              <option value="Exito">Éxito</option>
              <option value="Fallido">Fallido / Alerta</option>
            </select>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
              <input className="w-full bg-white border border-slate-200 rounded-lg py-2 pl-10 pr-4 text-sm focus:ring-primary/20 focus:border-primary outline-none" placeholder="Buscar por usuario o IP..." type="text" />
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
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-lg py-4 text-sm text-slate-600 whitespace-nowrap">
                    {log.date}
                  </td>
                  <td className="px-lg py-4">
                    <p className="text-sm font-semibold text-slate-900">{log.user}</p>
                    <p className="text-xs text-slate-500">{log.role}</p>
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
                    {log.ip}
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
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="px-lg py-4 bg-slate-50 flex items-center justify-between border-t border-slate-200">
          <p className="text-sm text-slate-500">Mostrando 6 de 1,245 registros</p>
          <div className="flex gap-2">
            <button className="p-2 border border-slate-200 rounded-lg bg-white text-slate-400 hover:text-slate-600 disabled:opacity-50" disabled>
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>chevron_left</span>
            </button>
            <button className="px-3 py-1 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900">1</button>
            <button className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 transition-colors">2</button>
            <button className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 transition-colors">3</button>
            <button className="p-2 border border-slate-200 rounded-lg bg-white text-slate-400 hover:text-slate-600">
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>chevron_right</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
