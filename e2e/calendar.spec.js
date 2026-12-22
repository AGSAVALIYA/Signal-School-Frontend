import { expect, test } from '@playwright/test';
import { change, expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// The month calendars: a class's (which days were taken, which forgotten) and a child's. And the ways into the app.
const main = (page) => page.locator('main');
const dialog = (page) => page.getByRole('dialog');

test.use({ serviceWorkers: 'block' }); // its answers would pass by the changed ones below

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('a forgotten day is asked for, and the calendar of the class leads to any day', async ({ page }) => {
  await login(page, 'kavita@demo.test');
  const forgotten = main(page).getByRole('link', { name: /Attendance was not taken on 1 day/ });
  await expect(forgotten).toHaveCount(1);
  await forgotten.click();
  await expect(page).toHaveURL(/\/attendance\/\d+\?date=\d{4}-\d{2}-\d{2}$/);
  const date = new URL(page.url()).searchParams.get('date');
  await expect(page.getByRole('button', { name: 'Save attendance' })).toBeVisible();

  await page.getByRole('button', { name: /^Date: / }).click();
  await expect(dialog(page).getByRole('heading', { name: 'Std 3 A: which day?' })).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: /: Not taken$/ })).toHaveCount(1);
  await expect(dialog(page).locator('[aria-pressed=true]')).toHaveText(new RegExp(`^${Number(date.slice(8))}`));
  // The month before, full of days that were taken: one tap and its sheet is there.
  await dialog(page).getByRole('button', { name: 'Previous month' }).click();
  await dialog(page).locator('button[data-look=taken]').first().click();
  await expect(dialog(page)).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get('date')).not.toBe(date);
  await expect(main(page).locator('[role=group]').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('several forgotten days open the calendar', async ({ page }) => {
  await change(page, '**/api/v1/today', (b) => void (b.data.sections[0].missed = ['2026-12-17', '2026-12-18']));
  await login(page, 'sunita@demo.test');
  await main(page)
    .getByRole('link', { name: /not taken on 2 days/ })
    .click();
  await expect(dialog(page).getByRole('heading', { name: /which day/ })).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog(page)).toHaveCount(0);
});

test('the office sees which classes forgot a day', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await main(page)
    .getByRole('link', { name: /1 class did not take attendance on an earlier day/ })
    .click();
  await expect(page).toHaveURL(/\/attendance$/);
  await expect(main(page).getByRole('heading', { name: 'Attendance missing on earlier days' })).toBeVisible();
  await expect(
    main(page)
      .getByRole('link', { name: /Std 3 A.*Kavita Jadhav/ })
      .last(),
  ).toHaveAttribute('href', /\?date=/);
});

test('a child’s page opens with the studies: calendar, attendance and marks of the year; no family is written to', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/students');
  await main(page).locator('a.row').nth(2).click();
  const month = page.getByRole('region', { name: /^Attendance in / });
  await month.getByRole('button', { name: 'Previous month' }).click();
  await month
    .getByRole('button', { name: /: Present$/ })
    .first()
    .click();
  await expect(
    month.getByRole('link', { name: 'Open this day’s attendance' }).or(month.getByRole('link', { name: "Open this day's attendance" })),
  ).toHaveAttribute('href', /^\/attendance\/\d+\?date=\d{4}-\d{2}-\d{2}$/);
  const year = main(page).locator('section', { has: page.getByRole('heading', { name: /^School year \d{4}-\d{2}$/ }) });
  await expect(year.getByText(/^Attendance: \d+ of \d+ days \(\d+%\)$/)).toBeVisible();
  await expect(year.getByRole('columnheader', { name: 'Semester 1' })).toBeVisible();
  await expect(year.getByRole('row', { name: /^Maths/ })).toHaveText(/\d+ \/ \d+|[A-E]/);
  await expectNoHorizontalScroll(page);
  await expect(page.locator('a[href^="https://wa.me"], a[href^="tel:"]')).toHaveCount(0);
  await year.getByRole('link', { name: 'Open report card' }).click();
  await expect(page).toHaveURL(/\/report-card\/\d+\?term=S1$/);
  await page.goBack();
  // The family's number is one line of the details, not a button.
  await page.getByRole('tab', { name: 'Details' }).click();
  await expect(main(page).locator('a[href^="tel:"]').first()).toBeVisible();
});

test('one tap on the link from the office logs a new teacher in', async ({ page, browser }) => {
  // The office adds somebody (the answer is the test's own: people cannot be deleted again).
  await page.route('**/api/v1/users', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({
          status: 201,
          json: { data: { user: { id: 999999, name: 'New Teacher', phone: '9800000001', role: 'teacher' }, tempPassword: 'Abc&=#12+x' } },
        })
      : route.fallback(),
  );
  await login(page, 'principal@demo.test');
  await page.goto('/staff');
  await page.getByRole('button', { name: 'Add teacher or staff' }).click();
  await dialog(page).getByLabel(/^Name/).fill('New Teacher');
  await dialog(page).getByLabel('Mobile number').fill('9800000001');
  await dialog(page).getByRole('button', { name: 'Add' }).click();
  await page.evaluate(() => (navigator.clipboard.writeText = async (text) => void (window.copied = text)));
  await dialog(page).getByRole('button', { name: 'Copy message' }).click();
  await expect(page.getByText(/^Copied/)).toBeVisible();
  const message = await page.evaluate(() => window.copied);
  const link = new URL(/https?:\S+/.exec(message)[0]);
  expect(link.search).toBe(''); // the password stands where no server sees it

  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const phone = await context.newPage();
  await phone.goto(`/${link.hash}`);
  await expect(phone.getByLabel(/^Mobile number or email/)).toHaveValue('9800000001');
  await expect(phone.getByLabel(/^Password/)).toHaveValue('Abc&=#12+x');
  expect(new URL(phone.url()).hash).toBe('');
  // Used before: its password is no longer right.
  await phone.getByRole('button', { name: /^Log in$/ }).click();
  await expect(phone.getByText(/This link was used before/)).toBeVisible();
  await expect(phone.getByLabel(/^Password/)).toHaveValue('');

  await phone.goto('about:blank');
  await phone.goto(`/#${new URLSearchParams({ login: 'sunita@demo.test', password: 'password123' })}`);
  await phone.getByRole('button', { name: /^Log in$/ }).click();
  await expect(main(phone).getByRole('heading', { level: 1 })).toContainText('Sunita');
  await context.close();
});

test('a phone left open overnight shows the new day', async ({ page }) => {
  await page.clock.install();
  await login(page, 'sunita@demo.test');
  await expect(main(page).getByRole('heading', { level: 1 })).toContainText('Sunita');
  const again = page.waitForRequest('**/api/v1/today');
  await page.clock.runFor(1000);
  await page.clock.setSystemTime(Date.now() + 86400000);
  await page.clock.runFor(61000);
  await again;
});

test('everything a teacher needs stands in the bar below', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'the bar of the phone');
  await login(page, 'sunita@demo.test');
  const bar = page.locator('nav').last();
  await expect(bar.getByRole('link')).toHaveText(['Today', 'Attendance', 'Students', 'Syllabus', 'Marks']);
  await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
  await page.locator('header a[href="/me"]').click();
  await expect(page).toHaveURL(/\/me$/);
});
