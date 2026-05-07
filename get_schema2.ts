import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!);

async function run() {
  const { data: appts, error: errAppts } = await supabase.from('appointments').select('*').limit(1);
  console.log('Appointments sample:', JSON.stringify(appts, null, 2), errAppts);
  
  const { data: assessments, error: errAssessments } = await supabase.from('assessments').select('*, children(*), appointments(*)').limit(1);
  console.log('Assessments sample:', JSON.stringify(assessments, null, 2), errAssessments);
}
run();
