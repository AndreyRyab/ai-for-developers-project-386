import { expect, it } from 'vitest';
import { createApp } from '../../../api/app.ts';
import { openOwnerPage, withCalendarBrowser } from '../../../tests/browser.ts';

it('switches between the owner’s meeting types and shows dates and starts that fit the selected duration', async () => {
  const now = new Date('2026-12-07T16:45:00Z'); // Monday 17:45 in Belgrade
  await withCalendarBrowser(createApp({ now: () => now }), async (browser, home) => {
    const owner = await browser.newPage({ timezoneId: 'Europe/Belgrade' });
    await openOwnerPage(owner, home);
    await owner.getByText(/Working hours:.*Europe\/Belgrade/).waitFor();
    const response = await owner.request.post(new URL('/api/meeting-types', home).href, {
      data: { title: 'Portfolio review', description: 'Review a portfolio', durationMinutes: 20 },
    });
    expect(response.status()).toBe(201);

    const visitor = await browser.newPage({ timezoneId: 'America/Chicago' });
    await visitor.goto(home);
    await visitor.getByRole('link', { name: 'Go as a visitor' }).click();
    const selector = visitor.getByRole('combobox', { name: 'Meeting type' });
    const monday = visitor.getByRole('list', { name: 'Monday, December 7' });
    const tuesday = visitor.getByRole('list', { name: 'Tuesday, December 8' });
    await monday.getByText('17:45', { exact: true }).waitFor();
    expect(await selector.getByRole('option').allTextContents()).toEqual([
      'Short session · 15 minutes', 'Long session · 30 minutes', 'Portfolio review · 20 minutes',
    ]);
    for (const label of ['Long session · 30 minutes', 'Portfolio review · 20 minutes']) {
      await selector.selectOption({ label });
      await expect.poll(() => monday.count()).toBe(0);
      await tuesday.getByText('17:30', { exact: true }).waitFor();
      expect(await tuesday.getByText('17:45', { exact: true }).count()).toBe(0);
      expect(await visitor.getByText('Europe/Belgrade', { exact: true }).isVisible()).toBe(true);
    }
    await selector.selectOption('short-session');
    await monday.getByText('17:45', { exact: true }).waitFor();
  });
}, 30000);

it('explains an empty window and restores the dates when a shorter meeting type is selected', async () => {
  const now = new Date('2026-12-07T16:45:00Z');
  await withCalendarBrowser(createApp({ now: () => now }), async (browser, home) => {
    const visitor = await browser.newPage();
    const calendar = await visitor.request.put(new URL('/api/calendar', home).href, {
      data: { deviceTimeZone: 'Europe/Belgrade' },
    });
    expect(calendar.status()).toBe(200);
    const created = await visitor.request.post(new URL('/api/meeting-types', home).href, {
      data: { title: 'Workshop', description: 'Full-day workshop', durationMinutes: 541 },
    });
    expect(created.status()).toBe(201);
    await visitor.goto(new URL('/booking', home).href);
    const selector = visitor.getByRole('combobox', { name: 'Meeting type' });
    await selector.selectOption({ label: 'Workshop · 541 minutes' });
    const message = visitor.getByText('No times available for this meeting type in the next 14 days.', { exact: true });
    await expect.poll(() => message.isVisible()).toBe(true);
    expect(await visitor.getByRole('heading', { level: 3 }).count()).toBe(0);
    await selector.selectOption('short-session');
    await visitor.getByRole('heading', { name: 'Monday, December 7' }).waitFor();
    expect(await message.count()).toBe(0);
  });
}, 30000);
