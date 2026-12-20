import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Today’s stays' })).toBeVisible();
});
test('payment, checkout, mobile cleaning and hotel isolation', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
  await button('Departures');
  await button('Pay ₹1,200');
  await button('Confirm');
  await page.locator('.stay').filter({ hasText: 'Mohan Shah' }).getByText('Check out').click();
  await button('Confirm');
  await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Lakeview Inn' });
  await expect(page.getByText('Mohan Shah')).toHaveCount(0);
  await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Cedar House' });
  await page.setViewportSize({ width: 360, height: 780 });
  await button('User profile');
  await page.getByLabel('Preview role').selectOption({ label: 'Housekeeping' });
  await expect(page.getByText('Room 101', { exact: true })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('₹');
  await button('Mark ready');
  await expect(page.getByText('Room 101', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
test('create, check in, then reject overpayment', async ({ page }) => {
  await page.getByRole('button', { name: 'New reservation' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Guest name').fill('Mohan Patel');
  await dialog.getByLabel('Available rooms').selectOption({ label: '304 · Classic · ₹2,500 / night' });
  await dialog.getByText('Confirm reservation').click();
  await page.locator('.ag-row').filter({ hasText: 'Mohan Patel' }).getByText('Check in').click();
  await dialog.getByText('Confirm').click();
  await page
    .locator('.ag-row')
    .filter({ hasText: 'Mohan Patel' })
    .getByRole('button', { name: /Pay/ })
    .click();
  await dialog.getByLabel('Payment (₹)').fill('90000');
  await dialog.getByText('Confirm').click();
  await expect(dialog.getByRole('alert')).toBeVisible();
});
test('handover comparison keeps original cash and room state', async ({ page }) => {
  await page.getByText('Review handover →').click();
  await expect(page.getByText('₹3,200 → Settled')).toBeVisible();
  await page.getByText('Owner recount').click();
  await page.getByLabel('Cash counted').fill('8000');
  await page.getByLabel('Reason').fill('Rechecked drawer');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByText('Expected ₹8,000 · Counted ₹7,800')).toBeVisible();
  await page.getByRole('button', { name: /Housekeeping/ }).click();
  await page.getByRole('button', { name: 'Mark ready', exact: true }).first().click();
  await page.getByRole('button', { name: 'Shift handover' }).click();
  await expect(page.getByText('Dirty → Ready')).toBeVisible();
});
