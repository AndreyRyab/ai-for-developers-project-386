import { expect, it } from 'vitest';
import { createApp } from '../../../api/app.ts';
import { openOwnerPage, withCalendarBrowser } from '../../../tests/browser.ts';

it('shows the owner’s dates and Short session slots to a visitor whose local date is a day earlier', async () => {
  const instant = new Date('2026-12-07T15:30:00Z'); // Tuesday in Tokyo, Monday in Honolulu
  await withCalendarBrowser(createApp({ now: () => instant }), async (browser, home) => {
    const visitor = await browser.newPage({ timezoneId: 'Pacific/Honolulu' });
    await visitor.clock.setFixedTime(instant);
    await visitor.goto(home);
    await visitor.getByRole('link', { name: 'Go as a visitor' }).click();
    await expect.poll(() => visitor.getByText('This calendar isn’t ready for bookings yet.', { exact: true }).isVisible()).toBe(true);

    const owner = await browser.newPage({ timezoneId: 'Asia/Tokyo' });
    await openOwnerPage(owner, home);
    await owner.getByText(/Working hours:.*Asia\/Tokyo/).waitFor();
    await visitor.reload();
    await expect.poll(() => visitor.getByText('Asia/Tokyo', { exact: true }).isVisible()).toBe(true);
    expect(await visitor.getByRole('combobox', { name: 'Meeting type' }).inputValue()).toBe('short-session');
    expect(await visitor.getByRole('option', { selected: true }).innerText()).toContain('Short session');
    const dates = visitor.getByRole('heading', { level: 3 });
    expect(await dates.first().innerText()).toBe('Tuesday, December 8');
    expect(await dates.last().innerText()).toBe('Monday, December 21');
    const firstDay = visitor.getByRole('list', { name: 'Tuesday, December 8' });
    expect(await firstDay.getByText('09:00', { exact: true }).isVisible()).toBe(true);
    expect(await firstDay.getByText('17:45', { exact: true }).isVisible()).toBe(true);
  });
}, 30000);
