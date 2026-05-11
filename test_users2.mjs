import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key) env[key] = value.join('=');
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'].trim();
const supabaseKey = env['NEXT_PUBLIC_SUPABASE_ANON_KEY'].trim();
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTable(name) {
  const { data, error } = await supabase.from(name).select('*').limit(1);
  if (!error) console.log(`Table ${name} exists!`);
}

async function run() {
  await checkTable('appointments');
  await checkTable('profiles');
  await checkTable('users');
  await checkTable('admin_users');
  await checkTable('staff');
  await checkTable('personnel');
  await checkTable('empleados');
}
run();
