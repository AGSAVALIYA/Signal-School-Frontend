import { expect, test } from '@playwright/test';
import { change, expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// How one academic year follows another. The next year is really prepared here, and discarded again; the days between two
// years and the first weeks of a new one are played by changing the dates on their way to the page.
const main = (page) => page.locator('main');
const dialog = (page) => page.getByRole('dialog');
const YEARS = '**/api/v1/academic-years';
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

test.use({ serviceWorkers: 'block' }); // its answers would pass by the changed ones below

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('the next year is prepared, announced everywhere and can be discarded again', async ({ page }) => {
  test.slow();
  await login(page, 'principal@demo.test');
  await page.goto('/years');
  await main(page).getByRole('link', { name: 'Start new academic year' }).click();
  for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Next' }).click();
  await expect(main(page).getByText('Taken over from the old year')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Create the new year' }).click();
  await expect(page.getByRole('heading', { name: '2027-28 is ready' })).toBeVisible();

  // It begins on its first day. Until then nobody has to do anything, and nobody can prepare a second one.
  await page.getByRole('link', { name: 'Back to academic years' }).click();
  await expect(main(page).getByText('Starts by itself on 15 Jun 2027')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Start new academic year' })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await page.goto('/years/new');
  await expect(main(page).getByText('2027-28 is already prepared')).toBeVisible();

  // The office can admit children for it, into its classes.
  await page.goto('/students');
  await page.getByRole('button', { name: 'Add student' }).click();
  await expect(dialog(page).getByRole('button', { name: '2026-27', exact: true })).toHaveAttribute('aria-pressed', 'true');
  let asked;
  await page.route('**/api/v1/sections*', (route) => {
    asked = route.request().headers()['x-academic-year'];
    return route.continue();
  });
  await dialog(page).getByRole('button', { name: '2027-28, from 15 Jun' }).click();
  await dialog(page)
    .getByRole('combobox', { name: /^Class/ })
    .click();
  await expect(page.getByRole('option', { name: 'Std 1 A' })).toBeVisible();
  expect(Number(asked)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await dialog(page).getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/years');
  await main(page).getByRole('button', { name: 'Discard and prepare again' }).click();
  await expect(dialog(page).getByText(/back in the class of 2026-27/)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Discard and prepare again' }).click();
  await expect(main(page).getByText('2027-28')).toHaveCount(0);
  await expect(main(page).getByRole('link', { name: 'Start new academic year' })).toBeVisible();
});

test('when the year is over the principal is asked to prepare the next one, and nobody to take attendance', async ({ page, browser }) => {
  const over = (b) => void (b.data.find((y) => y.name === '2026-27').endDate = day(-3));
  await change(page, YEARS, over);
  await login(page, 'principal@demo.test');
  await expect(main(page).getByRole('heading', { name: 'Prepare the new school year' })).toBeVisible();
  await expect(main(page).getByText(/not taken/i)).toHaveCount(0);
  await expect(main(page).getByRole('link', { name: 'Start new academic year' })).toHaveAttribute('href', '/years/new');

  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const teacher = await context.newPage();
  await change(teacher, YEARS, over);
  await login(teacher, 'sunita@demo.test');
  await expect(main(teacher).getByText(/The school year 2026-27 ended on/)).toBeVisible();
  await expect(main(teacher).getByRole('link', { name: 'Take attendance' })).toHaveCount(0);
  await expect(main(teacher).getByRole('link', { name: 'Children in Std 1 A' })).toBeVisible();
  await context.close();
});

test('a prepared year is announced between two years', async ({ page }) => {
  await change(page, YEARS, (b) => {
    const now = b.data.find((y) => y.name === '2026-27');
    now.endDate = day(-3);
    b.data.unshift({ ...now, id: 999999, name: '2027-28', startDate: '2027-06-15', endDate: '2028-04-30', status: 'planned' });
  });
  await login(page, 'sunita@demo.test');
  await expect(main(page).getByText('2027-28 begins on 15 Jun 2027.', { exact: false })).toBeVisible();
});

test('marks of last year can be entered in the first weeks of the new one', async ({ page }) => {
  await change(page, YEARS, (b) => {
    b.data.find((y) => y.name === '2025-26').unlockedUntil = new Date(Date.now() + 20 * 86400000).toISOString();
  });
  await login(page, 'sunita@demo.test');
  await page.goto('/marks');
  await main(page)
    .getByRole('button', { name: /Marks of last year, 2025-26/ })
    .click();
  await expect(
    main(page)
      .getByText(/2025-26/)
      .first(),
  ).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Term' })).toHaveText('Annual');
  await page.getByRole('button', { name: 'Back to 2026-27' }).click();
  await expect(main(page).getByRole('button', { name: /Marks of last year/ })).toBeVisible();
});

test('children without a class are placed one by one', async ({ page }) => {
  let sent;
  const child = (n, name, more) => ({
    enrollmentId: n,
    studentId: n,
    studentName: name,
    grNumber: `SS-${n}`,
    fromSectionId: 18,
    fromSectionName: 'Std 1 A',
    action: 'promote',
    targetKey: '19',
    stayKey: '18',
    ...more,
  });
  await page.route('**/api/v1/academic-years/*/unplaced', (route) =>
    route.fulfill({
      json: {
        data: {
          sections: [
            { key: '18', gradeId: 2, name: 'Std 1 A' },
            { key: '19', gradeId: 3, name: 'Std 2 A' },
          ],
          promotions: sent ? [] : [child(9001, 'Clear Child'), child(9002, 'Open Child', { targetKey: null })],
        },
      },
    }),
  );
  await page.route('**/api/v1/academic-years/*/promotions', (route) => {
    sent = route.request().postDataJSON().items;
    return route.fulfill({ json: { data: { promoted: 1 } } });
  });
  await login(page, 'principal@demo.test');
  await page.goto('/years');
  await main(page)
    .getByRole('link', { name: /2 children have no class yet/ })
    .click();
  await expect(page).toHaveURL(/\/years\/\d+\/children$/);
  await expectNoHorizontalScroll(page);
  // Who is still open does not hold up the others.
  await main(page).getByRole('button', { name: 'Save for 1 child' }).click();
  await expect(page).toHaveURL(/\/years$/);
  expect(sent).toEqual([{ enrollmentId: 9001, action: 'promote', targetSectionId: 19, reason: null }]);
  await expect(main(page).getByText(/no class yet/)).toHaveCount(0);
});

test('a teacher cannot open the pages of the years', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  for (const path of ['/years', '/years/1/children']) {
    await page.goto(path);
    await expect(main(page).getByRole('heading', { name: /Academic years|without a class/ })).toHaveCount(0);
  }
});
