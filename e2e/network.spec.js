import { expect, test } from '@playwright/test';
import { login, watchErrors, openAttendance } from './helpers';

// Schools with patchy internet: nothing a teacher typed may get lost, and every screen says what is going on.
const sheetUrl = /\/api\/v1\/attendance\/sections\//;

async function openSheet(page) {
  await openAttendance(page);
  const absent = page.getByRole('button', { name: /: Absent$/ });
  await expect(absent.first()).toBeVisible();
  return absent;
}

test('marks survive a failed background refresh and a reconnect', async ({ page, context }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await login(page, 'sunita@demo.test');
  const absent = await openSheet(page);
  const was = await absent.nth(1).getAttribute('aria-pressed');
  const other = page.getByRole('button', { name: was === 'true' ? /: Present$/ : /: Absent$/ }).nth(1);
  await other.click();
  await expect(other).toHaveAttribute('aria-pressed', 'true');
  // The refetch after a reconnect fails once, then brings fresh photo links.
  await page.route(sheetUrl, (route) => (route.request().method() === 'GET' ? route.abort() : route.continue()));
  await page.clock.fastForward(60000); // what is on screen counts as old now
  await context.setOffline(true);
  await context.setOffline(false);
  await page.clock.runFor(20000);
  await expect(other).toHaveAttribute('aria-pressed', 'true');
  await page.unroute(sheetUrl);
  await page.route(sheetUrl, async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    body.data.rows.forEach((r) => (r.thumbUrl = `/files/x.jpg?e=${Math.random()}`));
    await route.fulfill({ response: res, json: body });
  });
  const fresh = page.waitForResponse(sheetUrl);
  await page.clock.fastForward(60000);
  await context.setOffline(true);
  await context.setOffline(false);
  await fresh;
  await page.clock.runFor(2000);
  await expect(other).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('attendance saved without internet is shown again and sent when it returns', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  const absent = await openSheet(page);
  // Tap the status this child does not have yet.
  const changed = (await absent.nth(2).getAttribute('aria-pressed')) === 'true' ? page.getByRole('button', { name: /: Leave$/ }).nth(2) : absent.nth(2);
  await changed.click();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Save attendance' }).click();
  await expect(page.getByText(/saved on this phone/)).toBeVisible();
  // Leaving and coming back still offline: the marks are there, not "everyone present".
  await page.goBack();
  await openSheet(page);
  await expect(changed).toHaveAttribute('aria-pressed', 'true');
  const sent = page.waitForResponse((r) => sheetUrl.test(r.url()) && r.request().method() === 'PUT');
  await context.setOffline(false);
  expect((await sent).ok()).toBe(true);
  await expect(page.getByText(/waiting for internet/)).toHaveCount(0);
  await expect(changed).toHaveAttribute('aria-pressed', 'true');
});

test('leaving a sheet with unsaved marks asks first', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  const absent = await openSheet(page);
  const changed = (await absent.nth(3).getAttribute('aria-pressed')) === 'true' ? page.getByRole('button', { name: /: Leave$/ }).nth(3) : absent.nth(3);
  await changed.click();
  await page.getByRole('link', { name: 'Students' }).last().click();
  await expect(page.getByRole('dialog')).toContainText(/not saved/i);
  await page.getByRole('button', { name: 'Stay here' }).click();
  await expect(changed).toHaveAttribute('aria-pressed', 'true');
});

test('a dropped connection does not log anybody out', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  // The access token has expired and the refresh call fails because the network drops.
  await page.route('**/api/v1/auth/refresh', (route) => route.abort());
  await page.route('**/api/v1/today', (route) => route.fulfill({ status: 401, json: { error: { code: 'SESSION_EXPIRED' } } }));
  await page.goto('/');
  await expect(page.getByText(/No internet connection/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel(/^Password/i)).toHaveCount(0);
  await page.unroute('**/api/v1/today');
  await page.unroute('**/api/v1/auth/refresh');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: /Namaste/ })).toBeVisible();
});

