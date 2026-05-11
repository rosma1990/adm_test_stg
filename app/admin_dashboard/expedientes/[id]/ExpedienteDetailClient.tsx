'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

function getRiskLabel(risk: string | null) {
  switch (risk?.toLowerCase()) {
    case 'high':
      return {
        label: 'ALTO RIESGO',
        classes: 'bg-red-100 text-red-700 border-red-200',
        dot: 'bg-red-600',
        interpretation: 'Un puntaje superior a 8 indica la necesidad inmediata de una evaluación clínica exhaustiva por un profesional especializado.'
      };
    case 'medium':
      return {
        label: 'RIESGO MEDIO',
        classes: 'bg-yellow-100 text-yellow-700 border-yellow-200',
        dot: 'bg-yellow-600',
        interpretation: 'Un puntaje entre 3 y 7 indica riesgo medio. Se recomienda evaluación adicional y vigilancia.'
      };
    case 'low':
      return {
        label: 'BAJO RIESGO',
        classes: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-600',
        interpretation: 'Un puntaje entre 0 y 2 indica bajo riesgo de TEA en este momento. Continuar monitoreo habitual.'
      };
    default:
      return {
        label: 'NO DEFINIDO',
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
        dot: 'bg-slate-400',
        interpretation: 'Aún no se ha calculado el nivel de riesgo para este test.'
      };
  }
}

