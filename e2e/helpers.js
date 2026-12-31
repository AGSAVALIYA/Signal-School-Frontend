import { expect } from '@playwright/test';

export const PASSWORD = 'password123';

// Logs in through the real login form and waits for the app shell.
export async function login(page, identifier) {
  await page.goto('/');
  await page.getByRole('radio', { name: 'English' }).click();
  await page.getByLabel(/Mobile number, email/i).fill(identifier);
  await page.getByLabel(/^Password/i).fill(PASSWORD);
  await page.getByRole('button', { name: /^Log in$/i }).click();
  await expect(page.locator('main')).toBeVisible();
}

// Collects page crashes and console errors so every test can assert a clean run.
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|favicon|net::ERR/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

// No sideways scrolling on the page itself (wide tables scroll inside their own card).
export async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(1);
}

// A small picture, as from the gallery of a phone.
export const picture = (name = 'class.png') => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNYMn8DSYhhVMOohmGrAQDqHYIPzJwMqQAAAABJRU5ErkJggg==', 'base64'),
});

// A real answer of the API, changed on its way to the page.
export const change = (page, url, edit) =>
  page.route(url, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    let response;
    let body;
    try {
      response = await route.fetch();
      body = await response.json();
    } catch {
      return undefined; // the page has moved on and waits for no answer
    }
    return route.fulfill({ response, json: edit(body) ?? body });
  });

// Opens the first class of the day, taken or not: "Take attendance" before, "16 of 17 came" afterwards.
export const openAttendance = (page) => page.locator('main a[href^="/attendance/"]:not([href$="/register"])').first().click();
