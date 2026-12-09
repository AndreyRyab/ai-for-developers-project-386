import { expect, it } from 'vitest';
import { createApp } from '../../../api/app.ts';
import { openOwnerPage, withCalendarBrowser } from '../../../tests/browser.ts';

it('shows meeting types and fourteen empty Belgrade dates even when the owner returns from London', async () => {
  const instant = new Date('2026-12-06T23:30:00Z');
  await withCalendarBrowser(createApp({ now: () => instant }), async (browser, home) => {
    for (const timezoneId of ['Europe/Belgrade', 'Europe/London']) {
      const page = await browser.newPage({ timezoneId });
      await page.clock.setFixedTime(instant);
      await openOwnerPage(page, home);

      const types = page.getByRole('region', { name: 'Meeting types' });
      for (const name of ['Short session', 'Long session']) {
        await expect.poll(() => types.getByText(name, { exact: true }).isVisible()).toBe(true);
      }
      const schedule = page.getByRole('region', { name: 'Upcoming meetings' });
      const headings = schedule.getByRole('heading', { level: 3 });
      const dates = [
        'Monday, December 7', 'Tuesday, December 8', 'Wednesday, December 9', 'Thursday, December 10',
        'Friday, December 11', 'Saturday, December 12', 'Sunday, December 13', 'Monday, December 14',
        'Tuesday, December 15', 'Wednesday, December 16', 'Thursday, December 17', 'Friday, December 18',
        'Saturday, December 19', 'Sunday, December 20',
      ];
      await expect.poll(() => headings.allTextContents()).toEqual(dates);
      for (const heading of await headings.all()) expect(await heading.isVisible()).toBe(true);
      const emptyMessage = page.getByText('No upcoming meetings so far', { exact: true });
      expect(await emptyMessage.count()).toBe(1);
      expect(await emptyMessage.isVisible()).toBe(true);
      await page.close();
    }
  });
}, 30000);

it('advances the open schedule at midnight in the original base time zone', async () => {
  let now = new Date('2026-12-31T22:59:59Z');
  await withCalendarBrowser(createApp({ now: () => now }), async (browser, home) => {
    const page = await browser.newPage({ timezoneId: 'Europe/Belgrade' });
    await page.clock.install({ time: new Date('2026-12-31T22:59:00Z') });
    await page.clock.pauseAt(now);
    await openOwnerPage(page, home);
    const days = page.getByRole('region', { name: 'Upcoming meetings' }).getByRole('heading', { level: 3 });
    await expect.poll(() => days.first().textContent()).toBe('Thursday, December 31');
    now = new Date('2026-12-31T23:00:00Z');
    await page.clock.runFor(1000);
    await expect.poll(() => days.first().textContent()).toBe('Friday, January 1');
    expect(await days.last().textContent()).toBe('Thursday, January 14');
    expect(await days.count()).toBe(14);
  });
}, 30000);

it('groups visitor titles and orders their time ranges on Belgrade dates when viewed from London', async () => {
  const now = new Date('2026-12-06T23:30:00Z');
  const bookings = [
    { title: 'Design review', start: '2026-12-07T09:00:00Z', end: '2026-12-07T09:30:00Z' },
    { title: 'Kickoff', start: '2026-12-07T08:00:00Z', end: '2026-12-07T08:15:00Z' },
  ];
  await withCalendarBrowser(createApp({ now: () => now, bookings }), async (browser, home) => {
    for (const timezoneId of ['Europe/Belgrade', 'Europe/London']) {
      const page = await browser.newPage({ timezoneId });
      await page.clock.setFixedTime(now);
      await openOwnerPage(page, home);

      const schedule = page.getByRole('region', { name: 'Upcoming meetings' });
      const monday = schedule.getByRole('list', { name: 'Monday, December 7' });
      await expect.poll(() => monday.getByRole('listitem').allInnerTexts()).toEqual([
        expect.stringMatching(/^Kickoff\s+09:00–09:15$/), expect.stringMatching(/^Design review\s+10:00–10:30$/),
      ]);
      expect(await schedule.getByRole('list').count()).toBe(1);
      expect(await schedule.getByRole('heading', { level: 3 }).count()).toBe(14);
      expect(await schedule.getByText('No upcoming meetings so far').count()).toBe(0);
      await page.close();
    }
  });
}, 30000);

