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

export function createApp({ now = () => new Date() }: { now?: () => Date } = {}) {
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
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: baseTimeZone }).format(now());
    // Step through calendar dates in UTC so local daylight-saving changes cannot skip or repeat a date.
    const date = new Date(`${today}T00:00:00Z`);
    return Array.from({ length: 14 }, () => {
      const day = { date: date.toISOString().slice(0, 10), meetings: [] };
      date.setUTCDate(date.getUTCDate() + 1);
      return day;
    });
  });
  return app;
}
