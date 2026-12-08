const key = 'muzmesh.campaign.v1';
const campaignKeys = ['source', 'medium', 'campaign', 'content', 'term'] as const;
type Touch = Partial<Record<typeof campaignKeys[number], string>> & { landing: string; referrer?: string };
type Journey = { first: Touch; latest: Touch };
let journey: Journey | undefined;
let placement: string | undefined;

function read<T>(name: string, persistent = false): T | undefined {
  try { return JSON.parse((persistent ? localStorage : sessionStorage).getItem(name) || 'null') ?? undefined; } catch { return undefined; }
}
function save(name: string, value: unknown, persistent = false) {
  try { (persistent ? localStorage : sessionStorage).setItem(name, JSON.stringify(value)); } catch { /* Storage can be disabled. */ }
}
function optedOut() {
  return navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function captureCampaign() {
  if (optedOut()) {
    journey = undefined;
    placement = undefined;
    try { localStorage.removeItem(key); sessionStorage.removeItem(key + '.cta'); } catch { /* Storage unavailable. */ }
    return;
  }
  const url = new URL(location.href);
  const touch: Touch = { landing: url.pathname.slice(0, 200) };
  if (document.referrer) {
    const referring = new URL(document.referrer);
    if (referring.origin !== url.origin) touch.referrer = referring.hostname;
  }
  for (const field of campaignKeys) {
    const value = url.searchParams.get('utm_' + field)?.trim();
    if (value && /^[\p{L}\p{N} _.-]{1,100}$/u.test(value)) touch[field] = value;
  }
  const stored = read<{ journey: Journey; expires: number }>(key, true);
  journey = stored && stored.expires > Date.now() ? stored.journey : undefined;
  if (!journey?.first || !journey.latest) journey = { first: touch, latest: touch };
  else if (touch.referrer || campaignKeys.some(field => touch[field])) journey.latest = touch;
  save(key, { journey, expires: Date.now() + 30 * 86400000 }, true);
}
export function leadAttribution() {
  if (optedOut()) return null;
  if (!journey) captureCampaign();
  return { ...journey, placement: placement ?? read<string>(key + '.cta') };
}
export function analyticsEvent(name: string, fields: Record<string, string>) {
  if (optedOut()) return;
  const queue = (window as Window & { dataLayer?: unknown[] }).dataLayer;
  if (queue) {
    function push(..._args: unknown[]) { queue!.push(arguments); }
    push('event', name, fields);
  }
}
export function trackCampaignClicks() {
  document.addEventListener('click', event => {
    const link = event.target instanceof Element && event.target.closest<HTMLElement>('[data-track="cta_click"][data-location]');
    if (optedOut() || !link || !link.dataset.location) return;
    placement = link.dataset.location;
    save(key + '.cta', placement);
    analyticsEvent('cta_click', { placement });
  });
}


// Only fixed section IDs and controlled labels are sent; never send page text or input values.
export function trackJourney() {
  const allowed = new Set(['hero', 'work', 'kit', 'how', 'guarantees', 'pricing', 'faq', 'book', 'message']);
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target as HTMLElement;
      analyticsEvent('section_view', { section: section.id });
      observer.unobserve(section);
    }
  }, { threshold: 0.01 });
  document.querySelectorAll<HTMLElement>('main section[id], section.v2-hero[id]').forEach(section => {
    if (allowed.has(section.id)) observer.observe(section);
  });
  const milestones = new Set<number>();
  const measureScroll = () => {
    const height = document.documentElement.scrollHeight - window.innerHeight;
    if (height <= 0) return;
    const depth = Math.min(100, Math.round(window.scrollY / height * 100));
    for (const percent of [25, 50, 75]) {
      if (depth >= percent && !milestones.has(percent)) {
        milestones.add(percent);
        analyticsEvent('scroll_milestone', { percent: String(percent) });
      }
    }
  };
  window.addEventListener('scroll', measureScroll, { passive: true });
  document.addEventListener('toggle', event => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open) return;
    const faq = details.closest('#faq');
    if (faq) {
      const index = Array.from(faq.querySelectorAll('details')).indexOf(details);
      analyticsEvent('faq_open', { item: String(index + 1) });
    } else if (details.classList.contains('v2-guard-terms')) {
      analyticsEvent('guarantee_terms_open', {});
    }
  }, true);
}
