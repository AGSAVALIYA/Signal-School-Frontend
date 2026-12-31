import { expect, test } from '@playwright/test';
import { change, expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// "All classes" in the attendance register: every class with all its children, the same as when it is opened alone.
test.use({ serviceWorkers: 'block' });
const PATH = '/attendance/register';
const main = (page) => page.locator('main');
const place = (page, id) => main(page).locator(`[data-section="${id}"]`);
const pagesOf = async (page) => (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type \/Page\b/g).length;
// Every line of a table as text.
const lines = (table) => table.locator('tr').evaluateAll((all) => all.map((tr) => [...tr.children].map((x) => x.textContent).join('|')));

test('all classes show every child with every day, on the screen and on paper', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'principal@demo.test');
  const answer = page.waitForResponse((r) => /api\/v1\/attendance\/register\?/.test(r.url()) && !/sectionId/.test(r.url()) && r.ok());
  await page.goto(`${PATH}?section=all`);
  const { sections } = (await (await answer).json()).data;
  const used = sections.filter((s) => s.children > 0);
  expect(used.length).toBeGreaterThan(3);
  await expect(main(page).locator('[data-section]')).toHaveCount(used.length);
  await expect(page.getByRole('button', { name: /^Print/ })).toBeEnabled();
  // Far down it is drawn when somebody comes there.
  const last = used.at(-1);
  await place(page, last.id).scrollIntoViewIfNeeded();
  for (const s of [used[0], last]) {
    await place(page, s.id).scrollIntoViewIfNeeded();
    await expect(place(page, s.id).getByRole('heading', { name: s.name, exact: true })).toBeVisible();
    await expect(place(page, s.id).locator('tbody tr:not(.foot)')).toHaveCount(s.children);
  }
  await expectNoHorizontalScroll(page);
  const inAll = await lines(place(page, last.id).locator('table'));
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(main(page).locator('[data-section] table')).toHaveCount(used.length);
  // One page for the whole school, then at least one for each class.
  if (test.info().project.name === 'desktop') expect(await pagesOf(page)).toBe(used.length + 1);
  await page.goto(`${PATH}?section=${last.id}`);
  await expect(main(page).locator('table tbody tr:not(.foot)')).toHaveCount(last.children);
  expect(await lines(main(page).locator('table'))).toEqual(inAll);
  expect(errors).toEqual([]);
});

test('all classes on one day and over the whole year', async ({ page }) => {
  const errors = watchErrors(page);
  const years = page.waitForResponse((r) => r.url().endsWith('/api/v1/academic-years') && r.ok());
  await login(page, 'principal@demo.test');
  const year = (await (await years).json()).data.find((y) => y.status === 'active');
  const answer = page.waitForResponse((r) => /api\/v1\/attendance\/register\?/.test(r.url()) && !/sectionId/.test(r.url()) && r.ok());
  await page.goto(`${PATH}?section=all&period=dates&from=${year.startDate}&to=${year.endDate}`);
  const first = (await (await answer).json()).data.sections.find((s) => s.children > 0);
  await place(page, first.id).scrollIntoViewIfNeeded();
  await expect(place(page, first.id).locator('thead th.month').first()).toBeVisible();
  await expect(place(page, first.id).locator('tbody tr:not(.foot)')).toHaveCount(first.children);
  await main(page).getByRole('radio', { name: 'Day', exact: true }).click();
  // A child with its word, or that nobody took attendance.
  await place(page, first.id).scrollIntoViewIfNeeded();
  await expect(
    place(page, first.id)
      .getByText(/^(Present|Absent|Attendance was not taken on this day|.*holiday.*|.*off.*)$/i)
      .first(),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test('a class that does not answer says so, and the others are there', async ({ page }) => {
  await login(page, 'principal@demo.test');
  let broken;
  await change(page, /api\/v1\/attendance\/register\?(?!.*sectionId)/, ({ data }) => {
    broken ??= data.sections.find((s) => s.children > 0).id;
  });
  await page.route(/api\/v1\/attendance\/register\?.*sectionId/, (route) =>
    new URL(route.request().url()).searchParams.get('sectionId') === String(broken)
      ? route.fulfill({ status: 500, json: { error: { code: 'INTERNAL' } } })
      : route.continue(),
  );
  await page.goto(`${PATH}?section=all`);
  await expect(main(page).locator('[data-section]').first()).toBeAttached();
  await place(page, broken).scrollIntoViewIfNeeded();
  await expect(place(page, broken).getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Print/ })).toBeDisabled(); // not without a class
  await expect(main(page).locator('[data-section] table').first()).toBeVisible();
});
