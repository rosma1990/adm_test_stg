const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase.rpc('get_schema');
  // if rpc fails, let's try just getting from appointments table
  const { data: appts, error: errAppts } = await supabase.from('appointments').select('*').limit(1);
  console.log('Appointments sample:', appts, errAppts);
}
run();
