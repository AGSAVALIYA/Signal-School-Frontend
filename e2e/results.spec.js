import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// What the marks come to: a class, the whole school, the report cards of a class in one go. And roll numbers for a class.
let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));
const main = (page) => page.locator('main');
const phone = () => test.info().project.name === 'phone';
const choose = async (page, box, option) => {
  await main(page).getByRole('combobox', { name: box }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};
// The same marks for every child of the sheet, and saved.
async function enter(page, value) {
  const marks = main(page).getByRole('textbox', { name: /: Marks$/ });
  await expect(marks.first()).toBeVisible();
  for (const box of await marks.all()) await box.fill(value);
  await main(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Not saved yet')).toBeHidden();
  await expect(main(page).getByRole('button', { name: /^(Save|Saved)$/ })).toBeEnabled(); // it says "Saving…" until the answer is there
}
const child = (page, name) => main(page).getByRole('link', { name: new RegExp(name) });

test('a teacher sees what is missing, enters it, and the results are complete', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/marks');
  await main(page).getByRole('tab', { name: 'Results' }).click();
  await expect(main(page).getByRole('combobox', { name: 'Class' })).toHaveText('Std 1 A'); // the own class first
  await expect(main(page).getByText('Marks are still missing:')).toBeVisible();
  await expect(child(page, 'Aarav Gaikwad')).toBeVisible();
  await expectNoHorizontalScroll(page);

  // The missing subject leads to its sheet.
  await main(page)
    .getByRole('link', { name: /^Maths \(/ })
    .click();
  await expect(main(page).getByRole('combobox', { name: 'Subject' })).toHaveText('Maths');
  const sheet = page.url();
  await main(page).getByLabel('Maximum marks for everyone').fill('50');
  await main(page).getByRole('button', { name: 'Fill in' }).click();
  await enter(page, '30');
  await main(page).getByRole('tab', { name: 'Results' }).click();
  await expect(child(page, 'Aarav Gaikwad')).toBeVisible();
  await expect(main(page).getByText('Marks are still missing:')).toHaveCount(0);
  await expect(
    main(page)
      .getByText(/^\d+ \/ 250/)
      .first(),
  ).toBeVisible();

  // One child: the card with the total.
  await child(page, 'Aarav Gaikwad').click();
  await expect(page.getByRole('cell', { name: /^\d+ \/ 250 \(\d+%\)$/ })).toBeVisible();

  // Empty again, for the next run on this database.
  await page.goto(sheet);
  await expect(main(page).getByRole('combobox', { name: 'Subject' })).toHaveText('Maths');
  await enter(page, '');
});

test('the principal sees every class, and prints all report cards of one', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/marks/results?term=S1');
  await expect(main(page).getByRole('combobox', { name: 'Class' })).toHaveText('All classes');
  await expect(main(page).getByText('All marks are entered').first()).toBeVisible();
  await main(page)
    .getByRole('link', { name: /^Std 5 A/ })
    .click();
  await expect(main(page).getByRole('combobox', { name: 'Class' })).toHaveText('Std 5 A');
  await main(page).getByRole('link', { name: 'All report cards' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Report cards of Std 5 A' })).toBeVisible();
  const cards = main(page).getByRole('article');
  const count = await cards.count();
  expect(count).toBeGreaterThan(10);
  await expect(main(page).getByText(`${count} pages, one for each child`)).toBeVisible();
  await expectNoHorizontalScroll(page);
  if (!phone()) {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(count); // a page for each
  }
  await page
    .getByRole('button', { name: 'Back' })
    .or(page.getByRole('link', { name: 'Back' }))
    .click();
  await expect(main(page).getByRole('combobox', { name: 'Class' })).toHaveText('Std 5 A');
});

test('the office finds results in the menu; the whole year and Excel', async ({ page }) => {
  await login(page, 'clerk@demo.test');
  if (phone()) await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('link', { name: /^Results/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible();
  await choose(page, 'Class', 'Std 2 A');
  await choose(page, 'Term', 'Whole year');
  await expect(page).toHaveURL(/term=YEAR/);
  const file = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Download Excel' }).click();
  expect((await file).suggestedFilename()).toBe('results-Std 2 A-2026-27-YEAR.xlsx');
});

test('roll numbers are given for a whole class', async ({ page }) => {
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  await expect(main(page).getByRole('button', { name: 'Give roll numbers' })).toHaveCount(0); // only for one class
  await choose(page, 'Class', 'Std 7 A');
  const give = main(page).getByRole('button', { name: 'Give roll numbers' });
  await give.click();
  const dialog = page.getByRole('dialog', { name: 'Roll numbers of Std 7 A' });
  await dialog.getByRole('button', { name: 'Give numbers' }).click();
  await expect(page.getByText('Every child has a roll number already')).toBeVisible();
  await give.click();
  await dialog.getByRole('radio', { name: 'Everybody anew, girls first' }).check();
  await expect(dialog.getByText('The old numbers of this class are replaced.', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Give numbers' }).click();
  await expect(page.getByText(/^\d+ children got a roll number$/)).toBeVisible();
  await expect(dialog).toHaveCount(0);
});

test('who moves up is decided with attendance and result in sight', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/years/new');
  for (let i = 0; i < 2; i += 1) await page.getByRole('button', { name: 'Next' }).click();
  await main(page).getByRole('button', { name: 'Change single children' }).nth(2).click();
  await expect(
    main(page)
      .getByText(/^Attendance \d+%, Result \d+%$/)
      .first(),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});
