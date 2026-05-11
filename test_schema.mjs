import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const [key, ...value] = line.split('=');
  if (key) env[key] = value.join('=');
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'].trim();
const supabaseKey = env['NEXT_PUBLIC_SUPABASE_ANON_KEY'].trim();

async function run() {
  const res = await fetch(`${supabaseUrl}/rest/v1/?apikey=${supabaseKey}`, {
    headers: { 'apikey': supabaseKey }
  });
  const data = await res.json();
  console.log(Object.keys(data.definitions || {}));
}
run();