function formatDate(dateString: string | null | undefined) {
  if (!dateString) return 'Sin fecha';
  const date = new Date(dateString);
  const formatter = new Intl.DateTimeFormat('es-GT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  return formatter.format(date).replace(/^\w/, c => c.toUpperCase());
}

function formatPhone(phone: string | null | undefined) {
  if (!phone) return 'No especificado';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return phone;
}

function formatDPI(dpi: string | null | undefined) {
  if (!dpi) return 'No especificado';
  const digits = dpi.replace(/\D/g, '');
  if (digits.length === 13) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 9)}-${digits.slice(9)}`;
  }
  return dpi;
}

export default function ExpedienteDetailClient({ 
  assessment,
  answers,
  questions
}: { 
  assessment: any,
  answers: any[],
  questions: any[]
}) {
  const router = useRouter();
  
  const child = assessment?.children;
  const parent = child?.parents;
  
  const riskInfo = getRiskLabel(assessment?.risk_level);

  // Map answers to questions
  const detailedResponses = questions.map(q => {
    // Attempt to find answer by question ID. 
    // If not found, use a fallback if answer array matches question index.
    let ans = answers.find(a => a.question_id === q.id);
    if (!ans && answers.length > 0) {
      // Sometimes questions ids don't perfectly match if not properly linked, 
      // let's try by index if there are exactly 20 or 25 answers
      const idx = questions.indexOf(q);
      if (answers[idx]) {
         ans = answers[idx];
      }
    }
    return {
      question_id: q.id,
      text: q.question_text || q.text || `Pregunta ${q.id}`,
      answer: ans ? ans.answer : null,
      is_risk: ans ? ans.is_risk : false
    };
  }).filter(res => res.answer !== null && res.answer !== undefined);

  const hasResponses = detailedResponses.some(r => r.answer !== null);

  return (
    <div className="max-w-[1440px] mx-auto space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.back()}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-white shadow-sm border border-slate-200 hover:bg-slate-50 text-slate-600 transition-all"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div>
            <nav aria-label="Breadcrumb" className="flex mb-1">
              <ol className="inline-flex items-center space-x-1 text-xs text-slate-400 font-medium uppercase tracking-wider">
                <li>Expedientes</li>
                <li><span className="material-symbols-outlined text-[12px] mx-1">chevron_right</span></li>
                <li className="text-primary">M-CHAT-R/F Results</li>
              </ol>
            </nav>
            <h2 className="text-2xl font-bold text-slate-900">Resultados del Test M-CHAT-R/F</h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="inline-flex items-center px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-all shadow-md">
            <span className="material-symbols-outlined mr-2 text-[20px]">picture_as_pdf</span>
            Descargar PDF
          </button>
        </div>
      </div>

      {/* Bento Grid - Personal Info & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Child & Parent Info Card */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Child Data */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50/50 rounded-bl-full -mr-12 -mt-12 transition-all group-hover:scale-110"></div>
            <div className="flex items-center gap-3 mb-6 relative">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <span className="material-symbols-outlined">child_care</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-800">Datos del Niño/a</h3>
            </div>
            <div className="space-y-4 relative">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Nombre Completo</p>
                  <p className="text-sm font-medium text-slate-900">{child?.nombre || 'Desconocido'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Edad</p>
                  <p className="text-sm font-medium text-slate-900">{child?.meses_edad ? `${child.meses_edad} Meses` : 'No especificada'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Género</p>
                  <p className="text-sm font-medium text-slate-900 capitalize">{child?.sexo || 'No especificado'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Fecha de Nacimiento</p>
                  <p className="text-sm font-medium text-slate-900">{formatDate(child?.fecha_nacimiento)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Parent Data */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50/50 rounded-bl-full -mr-12 -mt-12 transition-all group-hover:scale-110"></div>
            <div className="flex items-center gap-3 mb-6 relative">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <span className="material-symbols-outlined">family_history</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-800">Padre o Tutor</h3>
            </div>
            <div className="space-y-4 relative">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Nombre</p>
                  <p className="text-sm font-medium text-slate-900">{parent?.nombre || 'Desconocido'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Teléfono</p>
                  <p className="text-sm font-medium text-slate-900">{formatPhone(parent?.telefono)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">DPI</p>
                  <p className="text-sm font-medium text-slate-900">{formatDPI(parent?.dpi)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight mb-1">Email</p>
                  <p className="text-sm font-medium text-slate-900 break-all">{parent?.email || 'No especificado'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Test Summary Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800">Resumen de Test</h3>
            <span className={`inline-flex items-center px-3 py-1 text-xs font-bold rounded-full border ${riskInfo.classes}`}>
              <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${riskInfo.dot}`}></span>
              {riskInfo.label}
            </span>
          </div>
          
          <div className="space-y-6">
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-slate-400">event</span>
                <span className="text-sm text-slate-500 font-medium">Fecha Realizado</span>
              </div>
              <span className="text-sm font-semibold text-slate-900">{formatDate(assessment?.conducted_at)}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-slate-400">analytics</span>
                <span className="text-sm text-slate-500 font-medium">Puntaje Total</span>
              </div>
              <span className="text-lg font-bold text-primary">{assessment?.total_score !== null && assessment?.total_score !== undefined ? `${assessment.total_score}/20` : '--/20'}</span>
            </div>
            
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-xs text-slate-500 italic mb-2 font-medium">Interpretación:</p>
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                {riskInfo.interpretation}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Question Results */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">checklist</span>
            <h3 className="text-lg font-bold text-slate-800">Desglose de Respuestas ({detailedResponses.length} Preguntas)</h3>
          </div>
          <div className="text-xs text-slate-400 font-medium">MOSTRANDO DETALLES</div>
        </div>
        
        {hasResponses ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-6 py-4">Pregunta</th>
                  <th className="px-6 py-4 text-center">Respuesta</th>
                  <th className="px-6 py-4 text-center w-48">Estado de Riesgo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {detailedResponses.map((res, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-800">{i + 1}. {res.text}</p>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-semibold text-slate-600">
                        {
                          res.answer === null || res.answer === undefined ? 'No respondida' :
                          (res.answer === 'yes' || res.answer === true || String(res.answer).toLowerCase() === 'si' || String(res.answer).toLowerCase() === 'sí') ? 'Sí' : 
                          (res.answer === 'no' || res.answer === false || String(res.answer).toLowerCase() === 'no') ? 'No' : 
                          'No respondida'
                        }
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {res.is_risk ? (
                        <div className="flex items-center justify-center px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold gap-1 border border-red-100">
                          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                          Riesgo Detectado
                        </div>
                      ) : res.answer !== null ? (
                        <div className="flex items-center justify-center px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold gap-1 border border-emerald-100">
                          <span className="material-symbols-outlined text-[16px]">check_circle</span>
                          Sin Riesgo
                        </div>
                      ) : (
                        <div className="flex items-center justify-center px-3 py-1 bg-slate-50 text-slate-500 rounded-full text-xs font-bold gap-1 border border-slate-200">
                          <span className="material-symbols-outlined text-[16px]">remove</span>
                          S/D
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-12 text-center flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-slate-300 text-5xl mb-3">do_not_disturb_off</span>
            <p className="text-slate-500 font-medium">El desglose de respuestas no se encuentra disponible para este expediente en la base de datos.</p>
          </div>
        )}

        <div className="px-6 py-6 bg-slate-50 border-t border-slate-200">
          <h4 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[18px]">history_edu</span>
            Observaciones Adicionales
          </h4>
          <div className="p-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 leading-relaxed shadow-inner">
            {assessment?.notes ? (
              assessment.notes
            ) : (
              <span className="italic text-slate-400">Sin observaciones registradas para esta evaluación.</span>
            )}
          </div>
        </div>
      </section>
      
      {/* Spacer */}
      <div className="h-8"></div>
    </div>
  );
}
