import { expect, test } from '@playwright/test';
import { change, expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// The attendance register: any time, any class, on the screen, on paper and as Excel.
const PATH = '/attendance/register';
const main = (page) => page.locator('main');
const kind = (page, name) => main(page).getByRole('radio', { name, exact: true });
const next = (page, what) => main(page).getByRole('button', { name: `Next ${what}`, exact: true });
const previous = (page, what) => main(page).getByRole('button', { name: `Previous ${what}`, exact: true });
const query = (page) => Object.fromEntries(new URL(page.url()).searchParams);
const grid = (page) => main(page).getByRole('region');
const pad = (n) => String(n).padStart(2, '0');

// The school year of the demo data on screen, and a class of it.
let year;
let section;
async function open(page, who = 'principal@demo.test') {
  const years = page.waitForResponse((r) => r.url().endsWith('/api/v1/academic-years') && r.ok());
  await login(page, who);
  year = (await (await years).json()).data.find((y) => y.status === 'active');
  const classes = page.waitForResponse((r) => /\/api\/v1\/sections$/.test(r.url()) && r.ok());
  await page.goto(PATH);
  section = (await (await classes).json()).data.find((s) => s.name === 'Std 1 A');
  await expect(grid(page)).toBeVisible();
}

test.use({ serviceWorkers: 'block' }); // its answers would pass by the changed ones below

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('a teacher starts with this month of the own class and goes back and on in time', async ({ page }) => {
  await open(page, 'sunita@demo.test');
  await expect(main(page).getByRole('heading', { name: 'Attendance register' })).toBeVisible();
  await expect(main(page).getByRole('combobox', { name: 'Class' })).toHaveText('Std 1 A');
  await expect(kind(page, 'Month')).toBeChecked();
  const now = new Date();
  const month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  await expect(grid(page).locator('thead th.day')).toHaveCount(days);
  await expect(grid(page).getByRole('rowheader', { name: 'Present each day' })).toHaveCount(1);

  await previous(page, 'month').click();
  const before = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  expect(query(page).month).toBe(`${before.getFullYear()}-${pad(before.getMonth() + 1)}`);
  await next(page, 'month').click();
  expect(query(page).month).toBe(month);
  await expectNoHorizontalScroll(page);

  // The week around today, Monday to Sunday, and any day of it from the calendar.
  await kind(page, 'Week').click();
  await expect(grid(page).locator('thead th.day')).toHaveCount(7);
  await expect(grid(page).locator('thead th.day').first()).toContainText('Mon');
  await previous(page, 'week').click();
  const field = main(page).getByRole('button', { name: /^Week: \d+( \w+)? – \d+ \w+$/ });
  await field.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Previous month' }).click();
  await dialog.locator('button[data-look=taken]').first().click();
  await expect(dialog).toHaveCount(0);
  const picked = query(page).day;
  await expect(grid(page).locator('thead th.day')).toHaveCount(7);
  await expectNoHorizontalScroll(page);

  // The same day alone: one word for every child, and the way to its sheet. A reload shows the same.
  await kind(page, 'Day').click();
  await main(page)
    .getByRole('button', { name: /^Day: / })
    .click();
  await dialog.locator('button[data-look=taken]').first().click();
  const day = query(page).day;
  expect(day.slice(0, 7)).toBe(picked.slice(0, 7));
  await expect(main(page).getByRole('heading', { name: /^\d+ of \d+ came$/ })).toBeVisible();
  await expect(main(page).locator('a[href^="/students/"]').first()).toBeVisible();
  await expect(main(page).getByRole('link', { name: "Open this day's attendance" })).toHaveAttribute('href', new RegExp(`/attendance/\\d+\\?date=${day}$`));
  await page.reload();
  await expect(main(page).getByRole('heading', { name: /^\d+ of \d+ came$/ })).toBeVisible();
  expect(query(page)).toMatchObject({ period: 'day', day });
  await expectNoHorizontalScroll(page);
});

test('other dates: a whole year month by month, and dates that make no sense', async ({ page }) => {
  await open(page);
  await kind(page, 'Other dates').click();
  const [from, to] = ['From', 'To'].map((name) => main(page).getByLabel(name, { exact: true }));
  await expect(from).toHaveValue(year.startDate);
  await from.fill(year.startDate);
  await to.fill(year.endDate);
  await expect(grid(page).locator('thead th.month').first()).toHaveText(/^Jun$/);
  await expect(grid(page).locator('tbody td.month').first()).toHaveText(/^\d+% \d+\/\d+$/);
  await expect(grid(page).getByRole('rowheader', { name: 'Whole class' })).toBeVisible();
  expect(query(page)).toMatchObject({ period: 'dates', from: year.startDate, to: year.endDate });
  await expectNoHorizontalScroll(page);

  // The last day before the first: said at the field, and nothing is asked for.
  await page.waitForLoadState('networkidle');
  let asked = 0;
  page.on('request', (r) => (asked += r.url().includes('/attendance/register?') ? 1 : 0));
  await from.fill(year.endDate);
  await to.fill(year.startDate);
  await expect(to).toHaveAttribute('aria-invalid', 'true');
  await expect(main(page).getByText('This date is before the first one')).toBeVisible();
  await expect(main(page).getByRole('button', { name: 'Download Excel' })).toBeDisabled();
  await expect(main(page).locator('table')).toHaveCount(0);
  expect(asked).toBeLessThanOrEqual(1); // the last day alone, between the two changes
});

test('old links work, the arrows stop at the ends of the year, another year is said', async ({ page }) => {
  await open(page);
  await page.goto(`${PATH}?section=${section.id}&month=${year.startDate.slice(0, 7)}`);
  await expect(main(page).getByRole('combobox', { name: 'Class' })).toHaveText('Std 1 A');
  await expect(grid(page)).toBeVisible();
  await expect(previous(page, 'month')).toBeDisabled();
  await expect(next(page, 'month')).toBeEnabled();
  await main(page).getByRole('combobox', { name: 'Month' }).click();
  await page.getByRole('option').last().click();
  await expect(next(page, 'month')).toBeDisabled();
  expect(query(page).month).toBe(year.endDate.slice(0, 7));

  await page.goto(`${PATH}?section=${section.id}&month=2019-01`);
  await expect(main(page).getByText(`This is not in the school year ${year.name}`)).toBeVisible();
  await expect(main(page).locator('table')).toHaveCount(0);
});

test('all classes in one table; a class opens with the same time, and Back returns', async ({ page }) => {
  await open(page);
  await main(page).getByRole('combobox', { name: 'Class' }).click();
  await page.getByRole('option', { name: 'All classes' }).click();
  await previous(page, 'month').click();
  const { month } = query(page);
  const link = main(page).locator(`a[href*="section=${section.id}"]`);
  await expect(link).toBeVisible();
  await expect(main(page).getByText('Whole school').locator('visible=true')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await link.click();
  await expect(main(page).locator('[data-section]')).toHaveCount(0); // one class, no longer all
  await expect(grid(page)).toBeVisible();
  expect(query(page)).toMatchObject({ section: String(section.id), month });
  await page.goBack();
  await expect(link).toBeVisible();
  expect(query(page)).toMatchObject({ section: 'all', month });
});

test('Excel holds what is on screen, under the name of the server', async ({ page }) => {
  await open(page);
  const file = async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), main(page).getByRole('button', { name: 'Download Excel' }).click()]);
    expect(await download.failure()).toBeNull();
    return download.suggestedFilename();
  };
  await page.goto(`${PATH}?section=${section.id}&period=dates&from=${year.startDate}&to=${year.endDate}`);
  expect(await file()).toBe(`attendance-Std 1 A-${year.startDate}-to-${year.endDate}.xlsx`);
  await page.goto(`${PATH}?section=all&month=${year.startDate.slice(0, 7)}`);
  expect(await file()).toBe(`attendance-${year.startDate.slice(0, 7)}.xlsx`);
});

