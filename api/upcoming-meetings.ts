import type { ScheduleDay, UpcomingMeeting } from '../web/src/sdk/types.gen.ts';

export function upcomingMeetings(baseTimeZone: string, currentTime: Date, bookings: UpcomingMeeting[]): ScheduleDay[] {
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: baseTimeZone });
  const today = localDate.format(currentTime);
  // Step through calendar dates in UTC so local daylight-saving changes cannot skip or repeat a date.
  const date = new Date(`${today}T00:00:00Z`);
  const days = Array.from({ length: 14 }, (): ScheduleDay => {
    const day = { date: date.toISOString().slice(0, 10), meetings: [] };
    date.setUTCDate(date.getUTCDate() + 1);
    return day;
  });
  const byDate = new Map(days.map(day => [day.date, day]));
  for (const { title, start, end } of bookings) {
    const instant = new Date(start);
    if (instant > currentTime) {
      byDate.get(localDate.format(instant))?.meetings.push({ title, start, end });
    }
  }
  for (const day of days) {
    day.meetings.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }
  return days;
}
