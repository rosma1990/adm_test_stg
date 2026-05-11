import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key) env[key] = value.join('=');
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseKey = env['NEXT_PUBLIC_SUPABASE_ANON_KEY'];
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log('Fetching profiles...');
  const { data, error } = await supabase.from('profiles').select('*').limit(5);
  console.log('profiles:', data, error);
  console.log('Fetching auth_users (usually hidden)...');
  const { data: usersData, error: usersError } = await supabase.from('users').select('*').limit(5);
  console.log('users:', usersData, usersError);
}
run();
