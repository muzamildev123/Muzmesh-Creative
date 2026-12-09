import { cleanAttribution } from '../_shared/attribution.ts';

Deno.serve(async request => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const secret = Deno.env.get('CAL_WEBHOOK_SECRET');
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret || !url || !key) return new Response(null, { status: 503 });
  const sig = request.headers.get('x-cal-signature-256') || '';
  if (!/^[a-f0-9]{64}$/i.test(sig)) return new Response(null, { status: 403 });
  const raw = await request.arrayBuffer();
  if (raw.byteLength > 131072) return new Response(null, { status: 413 });
  const hmac = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = Uint8Array.from(sig.match(/../g)!, pair => parseInt(pair, 16));
  if (!await crypto.subtle.verify('HMAC', hmac, bytes, raw)) return new Response(null, { status: 403 });
  let event;
  try { event = JSON.parse(new TextDecoder().decode(raw)); } catch { return new Response(null, { status: 400 }); }
  const payload = event?.payload;
  const id = payload?.metadata?.muzmeshLeadId;
  if (event?.triggerEvent !== 'BOOKING_CREATED' || !id) return new Response(null, { status: 204 });
  const person = payload.attendees?.[0];
  if (!person?.email || !person?.name || typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) return new Response(null, { status: 400 });
  let attribution = null;
  try { attribution = cleanAttribution(JSON.parse(payload.metadata.muzmeshCampaign)); } catch { /* Older bookings may have no campaign. */ }
  const write = await fetch(url + '/rest/v1/website_leads', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal,resolution=ignore-duplicates' },
    body: JSON.stringify({ id, source: '/contact', form: 'booking', name: person.name, email: person.email, attribution }),
    signal: AbortSignal.timeout(8000),
  });
  return new Response(null, { status: write.ok ? 204 : 503 });
});
