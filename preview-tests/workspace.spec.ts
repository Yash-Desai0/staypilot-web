import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(2);
});
test('sidebar and density persist, icon flyout navigates', async ({ page }) => {
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  await page.getByLabel('Icons-only sidebar').check();
  await page.getByLabel('Compact layout').uncheck();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload();
  await expect(page.locator('app-root')).toHaveClass(/narrow/);
  await expect(page.locator('app-root')).not.toHaveClass(/compact/);
  await page.getByRole('button', { name: 'Front desk' }).click();
  await page.getByRole('button', { name: 'Rooms', exact: true }).click();
  await expect(page).toHaveURL(/rooms$/);
});
test('fuzzy search, combined filters, and confirmed cancellation', async ({ page }) => {
  await page.getByText('Reservations', { exact: true }).click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Guest or room', { exact: true }).fill('Ananya Roa');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.ag-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Status', { exact: true }).selectOption('In house');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.ag-row')).toHaveCount(0);
  await page.getByLabel('Clear filters').click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Arrival date').fill('2026-12-22');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.ag-row')).toHaveCount(3);
  await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  const cancellation = page.locator('sp-action-dialog dialog');
  await expect(cancellation).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cancellation).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(3);
  await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
  await page.getByLabel('Reason').fill('Guest requested cancellation');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.locator('.ag-row').filter({ hasText: 'Cancelled' })).toHaveCount(1);
});
test('role guard and optional room confirmation', async ({ page }) => {
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  await page.getByLabel('Confirm room readiness').check();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'User profile', exact: true }).click();
  await page.getByLabel('Preview role').selectOption('Housekeeping');
  await expect(page).toHaveURL(/housekeeping$/);
  await page.goBack();
  await expect(page).toHaveURL(/housekeeping$/);
  await page.getByText('Mark ready', { exact: true }).first().click();
  await expect(page.locator('[role=alertdialog][aria-modal=true]')).toContainText('Mark room 103');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByText('Mark ready', { exact: true })).toHaveCount(1);
});

test('chart balances follow payments, property switching and demo reset', async ({ page }) => {
  await expect(page.locator('.totals')).toContainText('₹3,700');
  await page.getByRole('button', { name: 'Departures', exact: true }).click();
  await page.getByText('Pay ₹1,200', { exact: true }).click();
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.locator('.totals')).toContainText('₹2,500');
  await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Lakeview Inn' });
  await expect(page.locator('.totals')).toContainText('₹3,700');
  await page.getByLabel('Hotel', { exact: true }).selectOption({ label: 'Cedar House' });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.locator('.totals')).toContainText('₹3,700');
});
