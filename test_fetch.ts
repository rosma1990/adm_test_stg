import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const adminAuthClient = createClient(supabaseUrl, supabaseServiceKey).auth.admin;

async function run() {
  const { data, error } = await adminAuthClient.listUsers();
  console.log("Users fetched:", data?.users?.length, error);
}

run();
