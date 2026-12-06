import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import type { BookingRequest, MeetingType, NewMeetingType } from '../web/src/sdk/types.gen.ts';
import { availability, type ScheduledMeeting } from './calendar.ts';

const textField = { type: 'string', pattern: '\\S' };
const details = { title: textField, description: textField };
const meetingTypeSchema = {
  type: 'object',
  required: ['title', 'description', 'durationMinutes'],
  properties: {
    ...details,
    durationMinutes: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
  },
};
const bookingSchema = {
  type: 'object',
  required: ['title', 'description', 'meetingTypeId', 'start'],
  properties: { ...details, meetingTypeId: textField, start: { type: 'string', format: 'date-time' } },
};

export function createApp(now = Date.now) {
  const app = Fastify({ ajv: { customOptions: { coerceTypes: false } } });
  const types: MeetingType[] = [
    { id: 'short', title: 'Short session', description: 'A quick check-in or a focused question.', durationMinutes: 15 },
    { id: 'long', title: 'Long session', description: 'More time for a deeper discussion.', durationMinutes: 30 },
  ];
  const meetings: ScheduledMeeting[] = [];
  const missingType = { message: 'Meeting type not found.' };

  app.get('/api/health', async () => ({ status: 'ok' }));
  app.get('/api/meeting-types', async () => types);
  app.post<{ Body: NewMeetingType }>('/api/meeting-types', { schema: { body: meetingTypeSchema } }, (request, reply) => {
    const { title, description, durationMinutes } = request.body;
    const type = { id: randomUUID(), title: title.trim(), description: description.trim(), durationMinutes };
    types.push(type);
    return reply.code(201).send(type);
  });

  app.get<{ Params: { id: string } }>('/api/meeting-types/:id/availability', (request, reply) => {
    const type = types.find(({ id }) => id === request.params.id);
    if (!type) return reply.code(404).send(missingType);
    return reply.send(availability(type.durationMinutes, meetings, now()));
  });

  app.post<{ Body: BookingRequest }>('/api/bookings', { schema: { body: bookingSchema } }, (request, reply) => {
    const { meetingTypeId, start, title, description } = request.body;
    const type = types.find(({ id }) => id === meetingTypeId);
    if (!type) return reply.code(404).send(missingType);

    const startMs = Date.parse(start);
    const offered = availability(type.durationMinutes, meetings, now()).some(({ times }) =>
      times.some((time) => !time.occupied && Date.parse(time.start) === startMs),
    );
    if (!offered) return reply.code(409).send({ message: 'This time is unavailable.' });

    meetings.push({
      meetingTypeId, start, startMs, endMs: startMs + type.durationMinutes * 60_000,
      title: title.trim(), description: description.trim(),
    });
    return reply.code(204).send();
  });
  return app;
}
