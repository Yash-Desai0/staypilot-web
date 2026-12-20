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
