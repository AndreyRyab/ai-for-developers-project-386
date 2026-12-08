import Fastify from 'fastify';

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
  return app;
}
