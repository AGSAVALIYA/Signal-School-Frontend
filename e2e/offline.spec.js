import { expect, test } from '@playwright/test';
import { login, openAttendance } from './helpers';

// The installed app without any internet. Needs a production build, because the service worker exists only there:
//   npm run build && npx vite preview --port 4173     then     PWA_URL=http://localhost:4173 npx playwright test e2e/offline.spec.js
test.skip(!process.env.PWA_URL, 'set PWA_URL to a production build');
test.use({ baseURL: process.env.PWA_URL });

const workerReady = (page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => true));

test('the app starts, shows the class and takes attendance with no internet at all', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  await workerReady(page);
  await page.reload(); // from here on the service worker answers
  const open = () => openAttendance(page);
  await open();
  const child = page.locator('[role=group]').first();
  await expect(child).toBeVisible();
  await page.waitForTimeout(1000); // page code and answers are being cached

  await context.setOffline(true);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Namaste/ })).toBeVisible();
  await open();
  await child.locator('button[aria-pressed=false]').last().click();
  const chosen = await child.locator('button[aria-pressed=true]').getAttribute('data-status');
  await page.getByRole('button', { name: 'Save attendance' }).click();
  await expect(page.getByText(/saved on this phone/)).toBeVisible();
  await page.reload();
  await expect(child.locator('button[aria-pressed=true]')).toHaveAttribute('data-status', chosen);

  await context.setOffline(false);
  await expect(page.getByText(/waiting for internet/)).toHaveCount(0, { timeout: 15000 });
  await page.reload();
  await expect(child.locator('button[aria-pressed=true]')).toHaveAttribute('data-status', chosen);
});

test('attendance of today is taken with the children of the last sheet when today’s was never opened', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  await workerReady(page);
  await page.reload();
  await openAttendance(page);
  const child = page.locator('[role=group]').first();
  await expect(child).toBeVisible();
  await page.waitForTimeout(1000);
  // The phone's copies are made one day older, as if this were the next morning.
  await page.evaluate(async () => {
    const cache = await caches.open('api-read');
    for (const request of await cache.keys()) {
      const at = request.url.match(/\/attendance\/sections\/\d+\/([\d-]{10})/)?.[1];
      if (!at) continue;
      const body = await (await cache.match(request)).text();
      await cache.delete(request);
      const before = new Date(Date.parse(at) - 86400000).toISOString().slice(0, 10);
      const headers = { 'content-type': 'application/json' };
      await cache.put(request.url.replace(at, before), new Response(body.replaceAll(at, before), { headers }));
    }
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/This is the list of children of/)).toBeVisible();
  await expect(child).toBeVisible();
  await context.setOffline(false);
});

test('the next user of a shared phone never sees the data of the one before', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  await workerReady(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Namaste/ })).toBeVisible();
  await page.goto('/me');
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByLabel(/^Password/i)).toBeVisible();
  expect(await page.evaluate(async () => ((await caches.has('api-read')) ? (await (await caches.open('api-read')).keys()).length : 0))).toBe(0);
  await login(page, 'rahul@demo.test');
  await expect(page.getByText(/Namaste, Rahul/)).toBeVisible();
  await context.setOffline(true);
  await page.goto('/');
  await expect(page.getByText(/Sunita/)).toHaveCount(0);
});

test('the language chosen last is the one the app starts with when there is no internet', async ({ page, context }) => {
  await login(page, 'kavita@demo.test');
  await workerReady(page);
  await page.goto('/me'); // the profile, still in English, is kept on the phone
  const kept = page.waitForResponse((r) => r.url().endsWith('/api/v1/me') && r.request().method() === 'PATCH');
  await page.getByRole('radio', { name: 'मराठी' }).click();
  await kept;
  await page.waitForTimeout(1000); // page code and answers are being cached
  await context.setOffline(true);
  await page.goto('/me');
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  await context.setOffline(false);
  await page.goto('/me');
  await page.getByRole('radio', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.waitForTimeout(500);
});

test('a book made available offline opens without internet, and its files are locked', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  await workerReady(page);
  await page.reload();
  await page.goto('/books');
  const book = page.locator('main li').filter({ hasText: 'Fun with Numbers' });
  await book.getByRole('button', { name: /^Make available offline/ }).click();
  await expect(book.getByRole('button', { name: 'Available offline', exact: true })).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(500);
  const start = await page.evaluate(async () => {
    const cache = await caches.open('books');
    return [...new Uint8Array(await (await cache.match((await cache.keys())[0])).arrayBuffer())]
      .slice(0, 4)
      .map((x) => String.fromCharCode(x))
      .join('');
  });
  expect(start).not.toBe('RIFF'); // how a picture would begin
  await context.setOffline(true);
  await page.goto('/books');
  await book.getByRole('link').click();
  const number = page.getByRole('textbox', { name: 'Page' });
  await number.fill('9');
  await number.press('Enter');
  await expect(page.getByRole('img', { name: 'Page 10', exact: true })).toHaveAttribute('data-painted', '');
  await context.setOffline(false);
});
