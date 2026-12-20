import { test, expect } from '@playwright/test';
for (const width of [360, 1366]) {
  test('cleaning, arrival alerts and filtered activity at ' + width, async ({ page }) => {
    const api: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/')) api.push(req.url());
    });
    await page.setViewportSize({ width, height: 810 });
    await page.goto('/housekeeping');
    const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
    const capture = async (name: string) => {
      if (process.env.CAPTURE_PREVIEW)
        await page.screenshot({ path: '../.tools/sp17-' + name + '-' + width + '.png', fullPage: true });
    };
    await expect(page.locator('.task')).toHaveCount(2);
    await expect(page.locator('sp-housekeeping')).toContainText('Due within 1h');
    await capture('cleaning');
    await click('Urgent');
    await expect(page.locator('.task')).toHaveCount(1);
    await click('Mark ready');
    await expect(page.locator('.history')).toContainText('Room 103 marked ready');
    await click('All tasks');
    await expect(page.locator('.task')).toHaveCount(1);
    if (width === 360) await click('Menu');
    await click('Activity');
    await expect(page.locator('article')).toHaveCount(3);
    await capture('activity');
    await click('Filters');
    await page.getByLabel('Event type').selectOption('Housekeeping');
    await click('Apply filters');
    await expect(page.locator('article')).toHaveCount(1);
    await click('Clear filters');
    await expect(page.locator('article')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await click('User profile');
    await page.getByLabel('Preview role').selectOption('Housekeeping');
    await expect(page.locator('.task')).toHaveCount(1);
    await expect(page.locator('main')).not.toContainText('Room 103');
    await click('Mark ready');
    await expect(page.locator('.history')).toContainText('Room 203 marked ready');
    await expect(page.locator('main')).not.toContainText(/₹|Mohan|Ketan/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(api).toEqual([]);
  });
}

test('desk access and property isolation', async ({ page }) => {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
  await page.goto('/housekeeping');
  await click('Mark ready');
  await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Lakeview Inn' });
  await expect(page).toHaveURL(/overview$/);
  await click('Activity');
  await expect(page.locator('article')).toHaveCount(2);
  await expect(page.locator('main')).not.toContainText('Room 103');
  await click('User profile');
  await page.getByLabel('Preview role').selectOption('Receptionist');
  await expect(page).toHaveURL(/overview$/);
  await page.getByRole('button', { name: /^Housekeeping/ }).click();
  await expect(page.locator('.task')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Mark ready' })).toHaveCount(0);
});
