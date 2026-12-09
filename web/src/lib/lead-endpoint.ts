const productionOrigins = new Set(['https://muzmeshcreative.com', 'https://www.muzmeshcreative.com']);
const productionEndpoint = 'https://dtiyedkpbjqbdpntithx.supabase.co/functions/v1/website-leads';

export function leadEndpoint(origin: string) {
  return import.meta.env.PUBLIC_LEAD_ENDPOINT || (productionOrigins.has(origin) ? productionEndpoint : undefined);
}