// Chrome writes the pages of a PDF in plain words: how many there are, and how large.
async function print(page) {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  const [, width, height] = /\/MediaBox \[\s*0 0 ([\d.]+) ([\d.]+)/.exec(pdf).map(Number);
  return { pages: pdf.match(/\/Type \/Page\b/g).length, lies: width > height };
}
// Nothing is wider than the paper, and only the register is printed.
async function onPaper(page, millimetres) {
  await page.emulateMedia({ media: 'print' });
  const before = page.viewportSize();
  await page.setViewportSize({ width: Math.round((millimetres * 96) / 25.4), height: 700 });
  const found = await page.evaluate(() => {
    const table = document.querySelector('table.paper').getBoundingClientRect();
    const seen = [...document.querySelectorAll('button, header, nav, input, h1, [role=radiogroup]')].filter((x) => x.checkVisibility()).length;
    return {
      over: table.right - innerWidth,
      seen,
      percent: document.querySelector('table.paper thead tr:last-child th:last-child').getBoundingClientRect().right - innerWidth,
    };
  });
  expect(found.seen, 'menus, buttons and fields on paper').toBe(0);
  expect(found.over).toBeLessThanOrEqual(0.5);
  expect(found.percent).toBeLessThanOrEqual(0.5);
  await page.setViewportSize(before);
  await page.emulateMedia({ media: null });
}

test('a month is printed on one lying page, up to 40 children; 60 take two', async ({ page }) => {
  let children = 0;
  await change(page, '**/api/v1/attendance/register?*', ({ data }) => {
    if (!children) return;
    const names = ['Chandrashekhar Venkataramana Subramaniam Iyer', 'क्षितिजा लक्ष्मीनारायण विश्वनाथ कुलकर्णी', 'ધર્મિષ્ઠાબેન જગદીશચંદ્ર પ્રજાપતિ', 'Om Pawar'];
    const some = data.students;
    data.students = Array.from({ length: children }, (_, i) => ({ ...some[i % some.length], studentId: i + 1, rollNumber: i + 1, name: names[i % 4] }));
    for (const s of data.students) s.totals.percent = 100;
  });
  await open(page);
  await page.goto(`${PATH}?section=${section.id}`);
  await expect(grid(page)).toBeVisible();
  expect(await print(page)).toEqual({ pages: 1, lies: true });
  await onPaper(page, 277);
  for (const [n, pages] of [
    [40, 1],
    [60, 2],
  ]) {
    children = n;
    await page.reload();
    await expect(grid(page).locator('tbody tr')).toHaveCount(n + 1);
    expect(await print(page), `${n} children`).toEqual({ pages, lies: true });
    await onPaper(page, 277);
  }
});

test('a day and a week are printed upright, on one page', async ({ page }) => {
  await open(page);
  await page.goto(`${PATH}?section=${section.id}&period=week`);
  await expect(grid(page)).toBeVisible();
  expect(await print(page)).toEqual({ pages: 1, lies: false });
  await onPaper(page, 186);
  await page.goto(`${PATH}?section=all&period=day`);
  await expect(main(page).locator(`a[href*="section=${section.id}"]`)).toBeVisible();
  await expect(main(page).getByRole('button', { name: /^Print/ })).toBeEnabled();
  // The whole school, then a page for each class.
  expect(await print(page)).toEqual({ pages: 1 + (await main(page).locator('[data-section]:not(.no-print)').count()), lies: false });
  await onPaper(page, 186);
});
