// Accept only the campaign dimensions used in private reporting.
function cleanTouch(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null;
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== 'string') continue;
    if (key === 'landing' && /^\/[a-z0-9/_-]{0,199}$/i.test(value)) clean[key] = value;
    if (key === 'referrer' && /^[a-z0-9.-]{1,253}$/i.test(value)) clean[key] = value;
    if (['source','medium','campaign','content','term'].includes(key) && /^[\p{L}\p{N} _.-]{1,100}$/u.test(value)) clean[key] = value;
  }
  return clean;
}

export function cleanAttribution(input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  return {
    first: cleanTouch(raw.first),
    latest: cleanTouch(raw.latest),
    placement: typeof raw.placement === 'string' && /^[a-z0-9-]{1,64}$/.test(raw.placement) ? raw.placement : null,
  };
}
