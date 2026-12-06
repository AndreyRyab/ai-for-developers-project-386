import { expect, it } from 'vitest';
import { createApp } from './app.ts';
import type { MeetingType, WorkingDay } from '../web/src/sdk/types.gen.ts';

const monday = '2026-12-07';
const at = (time: string) => `${monday}T${time}:00.000Z`;

it('offers back-to-back starts from each free interval and accepts only one booking per time', async () => {
  const app = createApp(() => Date.parse(at('08:00')));
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const post = (path: string, body: object) => fetch(`${address}/api/${path}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    async function daysFor(id: string): Promise<WorkingDay[]> {
      const response = await fetch(`${address}/api/meeting-types/${id}/availability`);
      expect(response.status).toBe(200);
      return response.json();
    }

    const list = await fetch(`${address}/api/meeting-types`);
    expect(list.status).toBe(200);
    expect((await list.json() as MeetingType[]).map((type) => type.durationMinutes)).toEqual([15, 30]);
    const details = { title: 'Design review', description: 'Review the next release.' };
    const created = await post('meeting-types', { ...details, durationMinutes: 20 });
    expect(created.status).toBe(201);
    const type: MeetingType = await created.json();
    expect(type).toMatchObject({ ...details, durationMinutes: 20 });
    const book = (start: string, meetingTypeId = type.id) => post('bookings', { ...details, meetingTypeId, start });
    const attempts = await Promise.all([book(at('09:00')), book(at('09:00'))]);
    expect(attempts.map((r) => r.status).sort()).toEqual([204, 409]);
    expect(await attempts.find((r) => r.status === 409)?.json()).toHaveProperty('message');

    const days = await daysFor('long');
    expect(days).toHaveLength(10);
    expect(days.at(-1)?.date).toBe('2026-12-18');
    expect(days[0].times.slice(0, 3)).toEqual([
      { start: at('09:00'), occupied: true },
      { start: at('09:20'), occupied: false },
      { start: at('09:50'), occupied: false },
    ]);
    expect(days[0].times.at(-1)?.start).toBe(at('17:20'));
    for (const invalid of [at('09:25'), at('17:50'), '2026-12-12T09:00:00Z', '2026-12-21T09:00:00Z']) {
      expect((await book(invalid, 'long')).status).toBe(409);
    }
    expect((await book(at('09:50'), 'long')).status).toBe(204);
    const [shortDay] = await daysFor(type.id);
    expect(shortDay.times).toContainEqual({ start: at('09:40'), occupied: true });
    expect(shortDay.times).toContainEqual({ start: at('10:20'), occupied: false });
    expect((await book(at('09:20'), 'long')).status).toBe(204);
  } finally {
    await app.close();
  }
});

it('omits past starts and validates meeting details and durations', async () => {
  const app = createApp(() => Date.parse(at('09:07')));
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const response = await fetch(`${address}/api/meeting-types/short/availability`);
    expect(response.status).toBe(200);
    const [today]: WorkingDay[] = await response.json();
    expect(today.times[0]).toEqual({ start: at('09:15'), occupied: false });
    for (const body of [
      { title: 'Empty description', description: ' ', durationMinutes: 20 },
      { title: 'Fraction', description: 'Check', durationMinutes: 1.5 },
      { title: 'Zero', description: 'Check', durationMinutes: 0 },
    ]) {
      const invalid = await fetch(`${address}/api/meeting-types`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      });
      expect(invalid.status).toBe(400);
      expect(await invalid.json()).toHaveProperty('message');
    }
  } finally {
    await app.close();
  }
});
