import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { login, openAttendance } from './helpers';

// Finished screens, not one that is still fading in.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

// Regenerates the screenshots used in the README and docs: `npm run screenshots` (API running with `npm run db:seed`
// data). Skipped in normal e2e runs.
test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to refresh docs/screenshots');

const DIR = 'docs/screenshots';
const LOOKS = [
  { color: '#0B4A8F' },
  { color: '#00696E' },
  { color: '#2E7D32' },
  { color: '#B3541E' },
  { color: '#8E4585' },
  { color: '#0B4A8F', strong: true },
].map((look) => ({ tone: 'clear', strong: false, ...look }));
const shot = (page, name) => page.screenshot({ path: `${DIR}/${test.info().project.name}-${name}.png` });
const settle = async (page) => {
  await page.mouse.move(0, 0); // nothing under the mouse looks pressed
  await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
};
const logout = async (page) => {
  await page.goto('/me');
  await page.getByRole('button', { name: /Log out/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Log out/ })
    .click();
};
async function setLook(request, look) {
  const res = await request.post('/api/v1/auth/login', { data: { identifier: 'owner@demo.test', password: 'password123' } });
  const { accessToken } = (await res.json()).data;
  await request.patch('/api/v1/school', { data: { look }, headers: { Authorization: `Bearer ${accessToken}` } });
}

test('screens for the docs', async ({ page, request }) => {
  test.setTimeout(240000);
  await setLook(request, LOOKS[0]);
  await page.goto('/');
  await settle(page);
  await shot(page, 'login');

  await login(page, 'sunita@demo.test');
  await settle(page);
  await shot(page, 'teacher-today');
  await openAttendance(page);
  await settle(page);
  await page.getByRole('button', { name: /^Date: / }).click();
  await expect(page.getByRole('dialog').locator('[data-look=taken]').first()).toBeVisible();
  await settle(page);
  await shot(page, 'class-calendar');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page
    .getByRole('button', { name: /: Absent$/ })
    .nth(2)
    .click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, 'take-attendance');

  await page.goto('/me');
  // The page is loaded again below: only once the choice is saved.
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/v1/me') && r.request().method() === 'PATCH');
  await page.getByRole('radio', { name: 'मराठी' }).click();
  await saved;
  await page.goto('/');
  await settle(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  await shot(page, 'teacher-today-marathi');
  await page.goto('/me');
  await page.getByRole('radio', { name: 'English' }).click();
  await logout(page);

  await login(page, 'principal@demo.test');
  await settle(page);
  await shot(page, 'dashboard');
  await page.goto('/attendance');
  await settle(page);
  await shot(page, 'attendance-today');
  await page.goto('/students');
  await settle(page);
  await shot(page, 'students');
  await page.locator('main a:is(.row, .open)').nth(1).click();
  await settle(page);
  await shot(page, 'student-profile');
  await page.goto('/attendance/register');
  await settle(page);
  await shot(page, 'register');
  await page
    .getByRole('button', { name: /^Search/ })
    .first()
    .click();
  await page
    .getByRole('dialog')
    .getByRole('textbox')
    .or(page.getByRole('dialog').getByRole('combobox'))
    .or(page.getByRole('dialog').getByRole('searchbox'))
    .first()
    .fill('aarav');
  await expect(
    page
      .getByRole('dialog')
      .getByText(/^Aarav/)
      .first(),
  ).toBeVisible();
  await settle(page);
  await shot(page, 'search');
  await page.goto('/marks/results?sectionId=22&term=S1');
  await settle(page);
  await shot(page, 'results');
  await page.goto('/years/new');
  await settle(page);
  await shot(page, 'new-year-wizard');
  await page.goto('/school?tab=look');
  await settle(page);
  await shot(page, 'colours');
  await logout(page);

  // The teacher home in six colours, side by side (phone only).
  if (test.info().project.name !== 'phone') return;
  for (const [i, look] of LOOKS.entries()) {
    await setLook(request, look);
    await login(page, 'sunita@demo.test');
    await settle(page);
    await page.screenshot({ path: `e2e-results/looks/${i}.png` });
    await logout(page);
  }
  await setLook(request, LOOKS[0]);
  const images = LOOKS.map((_, i) => `data:image/png;base64,${readFileSync(`e2e-results/looks/${i}.png`).toString('base64')}`);
  // One device pixel per CSS pixel keeps the README image small.
  const sheet = await page
    .context()
    .browser()
    .newPage({ viewport: { width: 6 * 372 + 12, height: 760 }, deviceScaleFactor: 1 });
  await sheet.setContent(
    `<body style="margin:0;background:#fff;display:flex;gap:12px;padding:6px">${images.map((src) => `<img src="${src}" width="360" style="border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.25)">`).join('')}</body>`,
  );
  await sheet.screenshot({ path: `${DIR}/looks.png` });
  await sheet.close();
});
