import { test, expect, Page } from '@playwright/test';

async function evidence(page: Page, label: string) {
  if (process.env.CAPTURE_EVIDENCE === 'yes') {
    await page.screenshot({path: '../private-evidence/' + label + '.png', fullPage: true});
  }
}

async function login(page: Page, user: string) {
  await page.goto('/');
  await page.getByLabel('Username').fill(user);
  await page.getByLabel('Password', {exact:true}).fill(process.env['DEMO_' + user.toUpperCase()]!);
  await page.getByRole('button', {name:'Sign in'}).click();
  await expect(page.getByRole('button', {name:'Sign out'})).toBeVisible();
}

test('owner switches rooms, refreshes and signs out', async ({page}) => {
  await login(page, 'owner');
  await expect(page.getByText('Courtyard king')).toBeVisible();
  await page.getByRole('button', {name:'Surat Riverside'}).click();
  await expect(page.getByText('River view twin')).toBeVisible();
  await evidence(page, 'SP-03-owner');
  await expect(page.getByText('Courtyard king')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('River view twin')).toBeVisible();
  await page.getByRole('button', {name:'Sign out'}).click();
  await expect(page.getByLabel('Username')).toBeVisible();
  expect((await page.request.get('/api/v1/me')).status()).toBe(401);
});

test('reception sees only Ahmedabad and cannot select or read Surat', async ({page}) => {
  await login(page, 'ketan');
  await expect(page.getByText('Courtyard king')).toBeVisible();
  await expect(page.getByText('Surat Riverside')).toHaveCount(0);
  const other = '/api/v1/hotels/10000000-0000-4000-8000-000000000002';
  expect((await page.request.get(other + '/directory')).status()).toBe(403);
  const {token} = await (await page.request.get('/api/v1/csrf')).json();
  const headers = {'X-CSRF-TOKEN':token};
  expect((await page.request.post(other + '/select',{headers})).status()).toBe(403);
  const own = '/api/v1/hotels/10000000-0000-4000-8000-000000000001/select';
  expect((await page.request.post(own)).status()).toBe(403);
  expect((await page.request.post(own,{headers})).status()).toBe(200);
});

test('housekeeping mobile view has no room directory access', async ({page}) => {
  await page.setViewportSize({width:360,height:800});
  await login(page, 'nisha');
  await expect(page.getByText('Cleaning tasks')).toBeVisible();
  await page.goto('/?demo=204#/desk');
  await expect(page).toHaveURL(/#\/cleaning$/);
  await expect(page.locator('app-desk')).toHaveCount(0);
  await evidence(page, 'SP-03-housekeeping');
  await expect(page.getByText('Room directory')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect((await page.request.get('/api/v1/hotels/10000000-0000-4000-8000-000000000001/directory')).status()).toBe(403);
});

test('anonymous deep links and expired desk sessions return to sign in', async ({page}) => {
  await page.goto('/#/desk');
  await expect(page).toHaveURL(/#\/sign-in$/);
  await login(page, 'ketan');
  await expect(page.getByText('Courtyard king')).toBeVisible();
  await page.context().clearCookies();
  await page.getByRole('button', {name:'Refresh', exact:true}).click();
  await expect(page.getByLabel('Username')).toBeVisible();
  await expect(page.locator('app-desk')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/sign-in$/);
});

test('incorrect password shows a generic error and permits retry', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Sign in'})).toBeEnabled();
  await evidence(page, 'SP-03-login');
  await page.getByLabel('Username').fill('mohan');
  const field = page.getByLabel('Password', {exact:true});
  await field.fill('incorrect');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByRole('alert')).toHaveText('Incorrect username or password.');
  await expect(field).toHaveValue('');
  await field.fill(process.env.DEMO_MOHAN!);
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByText('Courtyard king')).toBeVisible();
});
