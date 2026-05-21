import { createClient } from '@/lib/utils/supabase/client';

interface ImageDataResult {
  dataUrl: string;
  width: number;
  height: number;
}

async function getImageDataUrl(url: string): Promise<ImageDataResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas 2d context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      try {
        const dataUrl = canvas.toDataURL('image/png');
        resolve({
          dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (err) => {
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Formats a Date into standard Spanish DD/MM/YYYY format.
 */
function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Sin fecha';
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formats a Time string into HH:MM AM/PM format.
 */
function formatTime(dateString: string | null | undefined): string {
  if (!dateString) return '12:00 PM';
  const date = new Date(dateString);
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
}

interface ParentInfo {
  nombre?: string;
  telefono?: string;
  email?: string;
  dpi?: string;
}

interface ChildInfo {
  nombre?: string;
  fecha_nacimiento?: string;
  sexo?: string;
  meses_edad?: number;
  parents?: ParentInfo | ParentInfo[];
}

interface AssessmentData {
  id: string;
  folio_number?: string;
  conducted_at?: string;
  total_score?: number;
  risk_level?: string;
  notes?: string;
  sede?: string;
  institucion_id?: string;
  children?: ChildInfo | ChildInfo[];
}

/**
 * Fetches assessment data from Supabase and triggers a browser download of a single-page PDF report.
 * @param assessmentId The UUID of the assessment record
 */
export async function downloadAssessmentPDF(assessmentId: string): Promise<void> {
  const supabase = createClient();

  // 1. Fetch full details (assessment, child, parents, institution)
  const { data: assessmentData, error: assessmentError } = await supabase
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
      children (
        id,
        nombre,
        fecha_nacimiento,
        sexo,
        meses_edad,
        parents (
          nombre,
          telefono,
          email,
          dpi
        )
      )
    `)
    .eq('id', assessmentId)
    .single();

  if (assessmentError || !assessmentData) {
    throw new Error(assessmentError?.message || 'Assessment not found');
  }

  const assessment = assessmentData as unknown as AssessmentData;

  // Fetch appointment if any
  const { data: appointment } = await supabase
    .from('appointments')
    .select('scheduled_at, status')
    .eq('assessment_id', assessmentId)
    .maybeSingle();

  // 2. Fetch institution info for name and logo
  let instName = 'Central';
  let instLogoUrl: string | null = null;
  if (assessment.institucion_id) {
    const { data: inst } = await supabase
      .from('instituciones')
      .select('nombre, logo_url')
      .eq('id', assessment.institucion_id)
      .single();
    if (inst) {
      instName = inst.nombre;
      instLogoUrl = inst.logo_url;
    }
  } else if (assessment.sede) {
    instName = assessment.sede;
  }

  // 3. Fetch assessment answers
  const { data: answersData } = await supabase
    .from('assessment_answers')
    .select('question_id, answer, is_risk')
    .eq('assessment_id', assessmentId);

  // 4. Fetch questions metadata
  const { data: questionsData } = await supabase
    .from('mchat_questions')
    .select('*')
    .order('id', { ascending: true });

  // 4b. Fetch critical question IDs from critical_answer table
  const { data: criticalData } = await supabase
    .from('critical_answer')
    .select('id_questions');

  const answers = answersData || [];
  const questions = questionsData || [];

  // Map answers to question list
  const mappedQuestions = questions.map(q => {
    let ans = answers.find(a => a.question_id === q.id);
    if (!ans && answers.length > 0) {
      const idx = questions.indexOf(q);
      if (answers[idx]) ans = answers[idx];
    }
    return {
      id: q.id,
      text: q.question_text || q.text || `Pregunta ${q.id}`,
      answer: ans ? ans.answer : null,
      is_risk: ans ? ans.is_risk : false
    };
  });

  // Set of critical questions dynamically resolved from critical_answer table
  const criticalQuestionIds = criticalData && criticalData.length > 0
    ? new Set(criticalData.map(r => r.id_questions).filter(Boolean))
    : new Set([6, 10, 12, 17, 18, 20, 22, 23, 25]);

  // 5. Try converting institution logo to base64
  let base64Logo: string | null = null;
  let logoWidth = 0;
  let logoHeight = 0;
  if (instLogoUrl) {
    try {
      const imgRes = await getImageDataUrl(instLogoUrl);
      base64Logo = imgRes.dataUrl;
      logoWidth = imgRes.width;
      logoHeight = imgRes.height;
    } catch (err) {
      console.warn('Failed to load institution logo as base64, using fallback text:', err);
    }
  }

  // 6. Dynamically import jsPDF
  const { jsPDF } = await import('jspdf');

  const conductedYear = assessment.conducted_at 
    ? new Date(assessment.conducted_at).getFullYear().toString() 
    : new Date().getFullYear().toString();
  const folioId = assessment.folio_number || 'N/A';
  const formattedFolio = `#NTEST-${conductedYear}-${folioId}`;

  // Letter width is 215.9mm (usable 185.9mm with 15mm margins), height is 279.4mm (usable 249.4mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter'
  });

  // --- DRAW HEADER BANNER (Y: 12 to 38) ---
  doc.setFillColor(49, 46, 129); // Royal Dark Blue #312e81
  doc.roundedRect(15, 12, 186, 26, 3, 3, 'F');

  // Institution title and details
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.text('Reporte de Tamizaje', 20, 22);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(instName, 20, 29);

  // Folio and Metadata on the right
  doc.setFontSize(8.5);
  doc.setFont('Helvetica', 'bold');
  doc.text(`Folio: ${formattedFolio}`, 155, 20, { align: 'right' });
  
  doc.setFont('Helvetica', 'normal');
  doc.text(`Fecha: ${formatDate(assessment.conducted_at)}`, 155, 25, { align: 'right' });
  
  doc.setFont('Helvetica', 'oblique');
  doc.setFontSize(7.5);
  doc.text('Documento confidencial', 155, 30, { align: 'right' });

  // Draw logo image if exists inside the header on the right
  if (base64Logo) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(162, 14, 34, 22, 2, 2, 'F');
      
      let displayWidth = 18;
      let displayHeight = 18;
      
      if (logoWidth > 0 && logoHeight > 0) {
        const aspectRatio = logoWidth / logoHeight;
        const maxW = 30; // Maximum allowed width (34 container width - 4 margin)
        const maxH = 18; // Maximum allowed height (22 container height - 4 margin)
        
        if (aspectRatio > maxW / maxH) {
          // Width limited
          displayWidth = maxW;
          displayHeight = maxW / aspectRatio;
        } else {
          // Height limited
          displayHeight = maxH;
          displayWidth = maxH * aspectRatio;
        }
      }
      
      const xPos = 179 - (displayWidth / 2); // Center horizontally in container (162 + 34/2 = 179)
      const yPos = 25 - (displayHeight / 2); // Center vertically in container (14 + 22/2 = 25)
      
      doc.addImage(base64Logo, 'PNG', xPos, yPos, displayWidth, displayHeight);
    } catch {
      // Empty white fallback
    }
  } else {
    // Elegant fallback block on the right
    doc.setFillColor(253, 224, 71); // Light yellow block matching "LOGO INSTITUCIÓN"
    doc.roundedRect(162, 15, 34, 20, 2, 2, 'F');
    doc.setTextColor(133, 77, 14);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('LOGO', 179, 23, { align: 'center' });
    doc.text('INSTITUCIÓN', 179, 27, { align: 'center' });
  }

  // --- SECTION Helper ---
  const drawSectionHeader = (y: number, title: string) => {
    // Vertical Accent Bar
    doc.setFillColor(59, 130, 246); // #3b82f6
    doc.rect(15, y, 2.5, 4.5, 'F');
    // Text Title
    doc.setTextColor(30, 58, 138); // #1e3a8a
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(title, 19, y + 3.8);
  };

  const child = Array.isArray(assessment.children) ? assessment.children[0] : assessment.children;
  const parent = child && (Array.isArray(child.parents) ? child.parents[0] : child.parents);

  // --- SECTION 1: INFORMACIÓN DEL NIÑO/A EVALUADO (Y: 42 to 62) ---
  drawSectionHeader(40, 'INFORMACIÓN DEL NIÑO/A EVALUADO');
  
  // Outer rectangle for details grid
  doc.setFillColor(248, 250, 252); // #f8fafc bg
  doc.roundedRect(15, 46, 186, 20, 2, 2, 'F');

  // Shaded labels backgrounds (Cols 1 & 2 Labels)
  doc.setFillColor(241, 245, 249); // #f1f5f9 shaded label
  doc.rect(15, 46, 38, 20, 'F');
  doc.rect(108, 46, 38, 20, 'F');

  // Outer border and vertical/horizontal grids
  doc.setDrawColor(226, 232, 240); // #e2e8f0
  doc.setLineWidth(0.25);
  doc.roundedRect(15, 46, 186, 20, 2, 2, 'D');
  doc.line(53, 46, 53, 66);
  doc.line(108, 46, 108, 66);
  doc.line(146, 46, 146, 66);
  doc.line(15, 51, 201, 51);
  doc.line(15, 56, 201, 56);
  doc.line(15, 61, 201, 61);

  // Labels and Values
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105); // Slate
  doc.setFont('Helvetica', 'bold');

  // Col 1 Labels
  doc.text('Nombre completo', 18, 49.5);
  doc.text('Fecha de nacimiento', 18, 54.5);
  doc.text('Edad al momento del test', 18, 59.5);
  doc.text('Sexo', 18, 64.5);

  // Col 2 Labels
  doc.text('Nombre del cuidador', 111, 49.5);
  doc.text('Teléfono', 111, 54.5);
  doc.text('Correo electrónico', 111, 59.5);
  doc.text('DPI', 111, 64.5);

  // Values
  doc.setTextColor(15, 23, 42); // Dark charcoal
  doc.setFont('Helvetica', 'bold');

  // Col 1 Values
  doc.text(child?.nombre || 'No especificado', 56, 49.5);
  doc.text(formatDate(child?.fecha_nacimiento), 56, 54.5);
  doc.text(child?.meses_edad ? `${child.meses_edad} meses` : 'No especificada', 56, 59.5);
  doc.text(child?.sexo ? (child.sexo.charAt(0).toUpperCase() + child.sexo.slice(1)) : 'No especificado', 56, 64.5);

  // Col 2 Values
  doc.text(parent?.nombre || 'No especificado', 149, 49.5);
  doc.text(parent?.telefono || 'No especificado', 149, 54.5);
  doc.text(parent?.email || 'No especificado', 149, 59.5);
  doc.text(parent?.dpi || 'No especificado', 149, 64.5);


  // --- SECTION 2: RESULTADO DEL TAMIZAJE (Y: 69 to 95) ---
  drawSectionHeader(69, 'RESULTADO DEL TAMIZAJE');

  const risk = (assessment.risk_level || 'low').toLowerCase();
  let riskTitle = '';
  let riskDesc = '';
  let riskBg = [236, 253, 245]; // emerald 50
  let riskBorder = [16, 185, 129]; // emerald 500
  let riskText = [6, 95, 70]; // emerald 800
  let dotColor = [16, 185, 129];

  if (risk === 'high' || risk === 'alto') {
    riskTitle = 'Riesgo alto — Se recomienda evaluación clínica urgente';
    riskDesc = 'El puntaje indica indicadores clínicos significativos. Se recomienda atención especializada.';
    riskBg = [254, 242, 242]; // red 50
    riskBorder = [220, 38, 38]; // red 600
    riskText = [153, 27, 27]; // red 800
    dotColor = [220, 38, 38];
  } else if (risk === 'medium' || risk === 'medio') {
    riskTitle = 'Riesgo medio — Se recomienda evaluación y seguimiento';
    riskDesc = 'El puntaje indica riesgo moderado. Se sugiere vigilancia y reevaluación.';
    riskBg = [254, 251, 235]; // yellow 50
    riskBorder = [217, 119, 6]; // yellow 600
    riskText = [133, 77, 14]; // yellow 800
    dotColor = [217, 119, 6];
  } else {
    riskTitle = 'Bajo riesgo — Continuar monitoreo habitual del desarrollo';
    riskDesc = 'El puntaje indica bajo riesgo de TEA. Continuar con el monitoreo regular.';
    riskBg = [236, 253, 245]; // emerald 50
    riskBorder = [16, 185, 129]; // emerald 500
    riskText = [6, 95, 70]; // emerald 800
    dotColor = [16, 185, 129];
  }

  // Result main box
  doc.setFillColor(riskBg[0], riskBg[1], riskBg[2]);
  doc.setDrawColor(riskBorder[0], riskBorder[1], riskBorder[2]);
  doc.setLineWidth(0.35);
  doc.roundedRect(15, 74, 186, 14, 1.5, 1.5, 'FD');

  // Dot Indicator
  doc.setFillColor(dotColor[0], dotColor[1], dotColor[2]);
  doc.circle(21, 81, 1.3, 'F');

  // Text inside Result box
  doc.setTextColor(riskText[0], riskText[1], riskText[2]);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(riskTitle, 25, 79.5);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text(riskDesc, 25, 84);

  // Score badge on the right
  doc.setTextColor(riskText[0], riskText[1], riskText[2]);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(String(assessment.total_score ?? 0), 188, 81, { align: 'right' });
  
  doc.setTextColor(71, 85, 105);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(6);
  doc.text('puntaje', 188, 85, { align: 'right' });

  // Light metadata row under results
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.rect(15, 89, 186, 6, 'FD');
  doc.line(61, 89, 61, 95);
  doc.line(105, 89, 105, 95);
  doc.line(146, 89, 146, 95);

  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  
  const formattedDate = formatDate(assessment.conducted_at);
  const formattedTime = formatTime(assessment.conducted_at);
  let appointmentStr = 'Sí — Pendiente';
  if (appointment && appointment.scheduled_at) {
    appointmentStr = `Sí — ${formatDate(appointment.scheduled_at)}`;
  }

  doc.setFont('Helvetica', 'normal');
  doc.text('Fecha de evaluación', 17, 93.2);
  doc.text('Hora', 63, 93.2);
  doc.text('Consentimiento', 107, 93.2);
  doc.text('Cita solicitada', 148, 93.2);

  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(formattedDate, 41, 93.2);
  doc.text(formattedTime, 71, 93.2);
  doc.text('Sí, aceptado', 126, 93.2);
  doc.text(appointmentStr, 166, 93.2);

  // --- SECTION 3: RESPUESTAS DEL CUESTIONARIO (25 ITEMS) (Y: 98 to 232) ---
  drawSectionHeader(98, 'RESPUESTAS DEL CUESTIONARIO (25 ÍTEMS)');

  const startTableY = 104;
  
  // Table headers
  doc.setFillColor(30, 58, 138); // Dark Indigo
  doc.rect(15, startTableY, 186, 4.5, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('N°', 17, startTableY + 3.2);
  doc.text('Pregunta', 26, startTableY + 3.2);
  doc.text('Respuesta', 164, startTableY + 3.2, { align: 'right' });
  doc.text('Indicador', 195, startTableY + 3.2, { align: 'right' });

  let rowY = startTableY + 4.5;
  const rowHeight = 4.8;

  mappedQuestions.forEach((q, index) => {
    // Alternating backgrounds
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252); // #f8fafc
      doc.rect(15, rowY, 186, rowHeight, 'F');
    }
    
    // Row underline
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.2);
    doc.line(15, rowY + rowHeight, 201, rowY + rowHeight);

    const isCritical = criticalQuestionIds.has(q.id);

    // Number column
    if (isCritical) {
      doc.setTextColor(92, 78, 229); // Purple for critical
      doc.setFont('Helvetica', 'bold');
    } else {
      doc.setTextColor(71, 85, 105); // Slate standard
      doc.setFont('Helvetica', 'normal');
    }
    doc.setFontSize(6.8);
    doc.text(String(q.id), 17, rowY + 3.5);

    // Question text column
    doc.setTextColor(15, 23, 42);
    doc.setFont('Helvetica', 'normal');
    let text = q.text;
    if (text.length > 98) text = text.slice(0, 95) + '...';
    doc.text(text, 26, rowY + 3.5);

    // Answer value (SI/NO) and Indicator
    const respStr = String(q.answer).toLowerCase() === 'no' || q.answer === false ? 'NO' : 'SÍ';
    
    if (q.is_risk) {
      // Risk response - Red bold
      doc.setTextColor(220, 38, 38);
      doc.setFont('Helvetica', 'bold');
      doc.text(respStr, 164, rowY + 3.5, { align: 'right' });

      // Red filled dot
      doc.setFillColor(220, 38, 38);
      doc.circle(181, rowY + 2.4, 0.75, 'F');

      doc.setTextColor(220, 38, 38);
      doc.text('Riesgo', 195, rowY + 3.5, { align: 'right' });
    } else {
      // Typical response - Green bold
      doc.setTextColor(16, 185, 129);
      doc.setFont('Helvetica', 'bold');
      doc.text(respStr, 164, rowY + 3.5, { align: 'right' });

      // Neutral indicator
      doc.setTextColor(148, 163, 184);
      doc.setFont('Helvetica', 'normal');
      doc.text('—', 195, rowY + 3.5, { align: 'right' });
    }

    rowY += rowHeight;
  });

  // Draw table border outline
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.rect(15, startTableY, 186, rowY - startTableY, 'D');

  // --- SECTION 4: FOOTNOTES, OBSERVACIONES & DISCLAIMER (Y: 233 to 272) ---
  // Table legend
  doc.setFillColor(220, 38, 38);
  doc.circle(18, rowY + 3.4, 0.75, 'F');
  
  doc.setFontSize(6.2);
  doc.setTextColor(220, 38, 38);
  doc.setFont('Helvetica', 'bold');
  doc.text('Riesgo', 21, rowY + 4.5);

  doc.setTextColor(100, 116, 139);
  doc.setFont('Helvetica', 'normal');
  doc.text('Respuesta que constituye un indicador de alerta', 29, rowY + 4.5);

  doc.setTextColor(92, 78, 229);
  doc.setFont('Helvetica', 'bold');
  doc.text('N° en morado', 82, rowY + 4.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('Helvetica', 'normal');
  doc.text(' = Pregunta crítica (mayor peso diagnóstico)', 97, rowY + 4.5);

  // Line separator above notes
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(15, rowY + 7, 201, rowY + 7);

  // Observaciones/Notes if any
  doc.setFontSize(6.8);
  doc.setTextColor(71, 85, 105);
  doc.setFont('Helvetica', 'bold');
  doc.text('Observaciones:', 15, rowY + 11.5);
  
  doc.setFont('Helvetica', 'oblique');
  doc.setTextColor(100, 116, 139);
  let noteText = assessment.notes || 'Sin observaciones registradas.';
  if (noteText.length > 210) {
    noteText = noteText.slice(0, 207) + '...';
  }
  doc.text(noteText, 35, rowY + 11.5);

  // Legal / Medical Disclaimer
  doc.setFontSize(5.8);
  doc.setTextColor(148, 163, 184); // #94a3b8
  doc.setFont('Helvetica', 'normal');
  const disclaimer = [
    'Este reporte es un instrumento de tamizaje y no constituye un diagnóstico clínico. Los resultados deben ser interpretados únicamente por un profesional de la salud calificado.',
    'La información contenida en este documento es de carácter estrictamente confidencial y se rige por las políticas de privacidad y protección de datos institucionales.'
  ];

  disclaimer.forEach((line, i) => {
    doc.text(line, 15, rowY + 17.5 + (i * 2.5));
  });

  // 7. Save PDF as requested with the custom name containing the folio code
  const filename = `${formattedFolio}.pdf`;
  doc.save(filename);
}
