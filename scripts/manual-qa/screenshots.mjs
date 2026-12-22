// Takes the pictures of the testing guide (img/) from the running app.
//   APP_URL=http://localhost:5173 node scripts/manual-qa/screenshots.mjs
// The API must hold fresh QA data (`npm run db:seed:qa` there): the pictures show its children before any test.
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const localChromium = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(localChromium) ? { executablePath: localChromium } : {});

async function open(user, viewport = { width: 360, height: 740 }) {
  const context = await browser.newContext({ baseURL: process.env.APP_URL || 'http://localhost:5173', viewport, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const settle = async () => {
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
  };
  const shot = async (name) => {
    await page.mouse.move(0, 0); // nothing under the mouse looks pressed
    await settle();
    await page.screenshot({ path: path(`img/${name}.jpg`), type: 'jpeg', quality: 80 });
  };
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  if (user) {
    await page.locator('input[autocomplete=username]').fill(`${user}@demo.test`);
    await page.locator('input[type=password]').fill('password123');
    await page.locator('button[type=submit]').click();
    await page.locator('main h1').waitFor();
    await settle();
  }
  return { page, shot };
}

await (await open()).shot('login');

const teacher = await open('sunita');
await teacher.shot('today');
await teacher.page.getByRole('link', { name: 'Take attendance' }).click();
await teacher.page.getByRole('button', { name: 'Aryan Mhatre: Absent' }).click();
await teacher.page.getByRole('button', { name: 'Bhagyashree Lamani: Leave' }).click();
await teacher.page.evaluate(() => globalThis.scrollTo(0, 0));
await teacher.shot('take');
await teacher.page.goto('/students?q=Riya+Kale');
await teacher.page
  .getByRole('link', { name: /Riya Kale/ })
  .first()
  .click();
await teacher.shot('profile');
const forgetful = await open('kavita');
await forgetful.page.getByRole('link', { name: /Attendance was not taken/ }).click();
await forgetful.page.getByRole('button', { name: /^Date: / }).click();
await forgetful.page.getByRole('dialog').locator('[data-look=taken]').first().waitFor();
await forgetful.shot('calendar');

const principal = await open('principal');
await principal.shot('dashboard');
await principal.page
  .getByText('Absent several days in a row')
  .evaluate((el) => globalThis.scrollTo(0, el.getBoundingClientRect().top + globalThis.scrollY - 100));
await principal.shot('dashboard-streak');
await principal.page.goto('/school?tab=look');
await principal.shot('look');

const office = await open('clerk', { width: 836, height: 923 });
await office.page.goto('/students/import');
await office.page.locator('input[type=file]').setInputFiles(path('../../manual-qa/test-files/students-import-with-errors.xlsx'));
await office.page.getByText('Ajay Borse').first().waitFor();
await office.shot('import-errors');

await browser.close();
