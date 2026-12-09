import { expect, it } from 'vitest';
import type { MeetingType, VisitorAvailability } from '../web/src/sdk/types.gen.ts';
import { createApp } from './app.ts';

it('returns quarter-hour starts whose full meeting type duration fits before closing', async () => {
  const app = createApp({ now: () => new Date('2026-12-07T16:30:00Z') });
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const headers = { 'content-type': 'application/json' };
    const initialized = await fetch(`${address}/api/calendar`, {
      method: 'PUT', headers, body: JSON.stringify({ deviceTimeZone: 'Europe/Belgrade' }),
    });
    expect(initialized.status).toBe(200);
    expect(await initialized.json()).toEqual({ baseTimeZone: 'Europe/Belgrade' });
    const createType = async (title: string, durationMinutes: number) => {
      const response = await fetch(`${address}/api/meeting-types`, {
        method: 'POST', headers, body: JSON.stringify({ title, description: title, durationMinutes }),
      });
      expect(response.status).toBe(201);
      const type: MeetingType = await response.json();
      expect(type).toEqual({ id: expect.any(String), title, description: title, durationMinutes });
      return type.id;
    };
    const days = async (meetingTypeId: string) => {
      const response = await fetch(`${address}/api/availability?meetingTypeId=${meetingTypeId}`);
      expect(response.status).toBe(200);
      const availability: VisitorAvailability = await response.json();
      expect(availability.baseTimeZone).toBe('Europe/Belgrade');
      return availability.days;
    };
    const short = await days('short-session');
    expect(short[0].slots).toEqual([
      { start: '2026-12-07T16:30:00.000Z', end: '2026-12-07T16:45:00.000Z' },
      { start: '2026-12-07T16:45:00.000Z', end: '2026-12-07T17:00:00.000Z' },
    ]);
    const long = await days('long-session');
    expect(long[0].slots).toEqual([{ start: '2026-12-07T16:30:00.000Z', end: '2026-12-07T17:00:00.000Z' }]);
    const review = await days(await createType('Portfolio review', 20));
    expect(review[0].slots).toEqual([{ start: '2026-12-07T16:30:00.000Z', end: '2026-12-07T16:50:00.000Z' }]);
    expect(await days(await createType('Workshop', 541))).toEqual([]);
  } finally {
    await app.close();
  }
});
