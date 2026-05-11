import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key) env[key] = value.join('=');
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'].trim();
const supabaseKey = env['SUPABASE_SERVICE_ROLE_KEY']?.trim() || env['NEXT_PUBLIC_SUPABASE_ANON_KEY'].trim();
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkProfiles() {
  const { data, error } = await supabase.from('profiles').select('*').limit(1);
  if (error) {
    console.log("Error querying profiles:", error.message);
  } else {
    console.log("profiles table exists. Data:", data);
  }
}
checkProfiles();
