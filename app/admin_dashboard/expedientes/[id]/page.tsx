import React from 'react';
import { createClient } from '@/lib/utils/supabase/server';
import { notFound } from 'next/navigation';
import ExpedienteDetailClient from './ExpedienteDetailClient';

export default async function ExpedienteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params;
  const assessmentId = resolvedParams.id;
  
  const supabase = await createClient();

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

  return (
    <ExpedienteDetailClient 
      assessment={assessment} 
      answers={answers} 
      questions={questions} 
    />
  );
}
