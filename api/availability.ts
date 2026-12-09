import type { AvailabilityDay, VisitorAvailability } from '../web/src/sdk/types.gen.ts';

const minute = 60_000;
const quarterHour = 15 * minute;

export function visitorAvailability(baseTimeZone: string, now: Date, durationMinutes: number): VisitorAvailability {
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: baseTimeZone });
  const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: baseTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const today = localDate.format(now);
  const lastDate = new Date(`${today}T00:00:00Z`);
  lastDate.setUTCDate(lastDate.getUTCDate() + 13);
  const last = lastDate.toISOString().slice(0, 10);
  const days = new Map<string, AvailabilityDay>();
  // Walk real instants so a change of UTC offset within the window is reflected in each slot.
  for (let start = Math.ceil(now.getTime() / quarterHour) * quarterHour; ; start += quarterHour) {
    const date = localDate.format(start);
    if (date > last) break;
    const weekday = new Date(date).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const [hour, minutes] = localTime.format(start).split(':').map(Number);
    const localMinutes = hour * 60 + minutes;
    if (localMinutes < 9 * 60 || localMinutes + durationMinutes > 18 * 60) continue;
    let day = days.get(date);
    if (!day) {
      day = { date, slots: [], occupied: [] };
      days.set(date, day);
    }
    day.slots.push({ start: new Date(start).toISOString(), end: new Date(start + durationMinutes * minute).toISOString() });
  }
  return { baseTimeZone, days: [...days.values()] };
}
