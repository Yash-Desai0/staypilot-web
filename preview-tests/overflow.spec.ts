import { expect, test } from '@playwright/test';
for (const width of [360, 1366]) {
  test('only clipped text has a tooltip at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto('/overview');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const long = 'Ketan ' + 'W'.repeat(74);
    const tip = page.locator('[role="tooltip"].sp-overflow-tip');
    await page.getByText('Ketan Mehta', { exact: true }).first().hover();
    await page.waitForTimeout(350);
    await expect(tip).toHaveCount(0);
    await button('New reservation').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Guest name').fill(long);
    await dialog.getByLabel('Available rooms').selectOption({ label: '304 · Classic · ₹2,500 / night' });
    await button('Confirm reservation').click();
    const guest = page.locator('.line-clamp-1').filter({ hasText: long }).first();
    await expect(guest).toBeVisible();
    await expect.poll(() => guest.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await expect(guest).toHaveCSS('cursor', 'pointer');
    await guest.hover();
    await expect(tip).toContainText(long);
    await expect(page.locator('[role=tooltip]')).toHaveCount(1);
    await expect(tip).toHaveCSS('opacity', '1');
    const arrow = tip.locator('[data-pc-section=arrow]');
    await expect(arrow).toBeVisible();
    expect(
      await arrow.evaluate((el) => {
        const a = el.getBoundingClientRect(),
          b = el.nextElementSibling!.getBoundingClientRect();
        return (
          a.top >= b.bottom - 1 ||
          a.bottom <= b.top + 1 ||
          a.left >= b.right - 1 ||
          a.right <= b.left + 1
        );
      }),
    ).toBe(true);
    expect(
      await arrow.evaluate((el) => {
        const style = getComputedStyle(el);
        return [
          style.borderBottomColor,
          style.borderTopColor,
          style.borderLeftColor,
          style.borderRightColor,
        ].filter((c) => c === 'rgb(18, 32, 58)').length;
      }),
    ).toBe(1);
    if (process.env.CAPTURE_PREVIEW)
      await page.screenshot({ path: '../.tools/sp26-name-' + width + '.png' });
    await page.mouse.move(1, 1);
    await expect(tip).toHaveCount(0);
    if (width === 360) await button('Menu').click();
    await button('Activity').click();
    const note = page.locator('article p').first();
    await expect(note).toContainText(long);
    expect(await note.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await note.focus();
    await expect(tip).toContainText(long);
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
test('a burst stays in one mobile overlay and dismiss all empties it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 680 });
  await page.goto('/shift-handover');
  const ack = page.getByRole('button', { name: 'Acknowledge', exact: true });
  await ack.first().click();
  await ack.first().click();
  const toast = page.locator('sp-toast-host .toast');
  await expect(toast).toHaveCount(1);
  await expect(toast).not.toContainText('waiting');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: /^Housekeeping/ }).click();
  const ready = page.getByRole('button', { name: 'Mark ready', exact: true });
  await ready.first().click();
  await ready.first().click();
  await expect(toast).toHaveCount(1);
  await expect(toast).toContainText('2 waiting');
  await expect(toast).toBeInViewport({ ratio: 1 });
  if (process.env.CAPTURE_PREVIEW) await page.screenshot({ path: '../.tools/sp26-queue.png' });
  await page.getByRole('button', { name: 'Dismiss all', exact: true }).click();
  await expect(toast).toHaveCount(0);
});

test.describe('touch preview', () => {
  test.use({ hasTouch: true });
  test('a held touch reveals long activity text', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/overview');
    await page.getByRole('button', { name: 'New reservation' }).tap();
    const dialog = page.getByRole('dialog');
    const name = 'Mohan ' + 'K'.repeat(70);
    await dialog.getByLabel('Guest name').fill(name);
    await dialog.getByLabel('Available rooms').selectOption({ label: '304 · Classic · ₹2,500 / night' });
    await dialog.getByText('Confirm reservation').tap();
    await expect(page.locator('sp-stays strong').filter({ hasText: name })).toBeVisible();
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    await page.getByRole('button', { name: 'Activity', exact: true }).tap();
    const note = page.locator('article p').first();
    await expect(note).toContainText(name);
    const box = await note.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box!.x + 10, y: box!.y + 8 }],
    });
    await expect(page.locator('.sp-overflow-tip')).toContainText(name);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.sp-overflow-tip')).toHaveCount(0);
  });
});

test('Rooms tooltip has an exposed pointer beneath the filter button', async ({ page }) => {
  await page.goto('/rooms');
  await page.getByRole('button', { name: 'Filters', exact: true }).hover();
  const tip = page.locator('.p-tooltip-bottom.sp-tip');
  await expect(tip).toHaveCSS('opacity', '1');
  const arrow = await tip.locator('[data-pc-section=arrow]').boundingBox();
  const text = await tip.locator('[data-pc-section=text]').boundingBox();
  expect(arrow!.height).toBeGreaterThan(0);
  expect(arrow!.y + arrow!.height).toBeLessThanOrEqual(text!.y + 1);
  if (process.env.CAPTURE_PREVIEW) await page.screenshot({ path: '../.tools/sp26-rooms.png' });
});
