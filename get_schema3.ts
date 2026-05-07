import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!);

async function run() {
  const { data: parents, error: errParents } = await supabase.from('parents').select('*').limit(1);
  console.log('Parents sample:', JSON.stringify(parents, null, 2), errParents);
}
run();
