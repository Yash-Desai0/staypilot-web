import { test, expect } from '@playwright/test';

for (const width of [360, 1366]) {
  test('filter drafts, tab persistence, hotel scope and clear at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/rooms');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Front desk');
    await button('About Rooms').click();
    await expect(page.getByRole('dialog')).toContainText('nightly rates');
    await button('Got it').click();
    await button('Filters').click();
    await page.getByLabel('Room number').fill('101');
    await button('Cancel').click();
    await expect(page.locator('.grid .panel')).toHaveCount(12);
    await button('Filters').click();
    await expect(page.getByLabel('Room number')).toHaveValue('');
    await page.getByLabel('Room status').selectOption('Available');
    if (process.env.CAPTURE_PREVIEW)
      await page.screenshot({ animations: 'disabled', path: '../.tools/sp18-drawer-' + width + '.png' });
    await button('Apply filters').click();
    await expect(page.locator('.grid .panel')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('.grid .panel')).toHaveCount(1);
    await expect(button('Remove Room status filter')).toContainText('Available');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Lakeview Inn' });
    await expect(page).toHaveURL(/overview$/);
    if (width === 360) await button('Menu').click();
    await button('Rooms').click();
    await expect(page.locator('.grid .panel')).toHaveCount(8);
    await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Cedar House' });
    await expect(page).toHaveURL(/overview$/);
    if (width === 360) await button('Menu').click();
    await button('Rooms').click();
    await button('Clear filters').click();
    await expect(page.locator('.grid .panel')).toHaveCount(12);
  });
}
test('PrimeNG tooltip and reject preserve the draft without updating a room', async ({ page }) => {
  await page.goto('/rooms');
  await page.getByRole('button', { name: 'Filters', exact: true }).hover();
  await expect(page.getByRole('tooltip')).toContainText('Filters');
  await page.getByRole('button', { name: 'Edit room 304' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Readiness').selectOption('Maintenance');
  await dialog.getByLabel('Reason for change').fill('Service test');
  await dialog.getByText('Save changes').click();
  const prompt = page.locator('[role=alertdialog][aria-modal=true]');
  await expect(prompt).toContainText('Ready → Maintenance');
  if (process.env.CAPTURE_PREVIEW)
    await page.screenshot({ animations: 'disabled', path: '../.tools/sp18-confirm.png' });
  await prompt.getByText('Cancel', { exact: true }).click();
  await expect(dialog.getByLabel('Reason for change')).toHaveValue('Service test');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.grid .panel').filter({ hasText: 'Room 304' })).toContainText('Available');
});

test('filters limit the requested panels without changing hotel totals', async ({ page }) => {
  const open = () => page.getByRole('button', { name: 'Filters', exact: true }).click();
  const apply = () => page.getByRole('button', { name: 'Apply filters' }).click();
  const drawer = page.getByRole('dialog');
  await page.goto('/overview');
  await open();
  await drawer.getByLabel('Guest or room').fill('Ketan');
  await apply();
  await expect(page.locator('.stay')).toHaveCount(1);
  await expect(page.locator('.metrics')).toContainText('₹3,700');
  await page.goto('/payments');
  await open();
  await drawer.getByLabel('Guest or room').fill('Mohan');
  await apply();
  await expect(page.locator('.stay')).toHaveCount(1);
  await page.goto('/housekeeping');
  await open();
  await drawer.getByLabel('Arrival today').selectOption('Yes');
  await apply();
  await expect(page.locator('sp-housekeeping .task')).toHaveCount(1);
  await page.goto('/shift-handover');
  await open();
  await drawer.getByLabel('Item type').selectOption('Balance');
  await apply();
  await expect(page.getByText('Acknowledge', { exact: true })).toHaveCount(1);
  await page.goto('/activity');
  await open();
  await drawer.getByLabel('Search events').fill('Morning');
  await apply();
  await expect(page.locator('main .panel p')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove Search events filter' }).click();
  await expect(page.locator('main .panel p')).toHaveCount(2);
});
