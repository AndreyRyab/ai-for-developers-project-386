import { expect, it } from 'vitest';
import type { VisitorAvailability } from '../web/src/sdk/types.gen.ts';
import { createApp } from './app.ts';

it('keeps visitor availability unavailable until the owner establishes the base time zone', async () => {
  const app = createApp();
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const response = await fetch(`${address}/api/availability?meetingTypeId=short-session`);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ message: 'This calendar isn’t ready for bookings yet.' });

    const owner = await fetch(`${address}/api/calendar`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deviceTimeZone: 'Asia/Tokyo' }),
    });
    expect(owner.status).toBe(200);
    expect(await owner.json()).toEqual({ baseTimeZone: 'Asia/Tokyo' });
  } finally {
    await app.close();
  }
});

it('offers quarter-hour Short session starts through the fourteenth local date and omits weekends', async () => {
  let now = new Date('2026-12-08T11:45:00Z'); // Tuesday 17:30 in Kathmandu
  const app = createApp({ now: () => now });
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const owner = await fetch(`${address}/api/calendar`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deviceTimeZone: 'Asia/Kathmandu' }),
    });
    expect(owner.status).toBe(200);
    expect(await owner.json()).toEqual({ baseTimeZone: 'Asia/Kathmandu' });
    const url = `${address}/api/availability?meetingTypeId=short-session`;
    const response = await fetch(url);
    expect(response.status).toBe(200);
    const availability: VisitorAvailability = await response.json();
    expect(availability.baseTimeZone).toBe('Asia/Kathmandu');
    expect(availability.days.map(day => day.date)).toEqual([
      '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
      '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21',
    ]);
    expect(availability.days[0].slots).toEqual([
      { start: '2026-12-08T11:45:00.000Z', end: '2026-12-08T12:00:00.000Z' },
      { start: '2026-12-08T12:00:00.000Z', end: '2026-12-08T12:15:00.000Z' },
    ]);
    const monday = availability.days.at(-1)!;
    expect(monday.occupied).toEqual([]);
    expect(monday.slots).toHaveLength(36);
    expect(monday.slots[0].start).toBe('2026-12-21T03:15:00.000Z');
    expect(monday.slots.at(-1)?.start).toBe('2026-12-21T12:00:00.000Z');

    now = new Date('2026-12-08T12:00:00.001Z');
    const later = await fetch(url);
    expect(later.status).toBe(200);
    expect((await later.json()).days[0].date).toBe('2026-12-09');
  } finally {
    await app.close();
  }
});
