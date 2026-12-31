// Takes the pictures of the guide (img/) from the running app.
//   APP_URL=http://localhost:5173 node scripts/guide/screenshots.mjs [only names that begin so]
// The API must hold fresh demo data of a school day (`npm run db:seed -- --school-day` there). Works in it like a teacher, the office
// and the principal do (attendance, a child who leaves, the next year …): seed again before the next time.
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const only = process.argv[2] ?? '';
const localChromium = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(localChromium) ? { executablePath: localChromium } : {});
const PHONE = { width: 360, height: 720 };
const DESK = { width: 1280, height: 800 };
let failed = 0;

// A page of a book that is just being turned, held at this part of the width.
async function turning(page, from, to) {
  const box = await page.getByTestId('book-stage').boundingBox();
  const y = box.y + box.height * 0.8;
  await page.mouse.move(box.x + box.width * from, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * to, y - 12, { steps: 15 });
  await page.waitForTimeout(400);
}

async function as(user, viewport, work) {
  const context = await browser.newContext({
    baseURL: process.env.APP_URL || 'http://localhost:5173',
    viewport,
    deviceScaleFactor: 2,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const rest = async (ms = 500) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(ms);
  };
  // What is on the screen; nothing under the mouse looks pressed.
  const shot = async (name) => {
    await page.mouse.move(0, 0);
    await rest();
    await page.screenshot({ path: path(`img/${name}.jpg`), type: 'jpeg', quality: 68 });
    console.log(name);
  };
  // As it comes out of the printer.
  const print = async (name, lying) => {
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize(lying ? { width: 1123, height: 794 } : { width: 794, height: 1123 });
    const style = await page.addStyleTag({ content: `body{padding:${lying ? 38 : 45}px;background:#fff} main,main *{animation:none!important}` });
    await rest();
    await page.screenshot({
      path: path(`img/${name}.jpg`),
      type: 'jpeg',
      quality: 72,
      clip: { x: 0, y: 0, ...(lying ? { width: 1123, height: 794 } : { width: 794, height: 1123 }) },
    });
    console.log(name);
    await style.evaluate((el) => el.remove());
    await page.emulateMedia({ media: 'screen' });
    await page.setViewportSize(viewport);
  };
  const go = async (to) => {
    await page.goto(to);
    await rest();
  };
  const tap = (role, name, options) =>
    page
      .getByRole(role, { name, ...options })
      .first()
      .click();
  // One group of pictures. What goes wrong is said, and the others are still taken.
  const part = async (name, steps) => {
    if (!name.startsWith(only)) return;
    try {
      await steps();
    } catch (err) {
      failed += 1;
      console.error(`!! ${name}: ${String(err).split('\n').slice(0, 4).join(' ')}`);
      await page.screenshot({ path: path(`../../e2e-results/guide-${name}.png`) });
      await page.keyboard.press('Escape');
    }
  };
  await page.goto('/');
  await page.getByRole('radio', { name: 'English' }).click();
  if (user) {
    await page.locator('input[autocomplete=username]').fill(`${user}@demo.test`);
    await page.locator('input[type=password]').fill('password123');
    await page.locator('button[type=submit]').click();
    await page.locator('main h1').waitFor();
    await rest();
  }
  await work({ page, context, shot, print, go, tap, part, rest });
  await context.close();
}

const idOf = async (page, name) => {
  await page.goto(`/students?sectionId=all&q=${encodeURIComponent(name)}`);
  const link = page.getByRole('link', { name: new RegExp(name) }).first();
  await link.waitFor();
  return (await link.getAttribute('href')).split('/').at(-1);
};

// ---- A teacher on the phone
const teacher = async ({ page, context, shot, go, tap, part, rest }) => {
  await part('today', async () => {
    await shot('today');
    await tap('link', /Take attendance/);
    await page
      .getByRole('button', { name: /: Absent$/ })
      .nth(2)
      .click();
    await page
      .getByRole('button', { name: /: Leave$/ })
      .nth(3)
      .click();
    await page.evaluate(() => globalThis.scrollTo(0, 0));
    await shot('take');
    await tap('button', 'Save attendance');
    await page
      .getByText(/Saved at|Attendance saved/)
      .first()
      .waitFor();
    await page.evaluate(() => globalThis.scrollTo(0, 0));
    await shot('taken');
    await go('/');
    await shot('today-done');
  });
  await part('diary', async () => {
    await go('/');
    await tap('button', 'Class diary');
    const dialog = page.getByRole('dialog');
    await rest(1200); // the note of today, if there is one, is loaded first
    await dialog.getByLabel('What was learned today?').fill('We counted to 50 with beads and sang the number song.');
    await shot('diary-write');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await go(`/students/${await idOf(page, 'Aarav Gaikwad')}?tab=diary`);
    await shot('diary-child');
  });
  await part('syllabus', async () => {
    await go('/syllabus');
    await shot('syllabus');
    await page
      .locator('main button.topic')
      .first()
      .evaluate((x) => x.closest('section, form').scrollIntoView({ block: 'start' }));
    await page.mouse.wheel(0, -80);
    await rest();
    await shot('syllabus-topics');
  });
  await part('book', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' }); // otherwise no page is turned
    await go('/syllabus');
    const open = page.locator('main').getByRole('link', { name: 'Open the book: Numbers up to 100' });
    await open.evaluate((x) => x.scrollIntoView({ block: 'center' }));
    await rest();
    await shot('book-topic');
    await open.click();
    await rest(1200);
    await turning(page, 0.93, 0.35);
    await page.screenshot({ path: path('img/book-turn.jpg'), type: 'jpeg', quality: 68 });
    console.log('book-turn');
    await page.mouse.up();
    await rest(900);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });
  await part('marks', async () => {
    await go('/marks');
    await shot('marks');
    await go('/marks/results?sectionId=18&term=S1');
    await shot('results-phone');
    await go('/students?sectionId=18');
    await tap('button', 'Give roll numbers');
    await shot('rolls');
    await tap('button', 'Cancel');
  });
  await part('child', async () => {
    const id = await idOf(page, 'Bhagyashree Lamani');
    await go(`/students/${id}`);
    await shot('child');
    await go(`/students/${id}?tab=health`);
    await tap('button', 'Add health check-up');
    await page.getByLabel('Height (cm)').fill('112');
    await page.getByLabel('Weight (kg)').fill('19.5');
    await page.getByLabel('Needs a doctor again').check();
    await page.getByLabel('What the doctor found').fill('Cannot read the board from the back. Eye test.');
    await shot('health-add');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await page
      .getByRole('alert')
      .getByRole('button')
      .click({ timeout: 2000 })
      .catch(() => {}); // "Saved" would cover the name
    await rest();
    await shot('health-child');
  });
  await part('search', async () => {
    await go('/');
    await tap('button', /^Search/);
    await page.getByRole('dialog').locator('input').first().fill('rahul');
    await page.getByRole('dialog').getByText(/Rahul/).first().waitFor();
    await shot('search-phone');
  });
  await part('me', async () => {
    await go('/me');
    await shot('me');
  });
  await part('offline', async () => {
    await go('/attendance/18');
    await context.setOffline(true);
    await page
      .getByRole('button', { name: /: Absent$/ })
      .nth(6)
      .click();
    await tap('button', 'Save attendance');
    await page
      .getByText(/Saved on this phone/)
      .first()
      .waitFor();
    await page.evaluate(() => globalThis.scrollTo(0, 0));
    await shot('offline');
    await context.setOffline(false);
  });
};

