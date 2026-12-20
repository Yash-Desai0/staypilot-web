import { test, expect } from '@playwright/test';
for (const width of [360, 1366]) {
  test('one overlay without content movement at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/housekeeping');
    const header = page.locator('h1');
    await expect(header).toBeVisible();
    const top = await header.boundingBox();
    const ready = page.getByRole('button', { name: 'Mark ready', exact: true });
    const toast = page.locator('sp-toast-host .toast');
    await ready.first().click();
    await expect(toast).toContainText('Room 103 marked ready');
    await expect(page.locator('.notice')).toHaveCount(0);
    expect(await header.boundingBox()).toEqual(top);
    await expect(toast).toBeInViewport({ ratio: 1 });
    if (process.env.CAPTURE_PREVIEW)
      await page.screenshot({ path: '../.tools/sp25-toast-' + width + '.png' });
    await ready.first().click();
    await expect(toast).toHaveCount(1);
    await page.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(toast).toContainText('Room 203 marked ready');
    await page.getByRole('button', { name: 'User profile' }).click();
    await page.getByLabel('Preview role').selectOption('Housekeeping');
    await expect(toast).toHaveCount(0);
  });
}
