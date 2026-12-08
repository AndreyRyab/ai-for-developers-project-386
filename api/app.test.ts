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

it('creates a 20-minute meeting type and lists its saved details', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const url = `${address}/api/meeting-types`;
    const details = { title: 'Portfolio review', description: 'Review a design portfolio', durationMinutes: 20 };
    const created = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(details),
    });
    expect(created.status).toBe(201);
    const saved = await created.json();
    expect(saved).toEqual({ ...details, id: expect.stringMatching(/\S/) });

    const list = await fetch(url);
    expect(list.status).toBe(200);
    expect(await list.json()).toEqual([expect.anything(), expect.anything(), saved]);
  } finally {
    await app.close();
  }
});

it('reports each invalid meeting type field and saves only valid submissions', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const url = `${address}/api/meeting-types`;
    const message = expect.stringMatching(/\S/);
    const valid = { title: 'Review', description: 'Review a design', durationMinutes: 20 };
    for (const [body, errors] of [
      [{ ...valid, title: '   ', durationMinutes: 0 }, { title: message, durationMinutes: message }],
      [{ ...valid, description: '', durationMinutes: 1.5 }, { description: message, durationMinutes: message }],
      [{ ...valid, title: 17, durationMinutes: '15' }, { title: message, durationMinutes: message }],
      [null, { title: message, description: message, durationMinutes: message }],
    ]) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual(errors);
    }
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(await response.json()).toHaveLength(2);
  } finally {
    await app.close();
  }
});
