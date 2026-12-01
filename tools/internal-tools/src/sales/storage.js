export const storageKey = 'muzmesh-sales-demo-v1'

const demoLeads = [
  { name: 'Alder Field Studio', domain: 'alder-field', rel: 'Past client', next: 'Ask how they qualify enquiries for the spring launch.', context: 'This fictional studio is preparing a spring launch. It wants to collect the right information from each enquiry without making the form longer. The next conversation should confirm who reviews submissions and when they follow up.' },
  { name: 'Brookline Works', domain: 'brookline-works', rel: 'Past client', next: 'Check when they plan to publish the new studio site.' },
  { name: 'Common Thread Lab', domain: 'common-thread', rel: 'Past client', next: 'Ask which part of the booking process needs attention first.' },
  { name: 'Dawnline Design', domain: 'dawnline-design', rel: 'Current project', next: 'Review the launch checklist together.' },
  { name: 'Elm Harbor Press', domain: 'elm-harbor', next: 'Find the person who manages subscriptions.' },
  { name: 'Fable Yard', domain: 'fable-yard', next: 'Confirm the audience for the new product page.' },
  { name: 'Glass Fern Workshop', domain: 'glass-fern', next: 'Review the project catalogue.' },
  { name: 'Hilltop Paper Co.', domain: 'hilltop-paper', next: 'Ask about their upcoming edition.' },
  { name: 'Ink Grove', domain: 'ink-grove', next: 'Check how they handle sample requests.' },
].map(({ name, domain, rel, next, context }, index) => ({
  id: `demo-${index + 1}`,
  name,
  site: `https://${domain}.example`,
  email: index < 3 ? `hello@${domain}.example` : '',
  social: '',
  status: 'To contact',
  type: rel ? 'Potential lead' : 'Possible lead',
  rel: rel || 'No prior client work',
  context: context || 'Fictional prospect for reviewing the sales workspace.',
  next,
  notes: '',
  last: '',
  follow: '',
  pick: false,
  ans: {},
  draft: index < 3 ? {
    subject: `A question for ${name}`,
    body: `Hi ${name} team,\n\nCould we find fifteen minutes to talk about your plans for the site? I’d like to hear what you’re working on and see where we can help.\n\nThanks,\nMuzMesh Creative`,
  } : undefined,
}))

export function readLeads() {
  const saved = localStorage.getItem(storageKey)
  const leads = saved === null ? demoLeads : JSON.parse(saved)
  if (!Array.isArray(leads)) throw new Error('The saved leads are invalid.')
  return leads
}

export function writeLeads(leads) {
  localStorage.setItem(storageKey, JSON.stringify(leads))
}
