import Fastify from 'fastify';

export function createApp() {
  const app = Fastify();
  const meetingTypes = [
    { id: 'short-session', title: 'Short session', description: 'A short meeting.', durationMinutes: 15 },
    { id: 'long-session', title: 'Long session', description: 'A longer meeting.', durationMinutes: 30 },
  ];
  app.get('/api/health', async () => ({ status: 'ok' }));
  app.get('/api/meeting-types', async () => meetingTypes);
  return app;
}
