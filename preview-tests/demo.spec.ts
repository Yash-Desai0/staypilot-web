import { test, expect } from '@playwright/test';
const hosted = process.env.STAYPILOT_DEMO_URL;

for (const width of [360, 1366]) {
  test.describe('Room 204 at ' + width, () => {
    if (hosted) test.use({ isMobile: width === 360, hasTouch: width === 360 });
    test('room 204 end to end at ' + width, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('request', (request) => {
        if (
          request.url().includes('/api/') ||
          (hosted &&
            (request.method() !== 'GET' ||
              !request.url().startsWith(hosted) ||
              ['xhr', 'fetch', 'websocket'].includes(request.resourceType())))
        )
          errors.push(request.url());
      });
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
      });
      if (hosted) page.on('websocket', (socket) => errors.push(socket.url()));
      await page.setViewportSize({ width, height: 850 });
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
      const guide = page.locator('sp-demo-guide');
      const dialog = page.getByRole('dialog');
      const step = (name: string) => click('Go to ' + name);
      const profile = async (role: string) => {
        await click('User profile');
        await page.getByLabel('Preview role').selectOption(role);
      };
      const capture = async (name: string) => {
        const dismiss = page.getByRole('button', {
          name: 'Dismiss notification',
        });
        if (await dismiss.isVisible()) await dismiss.click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
        if (process.env.CAPTURE_PREVIEW)
          await page.screenshot({
            path: '../.tools/sp21-' + name + '-' + width + '.png',
            fullPage: true,
          });
      };
      await page.goto(hosted || '/overview?demo=204');
      await expect(guide).toContainText('₹3,200');
      if (hosted) await capture('start');
      await step('Payments');
      await click('Record payment');
      await dialog.getByLabel('Payment (₹)').fill('2000');
      await click('Confirm');
      await expect(page.locator('.due')).toContainText('₹1,200');
      await step('Shift handover');
      await click('Close shift');
      await dialog.getByLabel('Cash counted').fill('1950');
      await expect(dialog).toContainText('₹50 short');
      await click('Confirm');
      await step('Payments');
      await click('Record payment');
      await click('UPI');
      await dialog.getByLabel('UPI reference').fill('DEMO204');
      await click('Confirm');
      await expect(page.locator('.due')).toContainText('₹0');
      await step('Shift handover');
      const comparison = page.locator('sp-handover');
      await expect(comparison).toContainText('₹1,200 → Settled');
      await expect(comparison).toContainText('₹50 short');
      await expect(page.locator('.drawer.panel')).toContainText('₹1,950');
      await click('Receipt SP-1-0002');
      await expect(dialog).toContainText('DEMO204');
      await click('Done');
      await click('Acknowledge');
      await expect(comparison).toContainText('Seen by Owner');
      await expect(comparison).toContainText('₹50 short');
      await capture('settled');
      await step('Payments');
      await click('Check out');
      await click('Confirm');
      await step('Arrivals');
      await expect(page.locator('.stay')).toContainText('Ketan Mehta');
      await expect(page.getByRole('button', { name: 'Check in', exact: true })).toHaveCount(0);
      await click('Cleaning');
      await profile('Housekeeping');
      await expect(page.locator('main')).not.toContainText(/₹|Mohan|Ketan/);
      await expect(page.locator('.task')).toContainText('Due within 1h');
      await capture('cleaning');
      await click('Mark ready');
      await profile('Owner');
      await click('Check in');
      await click('Confirm');
      await step('Activity');
      await expect(page.locator('article').first()).toContainText('Checked in · Ketan');
      await expect(
        page.locator('article').filter({ hasText: 'Room 204 marked ready' }),
      ).toHaveCount(1);
      await capture('activity');
      const hotel = page.getByLabel('Hotel', { exact: true });
      await hotel.selectOption({ label: 'Lakeview Inn' });
      await expect(page.locator('.tiles')).toContainText('Available');
      await expect(page.locator('main')).not.toContainText(/Mohan|Ketan|shortage/);
      await hotel.selectOption({ label: 'Cedar House' });
      await expect(page.locator('.tiles')).toContainText('Occupied');
      await expect(page.locator('.attention')).toContainText('₹50');
      await click('Review handover →');
      await expect(comparison).toContainText('₹1,200 → Settled');
      await expect(comparison).toContainText('₹50 short');
      if (hosted) {
        await capture('finish');
        await expect(page).toHaveURL(hosted + '#/shift-handover');
        const response = await page.reload();
        expect(response?.ok()).toBeTruthy();
        await expect(guide).toContainText('₹3,200');
        await expect(comparison).not.toContainText('₹1,200 → Settled');
        await expect(page.getByRole('link', { name: 'Standard preview' })).toHaveAttribute(
          'href',
          './#/overview?demo=standard',
        );
      }
      expect(errors).toEqual([]);
    });
  });
}

if (hosted) {
  test('Back keeps the standard scenario when housekeeping blocks desk access', async ({
    page,
  }) => {
    await page.goto(hosted + '#/overview?demo=standard');
    await page.getByRole('button', { name: 'User profile' }).click();
    await page.getByLabel('Preview role').selectOption('Housekeeping');
    const cleaning = hosted + '#/housekeeping?demo=standard';
    await expect(page).toHaveURL(cleaning);
    await page.goBack();
    await expect(page).toHaveURL(cleaning);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Housekeeping', exact: true })).toBeVisible();
    await expect(page.locator('sp-demo-guide')).toHaveCount(0);
  });

  test('the standard preview opens separately and links back to the guided demo', async ({
    page,
  }) => {
    await page.goto(hosted);
    const opened = page.waitForEvent('popup');
    await page.getByRole('link', { name: 'Standard preview' }).click();
    const standard = await opened;
    await expect(standard).toHaveURL(hosted + '#/overview?demo=standard');
    await standard.reload();
    await expect(standard.locator('sp-demo-guide')).toHaveCount(0);
    await expect(standard.getByRole('link', { name: 'Room 204 demo' })).toHaveAttribute(
      'href',
      './#/overview',
    );
    await expect(page.locator('sp-demo-guide')).toContainText('₹3,200');
  });
}
