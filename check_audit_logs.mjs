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

async function checkTable() {
  const { data, error } = await supabase.from('audit_logs').select('*').limit(1);
  if (error) {
    console.log("Error querying audit_logs:", error.message);
  } else {
    console.log("audit_logs table exists. Data:", data);
  }
}
checkTable();
