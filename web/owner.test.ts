import { expect, it } from 'vitest';
import { createApp } from '../api/app.ts';
import { withCalendarBrowser } from '../tests/browser.ts';

it('shows the calendar owner both default meeting types and their durations', async () => {
  await withCalendarBrowser(createApp(), async (browser, home) => {
    const page = await browser.newPage();
    await page.goto(home);
    await page.getByRole('link', { name: 'Go as a calendar owner' }).click();

    const items = page.getByRole('listitem');
    for (const [title, duration] of [['Short session', '15 minutes'], ['Long session', '30 minutes']]) {
      const item = items.filter({ hasText: title });
      const minutes = item.getByText(duration, { exact: true });
      await expect.poll(() => minutes.isVisible(), { timeout: 10000 }).toBe(true);
    }
  });
}, 30000);

it('keeps Belgrade working hours when the calendar owner returns from London', async () => {
  await withCalendarBrowser(createApp(), async (browser, home) => {
    for (const timezoneId of ['Europe/Belgrade', 'Europe/London']) {
      const page = await browser.newPage({ timezoneId });
      await page.goto(home);
      const [response] = await Promise.all([
        page.waitForResponse(
          (reply) => reply.url() === new URL('/api/calendar', home).href && reply.request().method() === 'PUT',
          { timeout: 5000 },
        ),
        page.getByRole('link', { name: 'Go as a calendar owner' }).click(),
      ]);
      expect(response.request().postDataJSON()).toEqual({ deviceTimeZone: timezoneId });
      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual({ baseTimeZone: 'Europe/Belgrade' });
      const hours = page.getByText('Working hours: Monday–Friday, 09:00–18:00 (Europe/Belgrade).', { exact: true });
      await expect.poll(() => hours.isVisible()).toBe(true);
      await page.close();
    }
  });
}, 30000);
