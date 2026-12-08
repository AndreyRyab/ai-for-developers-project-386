import { expect, it } from 'vitest';
import { createApp } from '../api/app.ts';
import { withCalendarBrowser } from '../tests/browser.ts';

it('shows meeting types and fourteen empty Belgrade dates even when the owner returns from London', async () => {
  const instant = new Date('2026-12-06T23:30:00Z');
  await withCalendarBrowser(createApp({ now: () => instant }), async (browser, home) => {
    for (const timezoneId of ['Europe/Belgrade', 'Europe/London']) {
      const page = await browser.newPage({ timezoneId });
      await page.clock.setFixedTime(instant);
      await page.goto(home);
      await page.getByRole('link', { name: 'Go as a calendar owner' }).click();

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
    await page.goto(home);
    await page.getByRole('link', { name: 'Go as a calendar owner' }).click();
    const days = page.getByRole('region', { name: 'Upcoming meetings' }).getByRole('heading', { level: 3 });
    await expect.poll(() => days.first().textContent()).toBe('Thursday, December 31');
    now = new Date('2026-12-31T23:00:00Z');
    await page.clock.runFor(1000);
    await expect.poll(() => days.first().textContent()).toBe('Friday, January 1');
    expect(await days.last().textContent()).toBe('Thursday, January 14');
    expect(await days.count()).toBe(14);
  });
}, 30000);
