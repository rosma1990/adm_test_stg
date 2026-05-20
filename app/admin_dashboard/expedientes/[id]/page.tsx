import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { notFound } from 'next/navigation';
import { normalizeRole } from '@/lib/roles';
import ExpedienteDetailClient from './ExpedienteDetailClient';
import { logSecurityEvent } from '@/lib/utils/auditLogger';

export default async function ExpedienteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params;
  const assessmentId = resolvedParams.id;
  
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch the assessment, child and parent
  const { data: assessment, error: assessmentError } = await supabase
    .from('assessments')
    .select(`
      id,
      folio_number,
      conducted_at,
      total_score,
      risk_level,
      notes,
      sede,
      institucion_id,
      created_at,
      children (
        id,
        nombre,
        fecha_nacimiento,
        sexo,
        meses_edad,
        parents (
          id,
          nombre,
          telefono,
          email,
          dpi
        )
      )
    `)
    .eq('id', assessmentId)
    .single();

  if (assessmentError || !assessment) {
    console.error("Error fetching assessment details:", assessmentError);
    notFound();
  }

  // Resolve Sede / Institution ID if not superadmin and validate access
  const userMetadata = user?.user_metadata || {};
  const userRole = normalizeRole(userMetadata.role);
  if (userRole !== 'superadmin' && userMetadata.sede) {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userMetadata.sede);
    let instQuery = supabase.from('instituciones').select('id').eq('activa', true);
    if (isUUID) {
      instQuery = instQuery.eq('id', userMetadata.sede);
    } else {
      instQuery = instQuery.eq('nombre', userMetadata.sede);
    }
    const { data: inst } = await instQuery.maybeSingle();
    if (inst && assessment.institucion_id !== inst.id) {
      if (user) {
        await logSecurityEvent({
          userName: user.user_metadata?.full_name || user.email || 'Desconocido',
          userRole: user.user_metadata?.role || 'Admin',
          action: 'Acceso No Autorizado',
          module: 'Expedientes',
          details: `Intento de acceso no autorizado al expediente ${assessment.folio_number || assessmentId}`,
          status: 'Fallido'
        });
      }
      notFound();
    }
  }

  // Fetch the answers if any
  const { data: answersData, error: answersError } = await supabase
    .from('assessment_answers')
    .select('id, question_id, answer, is_risk')
    .eq('assessment_id', assessmentId);

  // If questions are available in mchat_questions, fetch them
  const { data: questionsData, error: questionsError } = await supabase
    .from('mchat_questions')
    .select('*')
    .order('id', { ascending: true });

  const answers = answersData || [];
  const questions = questionsData || [];

  if (user) {
    await logSecurityEvent({
      userName: user.user_metadata?.full_name || user.email || 'Desconocido',
      userRole: user.user_metadata?.role || 'Admin',
      action: 'Acceso a Expediente Sensible',
      module: 'Expedientes',
      details: `Visualizó resultados completos del paciente ${assessment.folio_number || assessmentId}`,
      status: 'Éxito'
    });
  }

  return (
    <ExpedienteDetailClient 
      assessment={assessment} 
      answers={answers} 
      questions={questions} 
    />
  );
}
