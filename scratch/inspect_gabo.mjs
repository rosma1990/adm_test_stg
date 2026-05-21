import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key) env[key.trim()] = value.join('=').trim();
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const serviceRoleKey = env['SUPABASE_SERVICE_ROLE_KEY'];

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function run() {
  console.log("Fetching users from Supabase Auth...");
  const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
  if (authError) {
    console.error("Auth error:", authError);
    return;
  }

  const gabo = users.find(u => u.email === 'gabomartinez.1324@gmail.com');
  if (!gabo) {
    console.log("User gabomartinez.1324@gmail.com not found!");
  } else {
    console.log("User details:", JSON.stringify(gabo, null, 2));
  }

  console.log("\nFetching institutions...");
  const { data: insts, error: instError } = await supabase.from('instituciones').select('*');
  if (instError) {
    console.error("Instituciones error:", instError);
  } else {
    console.log("Instituciones:", JSON.stringify(insts, null, 2));
  }
}

run();
