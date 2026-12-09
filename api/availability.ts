import type { AvailabilityDay, TimeInterval, VisitorAvailability } from '../web/src/sdk/types.gen.ts';

const minute = 60_000;
const quarterHour = 15 * minute;

export function overlaps(first: TimeInterval, second: TimeInterval) {
  return Date.parse(first.start) < Date.parse(second.end) && Date.parse(second.start) < Date.parse(first.end);
}

export function bookingWindow(baseTimeZone: string, now: Date, durationMinutes: number) {
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: baseTimeZone });
  const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: baseTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const today = localDate.format(now);
  const lastDate = new Date(`${today}T00:00:00Z`);
  lastDate.setUTCDate(lastDate.getUTCDate() + 13);
  const last = lastDate.toISOString().slice(0, 10);
  function intervalAt(start: number, date = localDate.format(start)): TimeInterval | undefined {
    if (start < now.getTime() || start % quarterHour !== 0 || date < today || date > last) return;
    const weekday = new Date(date).getUTCDay();
    if (weekday === 0 || weekday === 6) return;
    const [hour, minutes] = localTime.format(start).split(':').map(Number);
    const localMinutes = hour * 60 + minutes;
    if (localMinutes < 9 * 60 || localMinutes + durationMinutes > 18 * 60) return;
    return { start: new Date(start).toISOString(), end: new Date(start + durationMinutes * minute).toISOString() };
  }

  return { localDate, today, last, intervalAt };
}

export function visitorAvailability(
  baseTimeZone: string, now: Date, durationMinutes: number, bookings: TimeInterval[] = [],
): VisitorAvailability {
  const { localDate, today, last, intervalAt } = bookingWindow(baseTimeZone, now, durationMinutes);
  const days = new Map<string, AvailabilityDay>();
  function dayFor(date: string) {
    let day = days.get(date);
    if (!day) {
      day = { date, slots: [], occupied: [] };
      days.set(date, day);
    }
    return day;
  }

  for (const { start, end } of bookings) {
    if (Date.parse(end) <= now.getTime()) continue;
    const date = localDate.format(Date.parse(start));
    if (date >= today && date <= last) dayFor(date).occupied.push({ start, end });
  }
  // Walk real instants so a change of UTC offset within the window is reflected in each slot.
  for (let start = Math.ceil(now.getTime() / quarterHour) * quarterHour; ; start += quarterHour) {
    const date = localDate.format(start);
    if (date > last) break;
    const interval = intervalAt(start, date);
    if (!interval) continue;
    const day = dayFor(date);
    if (!day.occupied.some(booking => overlaps(interval, booking))) day.slots.push(interval);
  }
  for (const day of days.values()) day.occupied.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return { baseTimeZone, days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}