it('removes the final card at its start and keeps the fifteenth date outside the empty schedule', async () => {
  let now = new Date('2026-12-07T08:59:00Z');
  const bookings = [
    { title: 'Design review', start: '2026-12-07T09:00:00Z', end: '2026-12-07T09:15:00Z' },
    { title: 'Later meeting', start: '2026-12-21T09:00:00Z', end: '2026-12-21T09:15:00Z' },
  ];
  await withCalendarBrowser(createApp({ now: () => now, bookings }), async (browser, home) => {
    const page = await browser.newPage({ timezoneId: 'Europe/Belgrade' });
    await page.clock.install({ time: new Date('2026-12-07T08:58:00Z') });
    await page.clock.pauseAt(now);
    await openOwnerPage(page, home);

    const schedule = page.getByRole('region', { name: 'Upcoming meetings' });
    const card = schedule.getByRole('listitem').filter({ hasText: 'Design review' });
    await expect.poll(() => card.getByText('10:00–10:15').isVisible()).toBe(true);
    expect(await schedule.getByText('Later meeting').count()).toBe(0);
    now = new Date('2026-12-07T08:59:59.999Z');
    await page.clock.runFor(59_999);
    expect(await card.isVisible()).toBe(true);
    now = new Date('2026-12-07T09:00:00Z');
    await page.clock.runFor(1);
    await expect.poll(() => schedule.getByRole('listitem').count()).toBe(0);
    const message = schedule.getByText('No upcoming meetings so far', { exact: true });
    expect(await message.count()).toBe(1);
    expect(await message.isVisible()).toBe(true);
    const headings = schedule.getByRole('heading', { level: 3 });
    expect(await headings.count()).toBe(14);
    expect(await headings.last().textContent()).toBe('Sunday, December 20');
    for (const heading of await headings.all()) expect(await heading.isVisible()).toBe(true);
  });
}, 30000);

it('shows new bookings on the open owner page while visible and when focus returns', async () => {
  const now = new Date('2026-12-07T08:00:00Z');
  const bookings = [{ title: 'Kickoff', start: '2026-12-07T09:00:00Z', end: '2026-12-07T09:15:00Z' }];
  await withCalendarBrowser(createApp({ now: () => now, bookings }), async (browser, home) => {
    const page = await browser.newPage({ timezoneId: 'Europe/Belgrade' });
    await page.clock.install({ time: new Date('2026-12-07T07:59:00Z') });
    await page.clock.pauseAt(now);
    await openOwnerPage(page, home);
    const schedule = page.getByRole('region', { name: 'Upcoming meetings' });
    await schedule.getByText('Kickoff').waitFor();
    bookings.push({ title: 'Review', start: '2026-12-07T11:00:00Z', end: '2026-12-07T11:15:00Z' });
    await page.clock.fastForward(60_000);
    await expect.poll(() => schedule.getByText('Review').isVisible()).toBe(true);

    await page.context().setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await schedule.getByRole('alert').waitFor();
    expect(await schedule.getByText('Review').isVisible()).toBe(true);
    expect(await schedule.getByRole('heading', { level: 3 }).count()).toBe(14);

    await page.context().setOffline(false);
    bookings.push({ title: 'Planning', start: '2026-12-07T12:00:00Z', end: '2026-12-07T12:15:00Z' });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect.poll(() => schedule.getByText('Planning').isVisible()).toBe(true);
    expect(await schedule.getByRole('alert').count()).toBe(0);
    expect(await schedule.getByRole('heading', { level: 3 }).count()).toBe(14);
  });
}, 30000);
