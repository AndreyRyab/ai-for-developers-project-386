import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import type { MeetingTypeValidationErrors, NewMeetingType } from '../web/src/sdk/types.gen.ts';

function isIanaTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || /^[+-]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function createApp() {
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
