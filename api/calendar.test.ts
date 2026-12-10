import { expect, it } from 'vitest';
import { createApp } from './app.ts';

it('keeps the first owner device time zone when the owner visits from London', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    for (const deviceTimeZone of ['Europe/Belgrade', 'Europe/London']) {
      const response = await fetch(`${address}/api/calendar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceTimeZone }),
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ baseTimeZone: 'Europe/Belgrade' });
    }
  } finally {
    await app.close();
  }
});

it('rejects invalid device zones and still lets the first valid visit establish the calendar', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const initialize = (deviceTimeZone: unknown) => fetch(`${address}/api/calendar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceTimeZone }),
    });
    for (const invalidZone of ['Europe/Missing', '+01:00', undefined, 123]) {
      const response = await initialize(invalidZone);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ message: 'Unknown device time zone.' });
    }
    const response = await initialize('Asia/Tokyo');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ baseTimeZone: 'Asia/Tokyo' });
  } finally {
    await app.close();
  }
});

it('opens a calendar with a configured time zone to visitors before the owner’s first visit', async () => {
  const app = createApp({ baseTimeZone: 'Europe/Belgrade' });
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const availability = await fetch(`${address}/api/availability?meetingTypeId=short-session`);
    expect(availability.status).toBe(200);
    expect(await availability.json()).toMatchObject({ baseTimeZone: 'Europe/Belgrade' });

    const visit = await fetch(`${address}/api/calendar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceTimeZone: 'Asia/Tokyo' }),
    });
    expect(visit.status).toBe(200);
    expect(await visit.json()).toEqual({ baseTimeZone: 'Europe/Belgrade' });
  } finally {
    await app.close();
  }
});

it('refuses to start with an unknown configured time zone', () => {
  expect(() => createApp({ baseTimeZone: 'Europe/Missing' })).toThrow('Unknown calendar time zone: Europe/Missing');
});
