import { expect, it } from 'vitest';
import { createApp } from '../../../api/app.ts';
import { openOwnerPage, withCalendarBrowser } from '../../../tests/browser.ts';

it('creates a 20-minute Portfolio review from the owner page', async () => {
  await withCalendarBrowser(createApp(), async (browser, home) => {
    const page = await browser.newPage();
    await openOwnerPage(page, home);
    await page.getByRole('button', { name: 'Create a new meeting type' }).click({ timeout: 5000 });
    const dialog = page.getByRole('dialog', { name: 'Create a new meeting type' });
    await dialog.getByLabel('Title').fill('Portfolio review');
    await dialog.getByLabel('Description').fill('Review a design portfolio');
    await dialog.getByLabel('Duration in minutes').fill('20');
    await dialog.getByRole('button', { name: 'Create', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    const saved = page.getByRole('listitem').filter({ hasText: 'Portfolio review' });
    await saved.getByText('20 minutes', { exact: true }).waitFor();
    expect(await page.getByRole('listitem').filter({ hasText: 'Short session' }).count()).toBe(1);
    expect(await page.getByRole('listitem').filter({ hasText: 'Long session' }).count()).toBe(1);
  });
}, 30000);

it('preserves invalid entries and shows field errors until the owner corrects them', async () => {
  await withCalendarBrowser(createApp(), async (browser, home) => {
    const page = await browser.newPage();
    await openOwnerPage(page, home);
    await page.getByRole('button', { name: 'Create a new meeting type' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create a new meeting type' });
    const title = dialog.getByLabel('Title', { exact: true });
    const description = dialog.getByLabel('Description', { exact: true });
    const duration = dialog.getByLabel('Duration in minutes');
    const create = dialog.getByRole('button', { name: 'Create', exact: true });

    await title.fill('   ');
    await description.fill('Review a design portfolio');
    await duration.fill('0');
    await create.click();
    await dialog.getByText('Enter a title.').waitFor({ timeout: 5000 });
    await dialog.getByText('Enter a positive whole number of minutes.').waitFor();
    expect(await dialog.getByText('Enter a description.').count()).toBe(0);
    expect(await title.inputValue()).toBe('   ');
    expect(await description.inputValue()).toBe('Review a design portfolio');
    expect(await duration.inputValue()).toBe('0');

    await title.fill('Design feedback');
    await description.fill('');
    await duration.fill('1.5');
    await create.click();
    await dialog.getByText('Enter a description.').waitFor();
    expect(await dialog.getByText('Enter a positive whole number of minutes.').isVisible()).toBe(true);
    expect(await dialog.getByText('Enter a title.').count()).toBe(0);
    expect(await title.inputValue()).toBe('Design feedback');
    expect(await description.inputValue()).toBe('');
    expect(await duration.inputValue()).toBe('1.5');

    const durationError = dialog.getByText('Enter a positive whole number of minutes.');
    for (const unrepresentable of ['20.000000000000001', '9007199254740993']) {
      await duration.fill('20');
      await create.click();
      await durationError.waitFor({ state: 'hidden' });
      await duration.fill(unrepresentable);
      await create.click();
      await dialog.getByText('Enter a description.').waitFor();
      await durationError.waitFor({ timeout: 5000 });
      expect(await duration.inputValue()).toBe(unrepresentable);
    }

    await description.fill('Discuss the design');
    await duration.fill('10e-1');
    await create.click();
    await dialog.waitFor({ state: 'hidden' });
    const items = page.getByRole('region', { name: 'Meeting types' }).getByRole('listitem');
    await items.filter({ hasText: 'Design feedback' }).getByText('1 minute', { exact: true }).waitFor();
    expect(await items.count()).toBe(3);
  });
}, 30000);
