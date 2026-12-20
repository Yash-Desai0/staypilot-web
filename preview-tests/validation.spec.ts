import { test, expect } from '@playwright/test';
test('moving a cleaning task to maintenance never reports it ready in handover', async ({ page }) => {
  await page.goto('/rooms');
  await page.getByRole('button', { name: 'Edit room 203' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Readiness').selectOption('Maintenance');
  await dialog.getByLabel('Reason for change').fill('Leaking tap');
  await dialog.getByText('Save changes').click();
  await page
    .locator('[role=alertdialog][aria-modal=true]')
    .getByText('Save changes', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Shift handover' }).click();
  const item = page.locator('.task').filter({ hasText: 'Room 203' });
  await expect(item).toContainText('Dirty → Maintenance');
  await page.getByRole('button', { name: 'Activity', exact: true }).click();
  await expect(page.locator('article').first()).toContainText('Leaking tap');
});
test('cash count displays the exact last supported paise and rejects overflow', async ({ page }) => {
  await page.goto('/shift-handover');
  await page.getByRole('button', { name: 'Close shift', exact: true }).click();
  const count = page.getByLabel('Cash counted');
  await count.fill('90071992547409.92');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await count.fill('90071992547409.91');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.locator('.drawer.panel')).toContainText('₹9,00,71,99,25,47,409.91');
});
test('invalid payment attempts preserve totals and history, exact settlement updates overview', async ({
  page,
}) => {
  await page.goto('/payments');
  const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
  await page.locator('.bill').filter({ hasText: 'Mohan Shah' }).click();
  await click('Record payment');
  const dialog = page.getByRole('dialog');
  for (const amount of ['-1', '0', '1.009', '1e3', '1200.01', '   ']) {
    await dialog.getByLabel('Payment (₹)').fill(amount);
    await click('Confirm');
    await expect(dialog.getByRole('alert')).toBeVisible();
    await expect(page.locator('.billing')).toContainText('₹3,700');
  }
  await dialog.getByLabel('Payment (₹)').fill('1200.00');
  await click('Confirm');
  await expect(page.locator('.billing')).toContainText('₹12,200');
  await click('Overview');
  await expect(page.locator('.metrics')).toContainText('₹2,500');
  await click('Activity');
  await expect(page.locator('article')).toHaveCount(3);
});
test('mobile reservation boundaries and cancellation reason preserve history', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/reservations');
  const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
  await click('New reservation');
  const d = page.getByRole('dialog');
  const guests = d.getByLabel('Guests', { exact: true });
  for (const n of ['-1', '0', '1.5', '5']) {
    await guests.fill(n);
    expect(await guests.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
  }
  await guests.fill('2');
  await d.getByLabel('Guest name').fill('    ');
  await d.getByLabel('Available rooms').selectOption({ label: '304 · Classic · ₹2,500 / night' });
  await click('Confirm reservation');
  await expect(d.getByRole('alert')).toBeVisible();
  await click('Back');
  await click('Cancel');
  await d.getByLabel('Reason').fill('    ');
  await click('Confirm');
  await expect(d.getByRole('alert')).toBeVisible();
  await click('Back');
  await click('Menu');
  await click('Activity');
  await expect(page.locator('article')).toHaveCount(2);
});
