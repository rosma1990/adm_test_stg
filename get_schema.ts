import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!);

async function run() {
  const { data: appts, error: errAppts } = await supabase.from('appointments').select('*, children(*)').limit(1);
  console.log('Appointments sample:', JSON.stringify(appts, null, 2), errAppts);
}
run();
