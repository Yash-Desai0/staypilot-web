import { test, expect, Page } from '@playwright/test';

async function showCalendar(page: Page) {
  await page.goto('/reservations');
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.locator('.track.head')).toBeVisible();
}
for (const width of [360, 1366]) {
  test('calendar books and releases a multi-night stay at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await showCalendar(page);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(page.locator('.head em')).toHaveCount(width === 360 ? 3 : 7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.CAPTURE_PREVIEW)
      await page.screenshot({ path: '../.tools/sp14-calendar-' + width + '.png', fullPage: true });
    await button('Next dates').click();
    await button('Previous dates').click();
    await button('Today').click();
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await page.getByLabel('Room type').selectOption('Classic');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.locator('.number')).toHaveCount(6);
    await button('Book room 304 on 2026-12-22').click();
    const modal = page.getByRole('dialog');
    await modal.getByLabel('Guest name').fill('Mohan Patel');
    await modal.getByLabel('Departure').fill('2026-12-24');
    await expect(modal).toContainText('₹5,000');
    await button('Confirm reservation').click();
    await expect(modal).toBeHidden();
    await expect(button('Book room 304 on 2026-12-23')).toHaveCount(0);
    await expect(button('Book room 304 on 2026-12-24')).toBeVisible();
    await page.getByRole('button', { name: /Mohan Patel, Confirmed/ }).click();
    await page.locator('.details').getByText('Cancel', { exact: true }).click();
    await modal.getByLabel('Reason').fill('Plans changed');
    await button('Confirm').click();
    await expect(button('Book room 304 on 2026-12-22')).toBeVisible();
    await expect(button('Book room 304 on 2026-12-23')).toBeVisible();
  });
}
test('owner updates rate without repricing an existing stay, protects booked rooms', async ({
  page,
}) => {
  await page.goto('/rooms');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Room number').fill('102');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.grid .panel')).toHaveCount(1);
  await page.getByRole('button', { name: 'Edit room 102' }).click();
  const modal = page.getByRole('dialog');
  await modal.getByLabel('Nightly rate').fill('5199.95');
  await modal.getByLabel('Reason for change').fill('Seasonal rate');
  await modal.getByLabel('Readiness').selectOption('Maintenance');
  await modal.getByText('Save changes').click();
  await expect(modal.getByRole('alert')).toContainText('blocked');
  await modal.getByLabel('Readiness').selectOption('Ready');
  await modal.getByText('Save changes').click();
  await page
    .locator('[role=alertdialog][aria-modal=true]')
    .getByText('Save changes', { exact: true })
    .click();
  await expect(page.locator('.grid')).toContainText('₹5,199.95');
  await page.getByText('Reservations', { exact: true }).click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await page.getByRole('button', { name: /Ananya Rao, Confirmed/ }).click();
  await expect(page.locator('.details')).toContainText('₹4,600 total');
  await page.getByRole('button', { name: 'Book room 102 on 2026-12-23' }).click();
  await expect(modal).toContainText('₹5,199.95');
});
test('maintenance, filter reset, history and receptionist permissions', async ({ page }) => {
  await page.goto('/rooms');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Room type').selectOption('Classic');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.grid .panel')).toHaveCount(12);
  if (process.env.CAPTURE_PREVIEW)
    await page.screenshot({ path: '../.tools/sp14-rooms.png', fullPage: true });
  await page.getByRole('button', { name: 'Edit room 304' }).click();
  await page.getByRole('dialog').getByLabel('Readiness').selectOption('Maintenance');
  await page.getByLabel('Reason for change').fill('Bathroom repair');
  await page.getByText('Save changes').click();
  await page
    .locator('[role=alertdialog][aria-modal=true]')
    .getByText('Save changes', { exact: true })
    .click();
  await page.getByText('Activity', { exact: true }).click();
  await expect(page.getByText(/Bathroom repair/)).toBeVisible();
  await page.getByRole('button', { name: 'User profile' }).click();
  await page.getByLabel('Preview role').selectOption('Receptionist');
  await expect(page).toHaveURL(/overview$/);
  await page.getByRole('button', { name: 'Rooms', exact: true }).click();
  await expect(page.getByRole('button', { name: /Edit room/ })).toHaveCount(0);
  await page.getByText('Reservations', { exact: true }).click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.locator('.track').filter({ hasText: '304' }).locator('.maintenance')).toHaveCount(7);
});
test('phone editor validates rate and updates housekeeping without exposing prices', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/rooms');
  await page.getByRole('button', { name: 'Edit room 304' }).click();
  const dialog = page.getByRole('dialog');
  const rate = dialog.getByLabel('Nightly rate');
  await rate.fill('-1');
  await dialog.getByLabel('Reason for change').fill('Prepare for arrivals');
  await dialog.getByLabel('Readiness').selectOption('Needs cleaning');
  await dialog.getByText('Save changes').click();
  await expect(dialog).toBeVisible();
  expect(await rate.evaluate((input: HTMLInputElement) => input.validity.rangeUnderflow)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await rate.fill('2750.50');
  await dialog.getByText('Save changes').click();
  await page
    .locator('[role=alertdialog][aria-modal=true]')
    .getByText('Save changes', { exact: true })
    .click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'User profile' }).click();
  await page.getByLabel('Preview role').selectOption('Housekeeping');
  await expect(page.getByText('Room 304', { exact: true })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('₹');
});
