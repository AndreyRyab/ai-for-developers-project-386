import { expect, it } from 'vitest';
import type { NewBooking, VisitorAvailability } from '../web/src/sdk/types.gen.ts';
import { createApp } from './app.ts';

const baseTimeZone = 'Europe/Belgrade';
const sample: NewBooking = {
  meetingTypeId: 'long-session', start: '2026-12-07T08:00:00Z',
  title: 'Private design review', description: 'Confidential sketches',
};

function send(address: string, path: string, body: unknown, method = 'POST') {
  return fetch(`${address}/api/${path}`, {
    method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
}

async function withCalendar(run: (address: string, setTime: (utc: string) => void) => Promise<void>) {
  let now = new Date('2026-12-07T07:59:00Z');
  const app = createApp({ now: () => now });
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const owner = await send(address, 'calendar', { deviceTimeZone: baseTimeZone }, 'PUT');
    expect(owner.status).toBe(200);
    expect(await owner.json()).toEqual({ baseTimeZone });
    await run(address, utc => { now = new Date(utc); });
  } finally {
    await app.close();
  }
}

it('confirms a booking for the selected duration and shows its title in the owner schedule', async () => {
  await withCalendar(async address => {
    const response = await send(address, 'bookings', { ...sample, start: '2026-12-07T09:00:00.0000+01:00' });
    const interval = { start: '2026-12-07T08:00:00.000Z', end: '2026-12-07T08:30:00.000Z' };
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ...interval, baseTimeZone });
    const schedule = await fetch(`${address}/api/upcoming-meetings`);
    expect(schedule.status).toBe(200);
    expect((await schedule.json())[0].meetings).toEqual([{ ...interval, title: sample.title }]);
  });
});

it('rejects empty or whitespace booking details and starts outside the local booking rules', async () => {
  await withCalendar(async address => {
    for (const invalid of [
      { title: '' }, { description: '' }, { title: ' \n ' }, { description: '\t ' },
      { start: 'tomorrow' }, { start: '2026-12-07T08:14:00Z' },
      { start: '2026-12-07T08:00:00.0009Z' },
      { start: '2026-12-07T16:45:00Z' }, // 30 minutes would pass 18:00.
      { start: '2026-12-12T08:00:00Z' }, { start: '2026-12-21T08:00:00Z' },
      { start: '2026-12-07' }, { start: '2026-12-07T08:00:00' },
    ]) {
      const response = await send(address, 'bookings', { ...sample, ...invalid });
      expect(response.status, JSON.stringify(invalid)).toBe(400);
      expect(await response.json()).toEqual({ message: expect.any(String) });
    }
    const missing = await send(address, 'bookings', { ...sample, meetingTypeId: 'missing' });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ message: 'Unknown meeting type.' });
  });
});

it('rejects an elapsed start and confirms the alternative exactly at its start', async () => {
  await withCalendar(async (address, setTime) => {
    setTime('2026-12-07T08:00:00.001Z');
    const elapsed = await send(address, 'bookings', sample);
    expect(elapsed.status).toBe(409);
    expect(await elapsed.json()).toEqual({ code: 'start-in-past' });
    setTime('2026-12-07T08:15:00Z');
    const replacement = { start: '2026-12-07T08:15:00.000Z', end: '2026-12-07T08:45:00.000Z' };
    const later = await send(address, 'bookings', { ...sample, start: replacement.start });
    expect(later.status).toBe(201);
    expect(await later.json()).toEqual({ ...replacement, baseTimeZone });
    expect((await availability(address, 'long-session')).days[0].occupied).toEqual([replacement]);
  });
});

async function availability(address: string, meetingTypeId: string): Promise<VisitorAvailability> {
  const response = await fetch(`${address}/api/availability?meetingTypeId=${meetingTypeId}`);
  expect(response.status).toBe(200);
  return response.json();
}

it('reserves only one concurrent overlapping request and leaves the adjacent start free', async () => {
  await withCalendar(async address => {
    const requests = [sample, {
      meetingTypeId: 'short-session', start: '2026-12-07T08:15:00Z',
      title: 'Private interview', description: 'Confidential interview notes',
    }];
    const responses = await Promise.all(requests.map(request => send(address, 'bookings', request)));
    expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
    const winner = responses.find(response => response.status === 201)!;
    const rejected = responses.find(response => response.status === 409)!;
    expect(await rejected.json()).toEqual({ code: 'overlapping-booking' });
    const start = responses[0] === winner ? '2026-12-07T08:00:00.000Z' : '2026-12-07T08:15:00.000Z';
    const end = '2026-12-07T08:30:00.000Z';
    const winningRequest = requests[responses.indexOf(winner)];
    expect(await winner.json()).toEqual({ start, end, baseTimeZone });
    for (const type of ['long-session', 'short-session']) {
      const result = await availability(address, type);
      const monday = result.days[0];
      expect(monday.occupied).toEqual([{ start, end }]);
      expect(monday.slots.some(slot => slot.start === '2026-12-07T08:15:00.000Z')).toBe(false);
      expect(monday.slots.some(slot => slot.start === end)).toBe(true);
      expect(JSON.stringify(result)).not.toContain(winningRequest.title);
      expect(JSON.stringify(result)).not.toContain(winningRequest.description);
    }
    const retry = requests[responses.indexOf(rejected)];
    const adjacentEnd = retry.meetingTypeId === 'short-session' ? '2026-12-07T08:45:00.000Z' : '2026-12-07T09:00:00.000Z';
    const adjacent = await send(address, 'bookings', { ...retry, start: end });
    expect(adjacent.status).toBe(201);
    expect(await adjacent.json()).toEqual({ start: end, end: adjacentEnd, baseTimeZone });
    const schedule = await fetch(`${address}/api/upcoming-meetings`);
    expect(schedule.status).toBe(200);
    expect((await schedule.json())[0].meetings).toEqual([
      { start, end, title: winningRequest.title },
      { start: end, end: adjacentEnd, title: retry.title },
    ]);
  });
});

it('retains a fully booked day and shows its ongoing interval even when no slot fits the selected type', async () => {
  await withCalendar(async (address, setTime) => {
    const fullDay = await send(address, 'meeting-types', {
      title: 'Full working day', description: 'All-day planning', durationMinutes: 540,
    });
    expect(fullDay.status).toBe(201);
    const { id } = await fullDay.json();
    const booked = await send(address, 'bookings', { ...sample, meetingTypeId: id });
    const interval = { start: '2026-12-07T08:00:00.000Z', end: '2026-12-07T17:00:00.000Z' };
    expect(booked.status).toBe(201);
    expect(await booked.json()).toEqual({ ...interval, baseTimeZone });
    const day = { date: '2026-12-07', slots: [], occupied: [interval] };
    expect((await availability(address, 'short-session')).days[0]).toEqual(day);

    setTime('2026-12-07T14:14:00Z');
    const tooLong = await send(address, 'meeting-types', {
      title: 'Offsite', description: 'Offsite session', durationMinutes: 600,
    });
    expect(tooLong.status).toBe(201);
    const tooLongId = (await tooLong.json()).id;
    expect((await availability(address, tooLongId)).days).toEqual([day]);
    const schedule = await fetch(`${address}/api/upcoming-meetings`);
    expect(schedule.status).toBe(200);
    expect((await schedule.json())[0].meetings).toEqual([]);
    setTime(interval.end);
    expect((await availability(address, tooLongId)).days).toEqual([]);
  });
});
