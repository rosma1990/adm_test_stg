require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function test() {
  const { count, error } = await supabase.from('assessments').select('*', { count: 'exact', head: true });
  console.log('Anon count:', count, error);
}
test();
