import { expect, test } from '@playwright/test';
import { login } from './helpers';

// The installed app without any internet. Needs a production build, because the service worker exists only there:
//   npm run build && npx vite preview --port 4173     then     PWA_URL=http://localhost:4173 npx playwright test e2e/offline.spec.js
test.skip(!process.env.PWA_URL, 'set PWA_URL to a production build');
test.use({ baseURL: process.env.PWA_URL });

const workerReady = (page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => true));

test('the app starts, shows the class and takes attendance with no internet at all', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  await workerReady(page);
  await page.reload(); // from here on the service worker answers
  const open = () =>
    page
      .getByRole('link', { name: /Take attendance|Change attendance/ })
      .first()
      .click();
  await open();
  const child = page.locator('[role=group]').first();
  await expect(child).toBeVisible();
  await page.waitForTimeout(1000); // page code and answers are being cached

  await context.setOffline(true);
  await page.goto('/');
  await expect(page.getByText('My classes')).toBeVisible();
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

test('the next user of a shared phone never sees the data of the one before', async ({ page, context }) => {
  await login(page, 'sunita@demo.test');
  await workerReady(page);
  await page.reload();
  await expect(page.getByText('My classes')).toBeVisible();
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
