import { test, expect } from '@playwright/test';
for (const width of [320, 390, 851, 1024, 1440]) {
  test('workspace boundaries ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 851 ? 390 : 800 });
    await page.goto('/overview');
    for (const name of [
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
        .getByRole('button', { name: new RegExp('^' + name) })
        .click();
      await expect(page.locator('h1')).toContainText(name);
      if (name === 'Reservations')
        await expect(page.locator(width === 1440 ? '.ag-row' : 'sp-stays .stay').first()).toBeVisible();
      const issues = await page.evaluate(() => {
        const list: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(
          'header button,main button,main h1,main h2,main select,main .line,main strong,main .switcher',
        )) {
          if (!el.offsetWidth || el.closest('.ag-root,dialog,[hidden]')) continue;
          const box = el.getBoundingClientRect();
          if (box.right > innerWidth + 1 || box.left < 0 || el.scrollWidth > el.clientWidth + 2)
            list.push(el.tagName + ' ' + el.className + ' ' + el.innerText.slice(0, 20));
        }
        return [...new Set(list)];
      });
      if (process.env.CAPTURE_PREVIEW)
        await page.screenshot({ path: '../.tools/sp19-' + width + '-' + name + '.png', fullPage: true });
      expect.soft(issues, name).toEqual([]);
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), name)
        .toBeLessThanOrEqual(width);
    }
  });
}

test('reservation actions stay inside the panel as the rail and window change', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/reservations');
  const check = page.getByRole('button', { name: 'Check in', exact: true }).first();
  await expect(check).toBeVisible();
  await expect(check).toBeInViewport({ ratio: 1, timeout: 2000 });
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(page.locator('.ag-row').first()).toBeVisible();
  await expect(check).toBeInViewport({ ratio: 1 });
});
test('mobile menu manages keyboard focus and closes across breakpoints', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/overview');
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await expect(page.locator('aside .module').first()).toBeFocused({ timeout: 1500 });
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.setViewportSize({ width: 1280, height: 680 });
  await expect(page.locator('.shade')).toHaveCount(0);
});

test('long guest names, active filter chips and short dialogs remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/overview');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const long = 'K'.repeat(80);
  await button('New reservation').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Guest name').fill(long);
  await dialog.getByLabel('Available rooms').selectOption({ label: '304 · Classic · ₹2,500 / night' });
  await button('Confirm reservation').click();
  await expect(page.locator('sp-stays strong').filter({ hasText: long })).toBeVisible();
  await button('Filters').click();
  await dialog.getByLabel('Guest or room').fill(long);
  await button('Apply filters').click();
  await expect(page.locator('sp-stays .stay')).toHaveCount(1);
  await expect(button('Clear filters')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  if (process.env.CAPTURE_PREVIEW)
    await page.screenshot({ path: '../.tools/sp19-long.png', fullPage: true });
  await button('Clear filters').click();
  await page.setViewportSize({ width: 740, height: 340 });
  await button('Filters').click();
  await expect(button('Apply filters')).toBeInViewport({ ratio: 1 });
  await expect(button('Close filters')).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await button('New reservation').click();
  await expect(button('Confirm reservation')).toBeInViewport({ ratio: 1 });
  await dialog.getByLabel('Available rooms').scrollIntoViewIfNeeded();
  await expect(button('Confirm reservation')).toBeInViewport({ ratio: 1 });
});