const forgetful = async ({ page, shot, part }) => {
  await part('calendar', async () => {
    await page.getByRole('link', { name: /Attendance was not taken/ }).click();
    await page.getByRole('button', { name: /^Date: / }).click();
    await page.getByRole('dialog').locator('[data-look=taken]').first().waitFor();
    await shot('calendar');
  });
};

// ---- The office
const office = async ({ page, shot, print, go, tap, part, rest }) => {
  await part('students', async () => {
    await go('/students');
    await shot('students');
    await tap('button', 'Add student');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Full name/).fill('Imran Solanky');
    await dialog.getByRole('combobox', { name: /^Class/ }).click();
    await page.getByRole('option', { name: 'Std 1 A' }).click();
    await shot('admit');
    await dialog.getByRole('button', { name: 'Save student' }).click();
    await dialog.getByText('Is this child already in the school records?').waitFor();
    await dialog.evaluate((el) => el.querySelector('.MuiDialogContent-root').scrollTo(0, 0));
    await shot('admit-known');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    const sure = page.getByRole('button', { name: /Leave without saving/ });
    if (await sure.isVisible().catch(() => false)) await sure.click();
  });
  await part('import', async () => {
    await go('/students/import');
    await page.locator('input[type=file]').setInputFiles(path('../../manual-qa/test-files/students-import-with-errors.xlsx'));
    await page.getByText('Ajay Borse').first().waitFor();
    await shot('import');
  });
  await part('leave', async () => {
    const id = await idOf(page, 'Vijay Lamani');
    await go(`/students/${id}?tab=details`);
    await tap('button', 'Mark as left school');
    await page.getByLabel('Reason').click();
    await page.getByRole('option', { name: 'Joined another school' }).click();
    await page.getByLabel('Joining school (if known)').fill('ZP School, Kalwa');
    await shot('leave');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Mark as left/ })
      .click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await go(`/students/${id}/certificate`);
    await rest(900);
    await print('certificate');
  });
  await part('register', async () => {
    await go('/attendance/register?section=18&period=month');
    await shot('register');
    await print('register-print', true);
    await go('/attendance/register?section=all&period=week');
    await shot('register-week');
  });
};

