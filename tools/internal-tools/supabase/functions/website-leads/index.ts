import { cleanAttribution } from '../_shared/attribution.ts';
const origins = new Set(['https://muzmeshcreative.com', 'https://www.muzmeshcreative.com']);
const limits = {
  name: 150,
  email: 254,
  company: 150,
  website: 2048,
  industry: 150,
  budget: 100,
  timeline: 150,
  message: 4000,
  building: 500,
} as const;

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  if (!origin || !origins.has(origin)) return new Response(null, { status: 403 });

  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
  };
  const reply = (status: number) => new Response(null, { status, headers });

  if (request.method === 'OPTIONS') return reply(204);
  if (request.method !== 'POST') return reply(405);
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415);

  const maxBytes = 32_768;
  if (Number(request.headers.get('Content-Length')) > maxBytes) return reply(413);
  const body = await request.text();
  if (new TextEncoder().encode(body).length > maxBytes) return reply(413);

  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return reply(400);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400);
  if (data.company_url) return reply(204);

  const { request_id: id, source, needs } = data;
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) return reply(400);
  if (source !== '/contact' && source !== '/#launch-brief') return reply(400);
  if (!Array.isArray(needs) || needs.length > 20 || needs.some((value) => typeof value !== 'string' || value.length > 150)) return reply(400);

  const fields = {} as Record<keyof typeof limits, string | null>;
  for (const key of Object.keys(limits) as Array<keyof typeof limits>) {
    const raw: unknown = data[key];
    if (raw != null && typeof raw !== 'string') return reply(400);
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (value.length > limits[key] || value.includes('\u0000')) return reply(400);
    fields[key] = value || null;
  }

  if (!fields.name || !fields.company || !fields.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return reply(400);
  if (source === '/contact' && (!fields.industry || !fields.budget || !fields.timeline)) return reply(400);

  const attribution = cleanAttribution(data.attribution);
  const form = ['contact', 'launch-brief'].includes(data.form) ? data.form : null;

  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return reply(503);

  try {
    const write = await fetch(url + '/rest/v1/website_leads', {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal,resolution=ignore-duplicates',
      },
      body: JSON.stringify({ id, source, needs, ...fields, attribution, form }),
      signal: AbortSignal.timeout(8000),
    });
    if (write.ok) return reply(204);
    console.error('Website lead insert failed', write.status);
  } catch {
    console.error('Website lead insert request failed');
  }
  return reply(503);
});
