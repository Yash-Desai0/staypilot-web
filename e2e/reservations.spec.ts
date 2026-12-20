import { expect, test, type APIRequestContext } from '@playwright/test';

const hotel = '/api/v1/hotels/10000000-0000-4000-8000-000000000001';

async function desk(client: APIRequestContext, login: string) {
  async function csrf() {
    const { token } = await (await client.get('/api/v1/csrf')).json();
    return { 'X-CSRF-TOKEN': token };
  }
  const response = await client.post('/api/v1/session', {
    headers: await csrf(), form: {login, password: process.env['DEMO_' + login.toUpperCase()]!}
  });
  expect(response.status()).toBe(200);
  const headers = await csrf();
  return (path: string, data: object) => client.post(hotel + path, {headers, data});
}

test('H01 two desks compete for one room, then cancellation releases the dates', async ({request, page}) => {
  const ketan = await desk(request, 'ketan');
  const mohan = await desk(page.request, 'mohan');
  const rooms = await (await request.get(hotel + '/directory')).json();
  const roomId = rooms.find((r: {number: string}) => r.number === '204').id;
  const data = { roomId, guestName:'Mira Shah', guests:2, arrival:'2030-01-10',
    departure:'2030-01-12', arrivalTime:'14:00' };
  const attempts = await Promise.all([ketan('/stays', data), mohan('/stays', data)]);
  expect(attempts.map(r => r.status()).sort()).toEqual([201,409]);
  const stay = await attempts.find(r => r.status() === 201)!.json();
  expect(stay.totalPaise).toBe(640000);
  const cancel = (id: string) => ketan('/stays/' + id + '/cancel', {version:0, reason:'Dates changed'});
  expect((await cancel(stay.id)).status()).toBe(200);
  expect((await cancel(stay.id)).status()).toBe(409);
  const again = await mohan('/stays', data);
  expect(again.status()).toBe(201);
  expect((await cancel((await again.json()).id)).status()).toBe(200);
});

test('owner can review the desk, reserve and cancel at phone width', async ({page}) => {
  await desk(page.request, 'owner');
  await page.goto('/');
  await expect(page.getByText('Garden suite')).toBeVisible();
  if (process.env.CAPTURE_EVIDENCE === 'yes') {
    await page.screenshot({path:'../private-evidence/SP-04-desk.png', fullPage:true});
  }
  await page.setViewportSize({width:360, height:800});
  await page.getByLabel('Guests', {exact:true}).fill('3');
  await page.getByRole('button', {name:'Find rooms'}).click();
  await expect(page.getByText('1 of 3 available')).toBeVisible();
  const card = page.locator('.card').filter({hasText:'Garden suite'});
  await card.getByRole('button', {name:'Reserve'}).click();
  await page.getByLabel('Guest name').fill('Aditya Shah');
  if (process.env.CAPTURE_EVIDENCE === 'yes') {
    await page.screenshot({path:'../private-evidence/SP-04-mobile.png', fullPage:true});
  }
  await expect(page.getByText(/Stay total/)).toContainText('5,400');
  await page.getByRole('button', {name:'Confirm reservation'}).click();
  await expect(page.getByText('Reservation confirmed.')).toBeVisible();
  const row = page.locator('.stay').filter({hasText:'CONFIRMED'}).filter({hasText:'Aditya Shah'});
  await expect(row.getByText('Check in')).toBeVisible();
  await row.getByRole('button', {name:'Cancel'}).click();
  await page.getByLabel('Cancellation reason').fill('Travel postponed');
  await page.getByRole('button', {name:'Confirm cancellation'}).click();
  await expect(page.getByText('Reservation cancelled.')).toBeVisible();
  await expect(card.getByRole('button', {name:'Reserve'})).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('desk rejects fractional guests, unknown rooms and staff room edits', async ({request}) => {
  const reserve = await desk(request, 'ketan');
  const [room] = await (await request.get(hotel + '/directory')).json();
  const data = {roomId:room.id, guestName:'Mohan Das', guests:1.5, arrival:'2031-05-01',
    departure:'2031-05-02', arrivalTime:'12:30'};
  const response = await reserve('/stays', data);
  if (response.status() === 201) {
    const stay = await response.json();
    await reserve('/stays/' + stay.id + '/cancel', {version:0, reason:'Test cleanup'});
  }
  expect([400,422]).toContain(response.status());
  expect((await reserve('/stays', {...data, guests:1, roomId:'00000000-0000-4000-8000-000000000000'})).status()).toBe(404);
  const {token} = await (await request.get('/api/v1/csrf')).json();
  const update = await request.put(hotel + '/rooms/' + room.id, {
    headers:{'X-CSRF-TOKEN':token}, data:{version:0,capacity:1,ratePaise:150000,readiness:'READY'}
  });
  expect(update.status()).toBe(403);
});

test('owner can update the rate but a stale editor cannot overwrite it', async ({request}) => {
  await desk(request, 'owner');
  const route = hotel + '/rooms';
  const url = route + '?arrival=2030-01-10&departure=2030-01-11&guests=1';
  const room = (await (await request.get(url)).json()).find((r: {number:string}) => r.number === '206');
  const {token} = await (await request.get('/api/v1/csrf')).json();
  const edit = (version: number, ratePaise: number) => request.put(route + '/' + room.id, {
    headers:{'X-CSRF-TOKEN':token}, data:{version, capacity:room.capacity, ratePaise, readiness:room.readiness}
  });
  expect((await edit(room.version,-1)).status()).toBe(422);
  expect((await edit(room.version,room.ratePaise + 50)).status()).toBe(204);
  try {
    expect((await edit(room.version,room.ratePaise)).status()).toBe(409);
  } finally {
    expect((await edit(room.version + 1,room.ratePaise)).status()).toBe(204);
  }
});
