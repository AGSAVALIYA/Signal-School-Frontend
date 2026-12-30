import { test, expect } from '@playwright/test';
import { login, watchErrors, openAttendance } from './helpers';

// The movement of pages and dialogs: it is there, it only moves what a cheap phone can move smoothly, it is never in the
// way, and people who switched animations off do not get it.

// Notes every surface that grows (a page: `.grow`, a dialog: itself) and everything that is ever animated, from before the first page on.
async function watchMotion(page) {
  await page.addInitScript(() => {
    globalThis.grown = [];
    globalThis.dialogs = 0;
    globalThis.moved = new Set();
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      frames.forEach((f) => Object.keys(f).forEach((k) => k !== 'offset' && globalThis.moved.add(k)));
      if (this.classList.contains('MuiDialog-paper') && /scale/.test(frames[0].transform)) globalThis.dialogs += 1;
      if (this.classList.contains('grow')) globalThis.grown.push(getComputedStyle(this).pointerEvents);
      return animate.call(this, frames, options);
    };
  });
}
const grown = (page) => page.evaluate(() => globalThis.grown.length);
const gone = (page) => expect(page.locator('.grow')).toHaveCount(0);

test('a button opens into its page or dialog, and Back folds it up again', async ({ page }) => {
  const errors = watchErrors(page);
  await watchMotion(page);
  await login(page, 'sunita@demo.test');
  await openAttendance(page);
  // The page answers while the surface is still over it.
  await page
    .getByRole('button', { name: /: Leave$/ })
    .first()
    .click();
  await expect(page.getByRole('button', { name: /: Leave$/ }).first()).toHaveAttribute('aria-pressed', 'true');
  const opened = await grown(page);
  expect(opened).toBeGreaterThan(0);
  await gone(page);

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Leave without saving' }).click();
  await expect(page.getByRole('heading', { name: /Namaste/ })).toBeVisible();
  await expect.poll(() => grown(page)).toBeGreaterThan(opened);
  await gone(page);

  const before = await grown(page);
  const dialogs = await page.evaluate(() => globalThis.dialogs);
  await page.getByRole('button', { name: 'Class diary' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.evaluate(() => globalThis.dialogs)).toBe(dialogs + 1);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => grown(page)).toBeGreaterThan(before);
  await gone(page);

  // What moves is moved by the graphics chip alone; besides it only the corners of what grows change. Always see-through for taps.
  expect((await page.evaluate(() => [...globalThis.moved])).sort()).toEqual(['borderRadius', 'opacity', 'transform']);
  expect([...new Set(await page.evaluate(() => globalThis.grown))]).toEqual(['none']);
  expect(errors).toEqual([]);
});

test('no movement for people who switched animations off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await watchMotion(page);
  await login(page, 'sunita@demo.test');
  await openAttendance(page);
  await expect(page.getByRole('button', { name: /: Leave$/ }).first()).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: 'Class diary' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => globalThis.grown.length + globalThis.dialogs)).toBe(0);
});

test.describe('a phone that does not have the page yet', () => {
  test.use({ serviceWorkers: 'block' }); // otherwise the page comes from the phone's own copy

  test('a page that takes long to arrive, or never does, does not leave an empty screen', async ({ page }) => {
    await login(page, 'sunita@demo.test');
    await page.goto('/students');
    let answer;
    await page.route(/StudentProfilePage/, async (route) => {
      if (!answer) await new Promise((resolve) => (answer = resolve));
      return route.abort();
    });
    await page.locator('main a:is(.row, .open)').first().click();
    await expect(page.locator('.grow-page')).toHaveCount(1); // the tap was heard, the page is on its way
    await expect.poll(() => typeof answer).toBe('function');
    answer();
    // The app tries once more by itself, then says that something went wrong.
    await expect(page.getByRole('alert').getByRole('button', { name: 'Reload' })).toBeVisible();
    await gone(page);
    await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible();
  });
});

test('one tap puts the app on the phone; “Not now” is remembered', async ({ page }) => {
  // Playwright's browser makes no real offer to install: this is what Chrome on a phone sends.
  const offer = () =>
    page.evaluate(() => {
      const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = () => (globalThis.asked = true);
      e.userChoice = Promise.resolve({ outcome: 'accepted' });
      globalThis.dispatchEvent(e);
    });
  const card = page.getByRole('heading', { name: 'Put Signal School on your phone' });
  await login(page, 'sunita@demo.test');
  await offer();
  await expect(card).toBeVisible();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Namaste/ })).toBeVisible();
  await offer();
  await expect(card).toHaveCount(0);

  await page.goto('/me');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await offer();
  await page.getByRole('button', { name: 'Install' }).click();
  await expect(card).toHaveCount(0); // it is installed now
  expect(await page.evaluate(() => globalThis.asked)).toBe(true);
});
