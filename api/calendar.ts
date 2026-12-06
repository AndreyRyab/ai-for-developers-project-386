import type { BookingRequest, StartTime, WorkingDay } from '../web/src/sdk/types.gen.ts';

const minute = 60_000;
const day = 24 * 60 * minute;

export type ScheduledMeeting = BookingRequest & { startMs: number; endMs: number };

export function availability(durationMinutes: number, meetings: ScheduledMeeting[], now: number): WorkingDay[] {
  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  const days: WorkingDay[] = [];
  const duration = durationMinutes * minute;
  const upcoming = meetings
    .filter((meeting) => meeting.endMs > today.getTime())
    .sort((a, b) => a.startMs - b.startMs);

  for (let offset = 0; offset < 14; offset++) {
    const midnight = today.getTime() + offset * day;
    const date = new Date(midnight);
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;

    const close = midnight + 18 * 60 * minute;
    const times: StartTime[] = [];
    let cursor = midnight + 9 * 60 * minute;

    // Each free interval starts a new sequence. A booking's exact end
    // becomes the anchor even when meeting types have different lengths.
    function addStarts(until: number, occupied: boolean) {
      for (let start = cursor; start < until && start + duration <= close; start += duration) {
        if (start >= now) {
          times.push({
            start: new Date(start).toISOString(),
            occupied: occupied || start + duration > until,
          });
        }
      }
    }

    for (const meeting of upcoming) {
      if (meeting.startMs < midnight || meeting.startMs >= close) continue;
      addStarts(meeting.startMs, false);
      cursor = meeting.startMs;
      addStarts(meeting.endMs, true);
      cursor = meeting.endMs;
    }
    addStarts(close, false);
    days.push({ date: date.toISOString().slice(0, 10), times });
  }
  return days;
}
