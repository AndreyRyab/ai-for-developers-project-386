import { expect, it } from 'vitest';
import { createApp } from './app.ts';

it('starts the app and answers the health check', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const response = await fetch(`${address}/api/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  } finally {
    await app.close();
  }
});

it('lists the two default meeting types on a fresh calendar', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const response = await fetch(`${address}/api/meeting-types`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      { id: expect.any(String), title: 'Short session', description: expect.stringMatching(/\S/), durationMinutes: 15 },
      { id: expect.any(String), title: 'Long session', description: expect.stringMatching(/\S/), durationMinutes: 30 },
    ]);
  } finally {
    await app.close();
  }
});
