require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function run() {
  const { data, error } = await supabase.from('profiles').select('*').limit(5);
  console.log('profiles:', data, error);
  const { data: usersData, error: usersError } = await supabase.from('users').select('*').limit(5);
  console.log('users:', usersData, usersError);
}
run();
