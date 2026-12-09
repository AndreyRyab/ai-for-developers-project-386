import { expect, it } from 'vitest';
import { createApp } from '../../api/app.ts';
import { openOwnerPage, withCalendarBrowser } from '../../tests/browser.ts';

it('lets a visitor book a free slot and shows the meeting in the owner’s upcoming list', async () => {
  const now = new Date('2026-12-07T07:59:00Z'); // Monday 08:59 in Belgrade
  await withCalendarBrowser(createApp({ now: () => now }), async (browser, home) => {
    const owner = await browser.newPage({ timezoneId: 'Europe/Belgrade' });
    await owner.clock.setFixedTime(now);
    await openOwnerPage(owner, home);
    await owner.getByText(/Working hours:.*Europe\/Belgrade/).waitFor();
    const schedule = owner.getByRole('region', { name: 'Upcoming meetings' });
    await schedule.getByText('No upcoming meetings so far', { exact: true }).waitFor();

    const visitor = await browser.newPage({ timezoneId: 'America/New_York' });
    await visitor.clock.setFixedTime(now);
    await visitor.goto(home);
    await visitor.getByRole('link', { name: 'Go as a visitor' }).click();
    await visitor.getByRole('combobox', { name: 'Meeting type' }).selectOption({ label: 'Long session · 30 minutes' });
    const tuesday = visitor.getByRole('list', { name: 'Tuesday, December 8' });
    await tuesday.getByRole('button', { name: '10:00', exact: true }).click();

    const dialog = visitor.getByRole('dialog', { name: 'Book Long session' });
    expect(await dialog.innerText()).toMatch(/Tuesday, December 8.*10:00–10:30.*Europe\/Belgrade/s);
    await dialog.getByRole('textbox', { name: 'Title' }).fill('Product demo');
    await dialog.getByRole('textbox', { name: 'Description' }).fill('Walk through the new release');
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();

    const receipt = visitor.getByRole('status').filter({ hasText: 'Booking confirmed' });
    await receipt.waitFor();
    expect(await receipt.innerText()).toMatch(/Tuesday, December 8.*10:00–10:30.*Europe\/Belgrade/s);
    expect(await dialog.isVisible()).toBe(false);
    await tuesday.getByText(/Occupied.*10:00–10:30/).waitFor();
    expect(await tuesday.getByRole('button', { name: '10:00', exact: true }).count()).toBe(0);

    await owner.reload();
    const meetings = schedule.getByRole('list', { name: 'Tuesday, December 8' }).getByRole('listitem');
    await expect.poll(() => meetings.allInnerTexts()).toEqual([
      expect.stringMatching(/^Product demo\s+10:00–10:30$/),
    ]);
    expect(await schedule.getByText('No upcoming meetings so far').count()).toBe(0);
  });
}, 30000);
