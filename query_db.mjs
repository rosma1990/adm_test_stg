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

async function run() {
  const tables = ['mchat_responses', 'assessment_answers', 'assessment_responses', 'answers'];
  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*').limit(1);
    if (!error) {
      console.log(`Found table: ${table}`);
      if (data && data.length > 0) {
        console.log(Object.keys(data[0]));
      } else {
        console.log('Empty table');
      }
    }
  }
}
run();
