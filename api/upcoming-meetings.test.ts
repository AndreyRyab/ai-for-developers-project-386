import { expect, it } from 'vitest';
import { createApp } from './app.ts';

it('lists all fourteen dates starting today in the base time zone for a fresh calendar', async () => {
  const app = createApp({ now: () => new Date('2026-12-06T23:30:00Z') });
  try {
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const initialized = await fetch(`${address}/api/calendar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceTimeZone: 'Europe/Belgrade' }),
    });
    expect(initialized.status).toBe(200);
    expect(await initialized.json()).toEqual({ baseTimeZone: 'Europe/Belgrade' });
    const response = await fetch(`${address}/api/upcoming-meetings`);
    expect(response.status).toBe(200);
    const dates = ['07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'];
    expect(await response.json()).toEqual(dates.map(day => ({ date: `2026-12-${day}`, meetings: [] })));
  } finally {
    await app.close();
  }
});
