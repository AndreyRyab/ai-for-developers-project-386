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
