import { test, expect } from '@playwright/test';
for (const width of [360, 1366]) {
  test('review, close and revisit a shift at ' + width, async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/')) calls.push(req.url());
    });
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/shift-handover');
    const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
    const panel = page.locator('sp-handover');
    await expect(panel).toContainText('₹200 short');
    await expect(panel).toContainText('₹3,200 → Settled');
    await expect(panel).toContainText('Mohan Shah');
    if (process.env.CAPTURE_PREVIEW)
      await page.screenshot({ path: '../.tools/sp16-review-' + width + '.png', fullPage: true });
    await click('Acknowledge');
    await expect(panel).toContainText('Seen by Owner');
    await click('Close shift');
    const count = page.getByLabel('Cash counted');
    await count.fill('0.001');
    await click('Confirm');
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('decimal');
    await count.fill('11000.25');
    await expect(page.getByRole('dialog')).toContainText('₹0.25 surplus');
    await click('Confirm');
    await expect(panel).toContainText('Open · Shift 3');
    await expect(panel).toContainText('₹0.25 surplus');
    await page.getByLabel('Closed shift').selectOption('2');
    await expect(panel).toContainText('Seen by Owner');
    await click('Owner recount');
    await count.fill('8000');
    await page.getByLabel('Reason').fill('Drawer verified');
    await click('Confirm');
    await expect(panel).toContainText('Drawer verified');
    await expect(panel).toContainText('₹11,000.25');
    await expect(panel).toContainText('Counted ₹7,800');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(calls).toEqual([]);
  });
}
