import { expect, test, type APIRequestContext } from '@playwright/test';

const hotel = '/api/v1/hotels/10000000-0000-4000-8000-000000000001';

async function desk(client: APIRequestContext, login: string) {
  async function csrf() {
    const { token } = await (await client.get('/api/v1/csrf')).json();
    return { 'X-CSRF-TOKEN': token };
  }
  const response = await client.post('/api/v1/session', {
    headers: await csrf(),
    form: { login, password: process.env['DEMO_' + login.toUpperCase()]! },
  });
  expect(response.status()).toBe(200);
  const headers = await csrf();
  return (path: string, data: object) => client.post(hotel + path, { headers, data });
}

test('H01 two desks compete for one room, then cancellation releases the dates', async ({
  request,
  page,
}) => {
  const ketan = await desk(request, 'ketan');
  const mohan = await desk(page.request, 'mohan');
  const rooms = await (await request.get(hotel + '/directory')).json();
  const roomId = rooms.find((r: { number: string }) => r.number === '204').id;
  const data = {
    roomId,
    guestName: 'Mira Shah',
    guests: 2,
    arrival: '2030-01-10',
    departure: '2030-01-12',
    arrivalTime: '14:00',
  };
  const attempts = await Promise.all([ketan('/stays', data), mohan('/stays', data)]);
  expect(attempts.map((r) => r.status()).sort()).toEqual([201, 409]);
  const stay = await attempts.find((r) => r.status() === 201)!.json();
  expect(stay.totalPaise).toBe(640000);
  const cancel = (id: string) =>
    ketan('/stays/' + id + '/cancel', { version: 0, reason: 'Dates changed' });
  expect((await cancel(stay.id)).status()).toBe(200);
  expect((await cancel(stay.id)).status()).toBe(409);
  const again = await mohan('/stays', data);
  expect(again.status()).toBe(201);
  expect((await cancel((await again.json()).id)).status()).toBe(200);
});

