import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import type { NewBooking, NewMeetingType, UpcomingMeeting } from '../web/src/sdk/types.gen.ts';
import { validateMeetingDetails, validateMeetingType } from '../shared/meeting-type.ts';
import { overlaps, visitorAvailability } from './availability.ts';
import { upcomingMeetings } from './upcoming-meetings.ts';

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
  bookings?: (UpcomingMeeting & Partial<Pick<NewBooking, 'description' | 'meetingTypeId'>>)[];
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
  app.get<{ Querystring: { meetingTypeId: string } }>('/api/availability', async (request, reply) => {
    if (!baseTimeZone) return reply.code(409).send({ message: 'This calendar isn’t ready for bookings yet.' });
    const meetingType = meetingTypes.find(type => type.id === request.query.meetingTypeId);
    if (!meetingType) return reply.code(404).send({ message: 'Unknown meeting type.' });
    return visitorAvailability(baseTimeZone, now(), meetingType.durationMinutes, bookings);
  });
  app.post<{ Body: NewBooking }>('/api/bookings', {
    attachValidation: true,
    schema: { body: { type: 'object', required: ['start'], properties: { start: { type: 'string', format: 'date-time' } } } },
  }, async (request, reply) => {
    if (!baseTimeZone) return reply.code(409).send({ code: 'calendar-not-ready' });
    const meetingType = meetingTypes.find(type => type.id === request.body?.meetingTypeId);
    if (!meetingType) return reply.code(404).send({ message: 'Unknown meeting type.' });
    const { start, title, description } = request.body;
    const errors = validateMeetingDetails(request.body);
    if (errors.title || errors.description) return reply.code(400).send({ message: errors.title ?? errors.description });
    const currentTime = now();
    const instant = Date.parse(start);
    if (request.validationError || !Number.isFinite(instant)) return reply.code(400).send({ message: 'Invalid start time.' });
    if (instant < currentTime.getTime()) return reply.code(409).send({ code: 'start-in-past' });
    const startIso = new Date(instant).toISOString();
    const availability = visitorAvailability(baseTimeZone, currentTime, meetingType.durationMinutes);
    const interval = availability.days.flatMap(day => day.slots).find(slot => slot.start === startIso);
    if (!interval) return reply.code(400).send({ message: 'Choose a start within the bookable times.' });
    // Check and insert together, with no await between them, on the shared in-memory calendar.
    if (bookings.some(booking => overlaps(interval, booking))) return reply.code(409).send({ code: 'overlapping-booking' });
    bookings.push({ ...interval, title, description, meetingTypeId: meetingType.id });
    return reply.code(201).send({ ...interval, baseTimeZone });
  });
  app.get('/api/meeting-types', async () => meetingTypes);
  app.get('/api/upcoming-meetings', async (_request, reply) => {
    if (!baseTimeZone) {
      return reply.code(409).send({ message: 'Initialize the calendar before viewing upcoming meetings.' });
    }
    return upcomingMeetings(baseTimeZone, now(), bookings);
  });
  app.post<{ Body: NewMeetingType }>('/api/meeting-types', async (request, reply) => {
    const errors = validateMeetingType(request.body);
    if (Object.keys(errors).length) return reply.code(400).send(errors);
    const { title, description, durationMinutes } = request.body;
    const meetingType = { id: randomUUID(), title, description, durationMinutes };
    meetingTypes.push(meetingType);
    return reply.code(201).send(meetingType);
  });
  return app;
}
