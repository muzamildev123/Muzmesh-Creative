// Where "Book a call" goes, and the Cal.com event to show in the on-page
// calendar when the booking link is a Cal.com event page.
export function bookingFor(fromSanity?: string, fallback = '/contact') {
  const booking = fromSanity || import.meta.env.PUBLIC_BOOKING_URL || fallback;
  const url = URL.parse(booking);
  const calPath = url?.protocol === 'https:' && ['cal.com', 'app.cal.com'].includes(url.host)
    ? url.pathname.match(/^\/(team\/)?([\w-]+)\/([\w-]+)\/?$/)
    : null;
  const calEvent: Record<string, string> | undefined = calPath
    ? { [calPath[1] ? 'teamSlug' : 'username']: calPath[2], eventTypeSlug: calPath[3] }
    : undefined;
  return { booking, calEvent, external: /^https?:/.test(booking) };
}
