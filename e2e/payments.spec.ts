import { expect, test, type APIRequestContext } from '@playwright/test';

async function login(client: APIRequestContext, login: string) {
  const csrf = async () => ({
    'X-CSRF-TOKEN': (await (await client.get('/api/v1/csrf')).json()).token,
  });
  const response = await client.post('/api/v1/session', {
    headers: await csrf(),
    form: { login, password: process.env['DEMO_' + login.toUpperCase()]! },
  });
  expect(response.status()).toBe(200);
  return csrf();
}

test('H03 concurrent retries, competing payments and hotel isolation', async ({
  request,
  page,
}) => {
  const hotel = '/api/v1/hotels/10000000-0000-4000-8000-000000000002';
  const headers = await login(request, 'owner');
  const rooms = await (await request.get(hotel + '/directory')).json();
  const roomId = rooms.find((r: { number: string }) => r.number === '205').id;
  const now = new Date();
  const date = (offset: number) =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(
      new Date(now.getTime() + offset * 86400000),
    );
  const booked = await request.post(hotel + '/stays', {
    headers,
    data: {
      roomId,
      guestName: 'Riya Shah',
      guests: 1,
      arrival: date(0),
      departure: date(1),
      arrivalTime: '14:00',
    },
  });
  expect(booked.status()).toBe(201);
  const stay = await booked.json();
  const base = hotel + '/stays/' + stay.id;
  const path = base + '/payments';
  const post = (key: string, amountPaise: number, method = 'CASH', reference = '') =>
    request.post(path, {
      headers: { ...headers, 'Idempotency-Key': key },
      data: { method, amountPaise, reference },
    });
  expect((await post('early', 1)).status()).toBe(409);
  expect(
    (await request.post(base + '/check-in', { headers, data: { version: stay.version } })).status(),
  ).toBe(200);
  expect((await post('fraction', 1.5)).status()).toBe(400);
  expect((await post('blank', 1, 'UPI', '  ')).status()).toBe(422);
  const attempts = await Promise.all([post('retry', 100), post('retry', 100)]);
  expect(attempts.map((r) => r.status()).sort()).toEqual([200, 201]);
  expect(await attempts[0].json()).toEqual(await attempts[1].json());
  expect((await post('retry', 101)).status()).toBe(409);
  const remaining = stay.totalPaise - 100;
  const current = async () => (await (await request.get(hotel + '/shifts/current')).json()).drawer;
  const old = await current();
  const close = () =>
    request.post(hotel + '/shifts/' + old.shiftId + '/close', {
      headers,
      data: { revision: old.revision, countedPaise: old.expectedPaise },
    });
  const [cut, payment] = await Promise.all([close(), post('boundary', 1)]);
  expect(payment.status()).toBe(201);
  expect([201, 409]).toContain(cut.status());
  const next = await current();
  expect(next.expectedPaise).toBe(old.expectedPaise + 1);
  expect(next.cashPaise).toBe(cut.status() === 201 ? 1 : old.cashPaise + 1);
  expect((await close()).status()).toBe(409);
  const final = await Promise.all([post('one', remaining - 1), post('two', remaining - 1)]);
  expect(final.map((r) => r.status()).sort()).toEqual([201, 422]);
  const bill = await (await request.get(path)).json();
  expect(bill.duePaise).toBe(0);
  expect(bill.receipts).toHaveLength(3);
  expect((await post('retry', 100)).status()).toBe(200);
  expect((await request.get(path.replace('000000000002', '000000000001'))).status()).toBe(404);
  const staff = await login(page.request, 'ketan');
  expect((await page.request.get(path)).status()).toBe(403);
  expect(
    (
      await page.request.post(path, {
        headers: { ...staff, 'Idempotency-Key': 'denied' },
        data: { amountPaise: 1, method: 'CASH' },
      })
    ).status(),
  ).toBe(403);
});