// ---- The principal
const principal = async ({ page, shot, print, go, tap, part, rest }) => {
  await part('dashboard', async () => {
    await shot('dashboard');
    await go('/attendance');
    await shot('attendance-all');
  });
  await part('results', async () => {
    await go('/marks/results?sectionId=all&term=S1');
    await shot('results-all');
    await go('/marks/results?sectionId=22&term=S1');
    await shot('results');
    await go('/marks/results/cards?sectionId=22&term=S1');
    await shot('cards');
    // The card of a whole year: last year has both semesters.
    await go('/years');
    await tap('button', 'Open this year');
    await rest();
    await page.getByRole('link', { name: 'Marks' }).first().click();
    await rest();
    await tap('tab', 'Results');
    await tap('link', /^Std 5 A/);
    await page.getByRole('combobox', { name: 'Term' }).click();
    await page.getByRole('option', { name: 'Whole year' }).click();
    await tap('link', 'All report cards');
    await rest(900);
    await page.addStyleTag({ content: '.print-page + .print-page { display: none }' }); // one card is enough
    await print('card-year');
    await tap('button', /^Back to/);
  });
  await part('followups', async () => {
    await go('/follow-ups');
    await shot('follow-ups');
  });
  await part('book', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' }); // otherwise no page is turned
    await go('/books');
    await shot('books');
    await go('/books/1?page=4');
    await rest(1200);
    await turning(page, 0.8, 0.62);
    await page.screenshot({ path: path('img/book-two.jpg'), type: 'jpeg', quality: 68 });
    console.log('book-two');
    await page.mouse.up();
    await rest(900);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });
  await part('syllabus', async () => {
    await go('/syllabus');
    await shot('syllabus-classes');
    await page
      .getByRole('main')
      .getByRole('link', { name: /Std 5 A/ })
      .click();
    await rest();
    await page.getByRole('main').getByRole('link', { name: 'Whole year' }).first().click();
    await rest();
    await tap('button', 'Edit the plan');
    await rest(800);
    await shot('syllabus-plan');
  });
  await part('setup', async () => {
    await go('/classes/18');
    await shot('class');
    await go('/staff?new=1');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Name|^Full name/).fill('Meena Pawar');
    await dialog.getByLabel('Mobile number').fill('9820011223');
    await dialog
      .getByRole('button', { name: /Save|Add/ })
      .last()
      .click();
    await page.getByText('Copy message').waitFor();
    await shot('staff-login');
    await page.keyboard.press('Escape');
    await go('/holidays');
    await shot('holidays');
    await go('/school?tab=look');
    await shot('look');
    await go('/audit');
    await shot('audit');
  });
  await part('find', async () => {
    await go('/dashboard');
    await page.keyboard.press('Control+k');
    await page.getByRole('dialog').locator('input').first().fill('health');
    await rest(900);
    await shot('search');
    await page.keyboard.press('Escape');
  });
  // Last: it makes the next year.
  await part('year', async () => {
    await go('/years/new');
    await shot('year-1');
    await tap('button', 'Next');
    await rest();
    await shot('year-2');
    await tap('button', 'Next');
    await rest();
    await page.getByRole('button', { name: 'Change single children' }).nth(1).click();
    await shot('year-3');
    await tap('button', 'Next');
    await rest();
    await shot('year-4');
    await tap('button', 'Create the new year');
    await page.getByRole('heading', { name: /is ready/ }).waitFor();
    await go('/years');
    await shot('years');
  });
};

const owner = async ({ page, shot, go, part }) => {
  await part('trust', async () => {
    await go('/school?tab=organization');
    await shot('trust');
    await page
      .locator('header')
      .getByRole('button', { name: /Signal|Thane/ })
      .first()
      .click();
    await shot('schools');
  });
};

await as('principal', PHONE, async ({ go, tap, shot, print, part, page, rest }) => {
  await part('card-form', async () => {
    await go('/marks/cards');
    await tap('tab', 'सहामाही');
    await page.locator('main a.row').first().click();
    await shot('card-form');
    await tap('link', 'Open report card');
    await rest(900);
    const paper = (n) =>
      page.addStyleTag({ content: `@media print { body { padding: 0 !important } .card-paper > div:not(:nth-child(${n})) { display: none } }` });
    const first = await paper(1);
    await print('card-cover');
    await first.evaluate((el) => el.remove());
    await paper(2);
    await print('card-lines');
  });
});
await as(null, PHONE, ({ shot, part }) => part('login', () => shot('login')));
await Promise.all([as('sunita', PHONE, teacher), as('kavita', PHONE, forgetful), as('clerk', DESK, office), as('owner', DESK, owner)]);
await as('principal', DESK, principal);
await browser.close();
console.log(failed ? `${failed} failed` : 'all taken');
process.exit(failed ? 1 : 0);
