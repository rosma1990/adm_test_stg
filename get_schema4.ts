import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!);

async function run() {
  const { data: appts, error } = await supabase.from('appointments').select(`
    id,
    appointment_datetime,
    status,
    notes,
    assessments (
      id,
      folio_number,
      children (
        id,
        nombre,
        parents (
          id,
          nombre
        )
      )
    )
  `).limit(5);
  console.log('Deep query sample:', JSON.stringify(appts, null, 2), error);
}
run();
