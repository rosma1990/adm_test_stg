import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
envFile.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) process.env[key] = value;
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testUpdate() {
  const appointmentId = "642d3c84-ef80-4963-be9d-72a91efa24b3"; // From user's log
  console.log(`Testing update for appointment ${appointmentId}`);
  
  const { data, error } = await supabase
    .from('appointments')
    .update({ notes: 'Test note 2' })
    .eq('id', appointmentId)
    .select();
    
  console.log('Result data:', data);
  console.log('Result error:', error);
}

testUpdate().catch(console.error);