test('owner can review the desk, reserve and cancel at phone width', async ({ page }) => {
  await desk(page.request, 'owner');
  await page.goto('/');
  await expect(page.getByText('Garden suite')).toBeVisible();
  if (process.env.CAPTURE_EVIDENCE === 'yes') {
    await page.screenshot({ path: '../private-evidence/SP-04-desk.png', fullPage: true });
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByLabel('Guests', { exact: true }).fill('3');
  await page.getByRole('button', { name: 'Find rooms' }).click();
  await expect(page.getByText('1 of 3 available')).toBeVisible();
  const card = page.locator('.card').filter({ hasText: 'Garden suite' });
  await card.getByRole('button', { name: 'Reserve' }).click();
  await page.getByLabel('Guest name').fill('Aditya Shah');
  if (process.env.CAPTURE_EVIDENCE === 'yes') {
    await page.screenshot({ path: '../private-evidence/SP-04-mobile.png', fullPage: true });
  }
  await expect(page.getByText(/Stay total/)).toContainText('5,400');
  await page.getByRole('button', { name: 'Confirm reservation' }).click();
  await expect(page.getByText('Reservation confirmed.')).toBeVisible();
  const row = page
    .locator('.stay')
    .filter({ hasText: 'CONFIRMED' })
    .filter({ hasText: 'Aditya Shah' });
  await expect(row.getByText('Check in')).toBeVisible();
  await row.getByRole('button', { name: 'Cancel' }).click();
  await page.getByLabel('Cancellation reason').fill('Travel postponed');
  await page.getByRole('button', { name: 'Confirm cancellation' }).click();
  await expect(page.getByText('Reservation cancelled.')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Reserve' })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('desk rejects fractional guests, unknown rooms and staff room edits', async ({ request }) => {
  const reserve = await desk(request, 'ketan');
  const [room] = await (await request.get(hotel + '/directory')).json();
  const data = {
    roomId: room.id,
    guestName: 'Mohan Das',
    guests: 1.5,
    arrival: '2031-05-01',
    departure: '2031-05-02',
    arrivalTime: '12:30',
  };
  const response = await reserve('/stays', data);
  if (response.status() === 201) {
    const stay = await response.json();
    await reserve('/stays/' + stay.id + '/cancel', { version: 0, reason: 'Test cleanup' });
  }
  expect([400, 422]).toContain(response.status());
  expect(
    (
      await reserve('/stays', {
        ...data,
        guests: 1,
        roomId: '00000000-0000-4000-8000-000000000000',
      })
    ).status(),
  ).toBe(404);
  const { token } = await (await request.get('/api/v1/csrf')).json();
  const update = await request.put(hotel + '/rooms/' + room.id, {
    headers: { 'X-CSRF-TOKEN': token },
    data: { version: 0, capacity: 1, ratePaise: 150000, readiness: 'READY' },
  });
  expect(update.status()).toBe(403);
});

test('owner can update the rate but a stale editor cannot overwrite it', async ({ request }) => {
  await desk(request, 'owner');
  const route = hotel + '/rooms';
  const url = route + '?arrival=2030-01-10&departure=2030-01-11&guests=1';
  const room = (await (await request.get(url)).json()).find(
    (r: { number: string }) => r.number === '206',
  );
  const { token } = await (await request.get('/api/v1/csrf')).json();
  const edit = (version: number, ratePaise: number) =>
    request.put(route + '/' + room.id, {
      headers: { 'X-CSRF-TOKEN': token },
      data: { version, capacity: room.capacity, ratePaise, readiness: room.readiness },
    });
  expect((await edit(room.version, -1)).status()).toBe(422);
  expect((await edit(room.version, room.ratePaise + 50)).status()).toBe(204);
  try {
    expect((await edit(room.version, room.ratePaise)).status()).toBe(409);
  } finally {
    expect((await edit(room.version + 1, room.ratePaise)).status()).toBe(204);
  }
});

for (const width of [1366, 360]) {
  test(`calendar through payment, handover, checkout and room reuse at ${width}px`, async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(210000);
    page.setDefaultTimeout(7000);
    await page.setViewportSize({ width, height: 850 });
    const ownerPost = await desk(page.request, 'owner');
    await page.goto('/');
    const number = width === 360 ? '206' : '204';
    const total = width === 360 ? '3,150.50' : '3,200';
    const outstanding = width === 360 ? '₹1,150.25' : '₹1,200';
    const name = width === 360 ? 'Mohan Patel' : 'Ketan Desai';
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const card = page.locator('.card').filter({ hasText: 'Room ' + number });
    const edit = async (state: string) => {
      await card.getByRole('button', { name: 'Edit' }).click();
      await page.getByRole('combobox', { name: 'Readiness', exact: true }).selectOption(state);
      await page.getByLabel('Nightly rate', { exact: false }).fill(total.replace(',', ''));
      await button('Save room').click();
      await expect(card).toBeVisible();
      await expect(card).toContainText(total);
    };
    await expect(card).toBeVisible();
    const today = await page.getByLabel('Arrival', { exact: true }).inputValue();
    const gap = button('Book room ' + number + ' on ' + today);
    await expect(
      page.locator('sp-room-calendar .line').first().locator('strong:visible'),
    ).toHaveCount(width === 360 ? 4 : 8);
    await button('Next day').click();
    await expect(gap).toHaveCount(0);
    await button('Today').click();
    await expect(gap).toBeEnabled();
    await page.getByLabel('Search rooms').fill(number);
    await expect(page.locator('.card')).toHaveCount(1);
    await page.getByLabel('Filter readiness').selectOption('DIRTY');
    await expect(page.getByText('No matching rooms.')).toBeVisible();
    await button('Clear filters').click();
    await edit('MAINTENANCE');
    await expect(gap).toBeDisabled();
    await edit('DIRTY');
    const book = async (guest: string) => {
      await gap.click();
      await page.getByLabel('Guest name').fill(guest);
      await expect(page.getByText(/Stay total/)).toContainText(total);
      await button('Confirm reservation').click();
      await expect(gap).toHaveCount(0);
    };
    await book('Mira Shah');
    await page.getByRole('button', { name: 'Mira Shah, room ' + number }).click();
    await button('Cancel').click();
    await page.getByLabel('Cancellation reason').fill('Dates changed');
    await button('Confirm cancellation').click();
    await expect(gap).toBeEnabled();
    await book(name);
    const stay = page.locator('.stay').filter({ hasText: name });
    await expect(stay.getByRole('button', { name: 'Check in' })).toBeDisabled();
    await edit('READY');
    await page.getByRole('button', { name: name + ', room ' + number }).click();
    await button('Check in').click();
    await button('Confirm check-in').click();
    await expect(stay).toContainText('CHECKED IN');
    await page.reload();
    await expect(stay).toContainText('CHECKED IN');
    await expect(card).toContainText('Occupied now');
    await expect(card.getByRole('button', { name: 'Reserve' })).toBeDisabled();
    await expect(
      page.locator('sp-room-calendar .occupied').filter({ hasText: name }),
    ).toBeVisible();
    const aligned = await page
      .locator('sp-room-calendar .occupied')
      .filter({ hasText: name })
      .evaluate((bar) => {
        const label = bar.parentElement!.querySelector('strong')!.getBoundingClientRect();
        const box = bar.getBoundingClientRect();
        return Math.abs(label.top + label.height / 2 - box.top - box.height / 2) < 2;
      });
    expect(aligned, 'Guest bar must align with its room number').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (process.env.CAPTURE_EVIDENCE === 'yes')
      await page.screenshot({ path: `../private-evidence/SP-24-${width}.png`, fullPage: true });
    await stay.getByRole('button', { name: 'View bill' }).click();
    const due = page.getByTestId('due');
    await expect(page.locator('.filters')).toHaveCount(0);
    await expect(due).toHaveText('₹' + total);
    await expect(button('Check out')).toHaveCount(0);
    const stays = async () => (await page.request.get(hotel + '/stays?date=' + today)).json();
    const original = (await stays()).find(
      (s: { guestName: string; status: string }) =>
        s.guestName === name && s.status === 'CHECKED_IN',
    );
    const checkout = () =>
      ownerPost('/stays/' + original.id + '/check-out', { version: original.version });
    expect((await checkout()).status()).toBe(409);
    const amount = page.getByLabel('Amount (₹)');
    await amount.fill(width === 360 ? '3150.51' : '3200.01');
    await button('Review payment').click();
    await expect(button('Confirm payment')).toHaveCount(0);
    await amount.fill(width === 360 ? '2000.25' : '2000');
    await button('Review payment').click();
    await button('Confirm payment').click();
    await expect(due).toHaveText(outstanding);
    await button('Shift handover').click();
    const expected = page.getByTestId('expected');
    await expect(expected).toBeVisible();
    const drawer = Number((await expected.innerText()).replace(/[₹,]/g, ''));
    const counted = (drawer - 50).toFixed(2);
    await page.getByLabel('Counted cash (₹)').fill(counted);
    await button('Close shift').click();
    await button('Confirm close').click();
    const cash = page.getByTestId('CASH');
    const debt = page.getByTestId('STAY').filter({ hasText: name });
    await expect(cash).toContainText('Now -₹50');
    await expect(debt).toContainText('At close ' + outstanding);
    await expect(debt).toContainText('Now ' + outstanding);
    await cash.getByRole('button', { name: 'Acknowledge' }).click();
    await expect(cash).toContainText('Acknowledged by');
    await expect(cash).toContainText('Now -₹50');
    const opening = await page.getByTestId('opening').innerText();
    await button('Reservations').click();
    await stay.getByRole('button', { name: 'View bill' }).click();
    await expect(due).toHaveText(outstanding);
    await page.getByLabel('Payment method').selectOption('UPI');
    await page.getByLabel('UPI reference').fill('DEMO-' + width);
    await button('Review payment').click();
    await button('Confirm payment').click();
    await expect(due).toHaveText('₹0');
    await expect(page.getByText('Paid in full')).toBeVisible();
    await page.reload();
    await stay.getByRole('button', { name: 'View bill' }).click();
    await expect(due).toHaveText('₹0');
    const receipts = page.getByRole('button', { name: /Receipt #/ });
    await expect(receipts).toHaveCount(2);
    await receipts.first().click();
    await expect(page.getByText('UPI reference DEMO-' + width)).toBeVisible();
    await expect(page.getByText(/Balance after payment/)).toContainText('₹0');
    await receipts.last().click();
    await expect(page.getByText(/Balance after payment/)).toContainText(outstanding);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (process.env.CAPTURE_EVIDENCE === 'yes')
      await page.screenshot({ path: `../private-evidence/SP-05-${width}.png`, fullPage: true });
    await button('Shift handover').click();
    await expect(debt).toContainText('Settled');
    await expect(debt).toContainText('At close ' + outstanding);
    await expect(debt).toContainText('Now ₹0');
    await expect(cash).toContainText('Now -₹50');
    await expect(page.getByTestId('upi')).toHaveText(outstanding);
    await expect(expected).toHaveText(opening);
    await debt.getByRole('button', { name: /Receipt #/ }).click();
    await expect(debt).toContainText('DEMO-' + width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (process.env.CAPTURE_EVIDENCE === 'yes')
      await page.screenshot({ path: `../private-evidence/SP-06-${width}.png`, fullPage: true });
    await button('Owner recount').click();
    await page.getByLabel('Recount (₹)').fill(drawer.toFixed(2));
    await page.getByLabel('Reason', { exact: true }).fill('Verified spare drawer');
    await button('Confirm recount').click();
    await expect(cash).toContainText('Recount matched');
    await expect(cash).toContainText('At close -₹50');
    await expect(cash).toContainText('Now ₹0');
    await button('Refresh handover').click();
    await expect(page.getByTestId('opening')).toHaveText(opening);
    await expect(cash).toContainText('Verified spare drawer');
    await button('Reservations').click();
    await stay.getByRole('button', { name: 'View bill' }).click();
    await button('Check out').click();
    await button('Confirm checkout').click();
    await expect(stay).toContainText('CHECKED OUT');
    await expect(card).toContainText('Needs cleaning');
    expect((await checkout()).status()).toBe(409);
    const arrival = 'Neha ' + number;
    const created = await ownerPost('/stays', {
      roomId: original.roomId,
      guestName: arrival,
      guests: 1,
      arrival: original.arrival,
      departure: original.departure,
      arrivalTime: '00:00',
    });
    expect(created.status()).toBe(201);
    const next = await created.json();
    expect(
      (await ownerPost('/stays/' + next.id + '/check-in', { version: next.version })).status(),
    ).toBe(409);
    await button('Refresh').click();
    const incoming = page.locator('.stay').filter({ hasText: arrival });
    await expect(incoming.getByRole('button', { name: 'Check in' })).toBeDisabled();
    await expect(card).toContainText('Arrival due');
    await button('Shift handover').click();
    await expect(expected).toHaveText(opening);
    await page.getByLabel('Counted cash (₹)').fill(counted);
    await button('Close shift').click();
    await button('Confirm close').click();
    const cleaning = page.getByTestId('CLEANING').filter({ hasText: 'Room ' + number });
    await expect(cleaning).toContainText('Open');
    const cleaner = await browser.newContext({ baseURL, viewport: { width, height: 800 } });
    try {
      const ready = await desk(cleaner.request, 'nisha');
      const tasks = await (await cleaner.request.get(hotel + '/tasks')).json();
      const matches = tasks.filter((t: { roomNumber: string }) => t.roomNumber === number);
      expect(matches).toHaveLength(1);
      expect(Object.keys(matches[0]).sort()).toEqual([
        'dueAt',
        'roomNumber',
        'state',
        'taskId',
        'version',
      ]);
      expect((await cleaner.request.get(hotel + '/events')).status()).toBe(403);
      const phone = await cleaner.newPage();
      await phone.goto('/');
      await expect(phone.getByText('Arrival due').first()).toBeVisible();
      await expect(phone.locator('body')).not.toContainText(name);
      await expect(phone.locator('body')).not.toContainText('₹');
      expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      if (process.env.CAPTURE_EVIDENCE === 'yes')
        await phone.screenshot({
          path: `../private-evidence/SP-07-cleaning-${width}.png`,
          fullPage: true,
        });
      if (width === 360) {
        await phone.route('**/tasks/*/ready', (route) => route.abort('internetdisconnected'), {
          times: 1,
        });
        await phone.getByRole('button', { name: 'Mark ready for room ' + number }).click();
        await phone.getByRole('button', { name: 'Confirm ready for room ' + number }).click();
        await expect(phone.getByText(/Updates unavailable/)).toBeVisible();
        await expect(phone.getByText('No rooms waiting for cleaning.')).toHaveCount(0);
        await expect(
          phone.getByRole('button', { name: 'Mark ready for room ' + number }),
        ).toBeDisabled();
        await phone.getByRole('button', { name: 'Refresh', exact: true }).click();
      }
      await phone.getByRole('button', { name: 'Mark ready for room ' + number }).click();
      await phone.getByRole('button', { name: 'Confirm ready for room ' + number }).click();
      await expect(phone.getByText('No rooms waiting for cleaning.')).toBeVisible();
      expect(
        (
          await ready('/tasks/' + matches[0].taskId + '/ready', { version: matches[0].version })
        ).status(),
      ).toBe(409);
    } finally {
      await cleaner.close();
    }
    await button('Refresh handover').click();
    await expect(cleaning).toContainText('Ready event');
    await button('Reservations').click();
    await expect(card).not.toContainText('Arrival due');
    await incoming.getByRole('button', { name: 'Check in' }).click();
    await expect(page.locator('sp-toast-host .toast')).toHaveCount(0);
    await button('Confirm check-in').click();
    await expect(incoming).toContainText('CHECKED IN');
    await button('Activity log').click();
    await expect(page.getByRole('heading', { name: 'Activity log' })).toBeVisible();
    expect(await page.locator('sp-toast-host .toast').count()).toBe(0);
    await page.getByLabel('Filter loaded activity').fill(number);
    const log = page.locator('sp-operations');
    for (const action of ['Checked Out', 'Cleaning Opened', 'Room Ready', 'Checked In'])
      await expect(log).toContainText(action);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (process.env.CAPTURE_EVIDENCE === 'yes')
      await page.screenshot({
        path: `../private-evidence/SP-08-activity-${width}.png`,
        fullPage: true,
      });
    await button('Clear filter').click();
    if (await button('Load older events').isVisible()) {
      const entries = log.locator('section');
      await expect(entries).toHaveCount(30);
      await button('Load older events').click();
      await expect(entries.nth(30)).toBeVisible();
      const ids = (await entries.locator('p').allTextContents()).map((row) =>
        Number(row.split(' ')[0].slice(1)),
      );
      expect(ids.every((id, i) => i === 0 || id < ids[i - 1])).toBe(true);
    }
    await button('Reservations').click();
    await button('Surat Riverside').click();
    await expect(page.getByText('River view twin')).toBeVisible();
    await expect(gap).toBeEnabled();
    await expect(stay).toHaveCount(0);
  });
}
