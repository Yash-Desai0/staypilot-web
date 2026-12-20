import { expect, test } from '@playwright/test';

for (const width of [360, 768, 1366]) {
  test('navigation and layout at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    const requests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/')) requests.push(req.url());
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Today’s stays' })).toBeVisible();
    for (const title of [
      'Overview',
      'Reservations',
      'Rooms',
      'Payments',
      'Shift handover',
      'Housekeeping',
      'Activity',
    ]) {
      if (width <= 1000) await page.getByRole('button', { name: 'Menu', exact: true }).click();
      await page
        .locator('aside')
        .getByRole('button', { name: new RegExp('^' + title) })
        .click();
      if (title === 'Reservations' && width > 850)
        await expect(page.locator('.ag-row').first()).toBeVisible();
      await expect(page.locator('h1')).toContainText(title);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), title).toBeLessThanOrEqual(
        width,
      );
      if (process.env.CAPTURE_PREVIEW) {
        await page.screenshot({
          path: '../.tools/sp18-' + width + '-' + title + '.png',
          fullPage: true,
        });
      }
    }
    expect(requests).toEqual([]);
  });
}
test('room board filters live statuses and resets', async ({ page }) => {
  await page.goto('/');
  await page.locator('.tiles').getByText('103').click();
  await expect(page.getByRole('button', { name: 'Remove Room status filter' })).toContainText(
    'Needs cleaning',
  );
  await expect(page.locator('.grid .panel')).toHaveCount(2);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.grid .panel')).toHaveCount(12);
});