test('without internet at start, the app offers to try again instead of the login form', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.route('**/api/v1/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel(/^Password/i)).toHaveCount(0);
  await page.unroute('**/api/v1/**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: /Namaste/ })).toBeVisible();
});

test('a screen opened without internet says so and recovers', async ({ page, context }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await page.getByRole('link', { name: 'Syllabus' }).last().click(); // loads the page code
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Students' }).last().click();
  await expect(page.getByRole('heading', { level: 1, name: /Students/ })).toBeVisible();
  await context.setOffline(true);
  await page.getByLabel('Search', { exact: true }).fill('zz');
  await expect(page.getByText(/No internet connection/).first()).toBeVisible({ timeout: 15000 });
  expect(errors).toEqual([]);
});

test('a school with more than 100 children can be scrolled to the last one', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.getByRole('link', { name: 'Students' }).last().click();
  const rows = page.locator('main a:is(.row, .open)');
  await expect(rows).toHaveCount(50);
  await page.getByRole('button', { name: /Show more/ }).click();
  await expect(rows).toHaveCount(100);
  await page.getByRole('button', { name: /Show more/ }).click();
  await expect(rows).toHaveCount(150);
});

test('logging out ends the session at once, even when the phone storage does not answer', async ({ page }) => {
  // IndexedDB that never answers (full or damaged storage); it used to keep the person logged in on a shared phone.
  await page.addInitScript(() => (IDBFactory.prototype.open = () => ({})));
  await login(page, 'sunita@demo.test');
  await page.goto('/me');
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('a language chosen without a connection stays chosen and is saved later', async ({ page }) => {
  await login(page, 'rahul@demo.test');
  await page.goto('/me');
  const app = page.locator('html');
  await page.route(/\/api\/v1\/me$/, (route) => (route.request().method() === 'PATCH' ? route.abort() : route.continue()));
  await page.getByRole('radio', { name: 'मराठी' }).click();
  await expect(app).toHaveAttribute('lang', 'mr');
  // The profile still says English: the choice made on this phone counts.
  const saved = (r) => r.url().endsWith('/api/v1/me') && r.request().method() === 'PATCH' && r.ok();
  await page.reload();
  await expect(page.locator('main h1')).toBeVisible(); // drawn after the profile has arrived
  await expect(app).toHaveAttribute('lang', 'mr');
  await page.unroute(/\/api\/v1\/me$/);
  const later = page.waitForResponse(saved);
  await page.reload();
  await later;
  await expect(app).toHaveAttribute('lang', 'mr');
  const back = page.waitForResponse(saved);
  await page.getByRole('radio', { name: 'English' }).click();
  await back;
  await page.reload();
  await expect(app).toHaveAttribute('lang', 'en');
});

test('changing the password keeps the language chosen a moment ago', async ({ page }) => {
  await login(page, 'kavita@demo.test');
  await page.goto('/me');
  const saved = () => page.waitForResponse((r) => r.url().endsWith('/api/v1/me') && r.request().method() === 'PATCH');
  let done = saved();
  await page.getByRole('radio', { name: 'हिंदी' }).click();
  await done;
  // The answer of the server, without really changing the password of this demo login.
  const { accessToken, refreshToken } = await page.evaluate(() => JSON.parse(localStorage.getItem('ss.session')));
  await page.route('**/api/v1/me/password', (route) => route.fulfill({ json: { data: { accessToken, refreshToken } } }));
  const fields = page.locator('main input[type=password]');
  for (const i of [0, 1, 2]) await fields.nth(i).fill('password1234');
  const changed = page.waitForResponse('**/api/v1/me/password');
  await page.locator('main form button[type=submit]').last().click();
  await changed;
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  done = saved();
  await page.getByRole('radio', { name: 'English' }).click();
  await done;
});
