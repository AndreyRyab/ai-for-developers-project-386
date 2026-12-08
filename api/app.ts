import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import type { MeetingTypeValidationErrors, NewMeetingType, ScheduleDay, UpcomingMeeting } from '../web/src/sdk/types.gen.ts';

function isIanaTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || /^[+-]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

interface CalendarOptions {
  now?: () => Date;
  bookings?: UpcomingMeeting[];
}

export function createApp({ now = () => new Date(), bookings = [] }: CalendarOptions = {}) {
  const app = Fastify();
  let baseTimeZone: string | undefined;
  const meetingTypes = [
    { id: 'short-session', title: 'Short session', description: 'A short meeting.', durationMinutes: 15 },
    { id: 'long-session', title: 'Long session', description: 'A longer meeting.', durationMinutes: 30 },
  ];
  app.get('/api/health', async () => ({ status: 'ok' }));
  app.put<{ Body: { deviceTimeZone?: unknown } | null }>('/api/calendar', async (request, reply) => {
    const deviceTimeZone = request.body?.deviceTimeZone;
    if (!isIanaTimeZone(deviceTimeZone)) {
      return reply.code(400).send({ message: 'Unknown device time zone.' });
    }
    baseTimeZone ??= deviceTimeZone;
    return { baseTimeZone };
  });
  app.get('/api/meeting-types', async () => meetingTypes);
  app.get('/api/upcoming-meetings', async (_request, reply) => {
    if (!baseTimeZone) {
      return reply.code(409).send({ message: 'Initialize the calendar before viewing upcoming meetings.' });
    }
    const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: baseTimeZone });
    const currentTime = now();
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
  });
  app.post<{ Body: NewMeetingType }>('/api/meeting-types', async (request, reply) => {
    const { title, description, durationMinutes } = request.body ?? {};
    const errors: MeetingTypeValidationErrors = {};
    if (typeof title !== 'string' || !title.trim()) errors.title = 'Enter a title.';
    if (typeof description !== 'string' || !description.trim()) errors.description = 'Enter a description.';
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      errors.durationMinutes = 'Enter a positive whole number of minutes.';
    }
    if (Object.keys(errors).length) return reply.code(400).send(errors);
    const meetingType = { id: randomUUID(), title, description, durationMinutes };
    meetingTypes.push(meetingType);
    return reply.code(201).send(meetingType);
  });
  return app;
}
