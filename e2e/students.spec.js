import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers.js';
import { isAadhaar } from '../src/features/students/aadhaar.js';

// Children these tests add. The number keeps two runs on the same database apart.
const newName = (what) => `Fork A ${what} ${Date.now().toString(36)}`;
const rows = (page) => page.locator('main a:is(.row, .open)');

async function choose(page, scope, label, option) {
  await scope.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

// The next request to `url` reaches the server, but its answer is lost on the way back.
const loseAnswer = (page, url) =>
  page.route(
    url,
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );

// Adds a child through the form and opens its page.
async function addChild(page, name, className = 'Std 1 A') {
  await page.goto('/students');
  await page.getByRole('button', { name: 'Add student' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Full name/).fill(name);
  await choose(page, dialog, /^Class/, className);
  await dialog.getByRole('button', { name: 'Save student' }).click();
  // Children of an earlier run have similar names, so the form may ask first.
  const anyway = dialog.getByRole('button', { name: 'No, add as a new child' });
  await expect(anyway.or(page.getByText(`${name} added`, { exact: false }))).toBeVisible();
  if (await anyway.isVisible()) await anyway.click();
  await expect(dialog).toBeHidden();
  await page.getByLabel('Search', { exact: true }).fill(name);
  await expect(rows(page)).toHaveCount(1);
  await rows(page).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

// A made-up number that no child has yet, with the last digit that makes it right.
const newAadhaar = () => {
  const start = `2${String(Date.now()).slice(-6)}${String(Math.random()).slice(2, 6)}`;
  return [...'0123456789'].map((d) => start + d).find(isAadhaar);
};

test('the list keeps its filters, and says what to do when nothing matches', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  const answer = page.waitForResponse((r) => /\/students\?.*sectionId=\d/.test(r.url()));
  await choose(page, page, 'Class', 'Std 2 A');
  await expect(page).toHaveURL(/sectionId=\d+/);
  const { name } = (await (await answer).json()).data[0];
  await expect(rows(page).first().locator('b')).toHaveText(name);
  // One class is chosen: its name is not repeated on every line.
  await expect(rows(page).first()).not.toContainText('Std 2 A');
  await page.getByLabel('Search', { exact: true }).fill(name);
  await expect(page).toHaveURL(/q=/);
  await expect(rows(page).first()).toHaveAttribute('href', /^\/students\/\d+$/);

  // Opening a child and coming back, or reloading, shows the same list.
  await rows(page).first().click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Search', { exact: true })).toHaveValue(name);
  await page.reload();
  await expect(page.getByLabel('Search', { exact: true })).toHaveValue(name);
  await expect(page.getByRole('combobox', { name: 'Class' })).toHaveText('Std 2 A');

  await page.getByLabel('Search', { exact: true }).fill('zzzzzz');
  await expect(page.getByText('No child matches this search')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Show all children' }).click();
  await expect(page).toHaveURL(/\/students$/);
  await expect(rows(page).first()).toBeVisible();

  // On a phone the other filters open on demand, and stay open while one of them is in use.
  const status = page.getByRole('combobox', { name: 'Status' });
  const more = page.getByRole('button', { name: 'More filters' });
  if (await more.isVisible()) {
    await expect(status).toBeHidden();
    await more.click();
  }
  await choose(page, page, 'Status', 'Left school');
  await expect(page).toHaveURL(/status=left/);
  await page.reload();
  await expect(status).toHaveText('Left school');
  expect(errors).toEqual([]);
});

test('a child whose saving seemed to fail is added once, with the last correction', async ({ page }) => {
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  await page.getByRole('button', { name: 'Add student' }).click();
  const dialog = page.getByRole('dialog');
  const name = newName('Lost');
  await dialog.getByLabel(/^Full name/).fill(name);
  await choose(page, dialog, /^Class/, 'Std 2 A');
  await loseAnswer(page, '**/api/v1/students');
  const save = dialog.getByRole('button', { name: /^(Save student|No, add as a new child)$/ });
  const noInternet = page.getByText('No internet', { exact: false }).first();
  await save.click();
  // Children of an earlier run have similar names, so the form may ask first.
  const asks = dialog.getByText('already', { exact: false });
  await expect(asks.or(noInternet).first()).toBeVisible();
  if (!(await noInternet.isVisible())) await save.click();
  await expect(noInternet).toBeVisible();
  await dialog.getByLabel('Parent / guardian name').fill('Corrected Guardian');
  await save.click();
  await expect(dialog).toBeHidden();
  await page.getByLabel('Search', { exact: true }).fill(name);
  await expect(rows(page)).toHaveCount(1);
  await rows(page).click();
  await page.getByRole('tab', { name: 'Details' }).click();
  await expect(page.getByText('Corrected Guardian', { exact: false }).first()).toBeVisible();
});

test('a problem hidden under "More details" is shown, and pressing Enter twice adds one child', async ({ page }) => {
  const errors = watchErrors(page);
  const sent = [];
  page.on('request', (r) => r.method() === 'POST' && r.url().endsWith('/api/v1/students') && sent.push(r.url()));
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  await page.getByRole('button', { name: 'Add student' }).click();
  const dialog = page.getByRole('dialog');
  const name = newName('Enter');
  await dialog.getByLabel(/^Full name/).fill(name);
  await choose(page, dialog, /^Class/, 'Std 2 A');
  const more = dialog.getByRole('button', { name: /^More details/ });
  const aadhaar = dialog.getByLabel(/Aadhaar/);
  await more.click();
  await aadhaar.fill('12');
  await more.click();
  await expect(aadhaar).toBeHidden();
  await dialog.getByRole('button', { name: 'Save student' }).click();
  await expect(aadhaar).toBeFocused();
  await expect(aadhaar).toBeInViewport();
  await expect(dialog.getByText('This is not a correct Aadhaar number', { exact: false })).toBeVisible();
  expect(sent).toHaveLength(0);

  await aadhaar.fill(newAadhaar());
  await dialog.getByLabel(/^Full name/).press('Enter');
  const anyway = dialog.getByRole('button', { name: 'No, add as a new child' });
  await expect(anyway.or(page.getByText(name, { exact: false }))).toBeVisible();
  if (await anyway.isVisible()) {
    // A slow answer, and an impatient second tap.
    await page.route('**/api/v1/students', async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.continue();
    });
    await dialog.getByLabel(/^Full name/).press('Enter');
    await dialog.getByLabel(/^Full name/).press('Enter');
  }
  await expect(dialog).toBeHidden();
  expect(sent).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('office marks a child as left, corrects the record and re-admits the child', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  const name = newName('Leaver');
  await addChild(page, name, 'Std 2 A');
  await expect(page.getByText('No marks yet')).toBeVisible();
  await page.getByRole('tab', { name: 'Past years' }).click();
  await expect(page.getByText('No other year at this school')).toBeVisible();
  await page.getByRole('tab', { name: 'Details' }).click();
  await page.getByRole('button', { name: 'Mark as left school' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Mark as left school' }).click();
  await expect(dialog.getByText('Please choose a reason')).toBeVisible();
  await choose(page, dialog, 'Reason', 'Family moved away');
  await dialog.getByRole('button', { name: 'Mark as left school' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/^Left school, .*, Family moved away$/)).toBeVisible();

  await page.getByRole('button', { name: 'Edit student' }).click();
  await dialog.getByLabel('Parent / guardian name').fill('Test Guardian');
  await dialog.getByRole('button', { name: 'Save student' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('main').getByText('Test Guardian').first()).toBeVisible();

  await page.getByRole('button', { name: 'Re-admit' }).click();
  await choose(page, dialog, 'Class', 'Std 3 A');
  await dialog.getByRole('button', { name: 'Re-admit' }).click();
  await expect(page.getByText(`${name} is back in Std 3 A`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark as left school' })).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test('a child who left in an earlier year can be edited, and shows the right months', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  await page.goto('/students?q=Aarav+Shaikh&allYears=true&status=left');
  await rows(page).first().click();
  await page.getByRole('button', { name: 'Edit student' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('combobox', { name: /^Class/ })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Save student' }).click();
  await expect(dialog).toBeHidden();

  // The calendar opens at the last month in school, not at an empty one.
  const month = page.getByRole('region', { name: /^Attendance in April \d{4}$/ });
  await expect(month).toBeVisible();
  await expect(month.getByRole('button', { name: /: Present$/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled();
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(page.getByRole('region', { name: /^Attendance in March \d{4}$/ })).toBeVisible();

  // The tab is part of the address.
  await page.getByRole('tab', { name: 'Past years' }).click();
  await expect(page).toHaveURL(/tab=history/);
  await page.reload();
  // Only the other years: this one stands under Studies.
  const open = page.getByRole('button', { name: 'Open this year' });
  await expect(open.first()).toBeVisible();
  expect(await page.locator('main section').count()).toBe(await open.count());
  await open.first().click();
  await expect(page.getByRole('tab', { name: 'Studies' })).toHaveAttribute('aria-selected', 'true');
  await expect(
    page
      .locator('main')
      .getByText(/^Std 4 A/)
      .first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('a second diary note for the same day does not wipe out the first', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await addChild(page, newName('Diary'));
  await page.getByRole('tab', { name: 'Diary' }).click();
  const add = page.getByRole('button', { name: 'Add a note about this child' });
  const dialog = page.getByRole('dialog');
  const note = dialog.getByLabel('What did you notice?');
  await add.click();
  await note.fill('   ');
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  await note.fill('Reads short words');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('main').getByText('Reads short words')).toBeVisible();

  await add.click();
  await expect(note).toHaveValue('Reads short words');
  await note.fill('Reads short words. Helps others.');
  // Escape asks first: nothing typed is lost by accident.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Stay here' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('main').getByText('Reads short words. Helps others.')).toBeVisible();
  await expectNoHorizontalScroll(page);

  const card = page.locator('main article', { hasText: 'Reads short words' });
  await card.getByRole('button', { name: /^Delete: / }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('main').getByText('Reads short words')).toBeHidden();
  expect(errors).toEqual([]);
});

test('the phone’s back button closes the open dialog and stays on the page', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await page.goto('/students');
  await rows(page).first().click(); // the teacher's own class
  await page.getByRole('tab', { name: 'Diary' }).click();
  await page.getByRole('button', { name: 'Add a note about this child' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // Nothing typed: closes without a question.
  await page.evaluate(() => window.history.back());
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/students\/\d+\?tab=diary$/);

  await page.getByRole('button', { name: 'Add a note about this child' }).click();
  await dialog.getByLabel('What did you notice?').fill('Typed, not saved');
  await page.evaluate(() => window.history.back());
  await page.getByRole('button', { name: 'Stay here' }).click();
  await expect(dialog.getByLabel('What did you notice?')).toHaveValue('Typed, not saved');
  await page.evaluate(() => window.history.back());
  await page.getByRole('button', { name: 'Leave without saving' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/students\/\d+\?tab=diary$/);
  expect(errors).toEqual([]);
});

test('a health check-up with an impossible height is refused in the form', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  await addChild(page, newName('Health'), 'Std 2 A');
  await page.getByRole('tab', { name: 'Health' }).click();
  await page.getByRole('button', { name: 'Add health check-up' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Height (cm)').fill('5');
  await expect(dialog.getByText('Enter a number from 30 to 250')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  await dialog.getByLabel('Height (cm)').fill('112.5');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Height: 112.5 cm')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Excel import survives a bad connection and lists what is left to correct', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  await page.goto('/students/import');
  const name = newName('Import');
  const csv = [
    'name,class,gender,date_of_birth,guardian_name,guardian_phone',
    `${name} One,Std 2 A,F,15/06/2018,G,`,
    `${name} Two,Std 2 A,M,16/06/2018,G,`,
    `${name} Bad,Std 99 Z,M,31/02/2018,G,`,
  ].join('\n');
  await page.route('**/students-import/preview', (r) => r.abort(), { times: 1 });
  await page.locator('input[type=file]').setInputFiles({ name: 'children.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.getByText('File: children.csv')).toBeVisible();
  await page.getByRole('button', { name: 'Check this file again' }).click();
  await expect(page.getByText('2 of 3 rows are ready.', { exact: false })).toBeVisible();
  await expect(page.getByText(`${name} Bad, Std 99 Z`)).toBeVisible();
  await expect(page.getByText(/Class: Class not found\. Date of birth: Wrong date/)).toBeVisible();
  await page.getByRole('tab', { name: 'Ready (2)' }).click();
  await expect(page.getByText(`${name} One, Std 2 A`)).toBeVisible();

  // The server saves the children, but its answer never arrives: importing again must not add them twice.
  await loseAnswer(page, '**/api/v1/students-import');
  await page.getByRole('button', { name: 'Import 2 students' }).click();
  await expect(page.getByText('No internet', { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Import 2 students' }).click();
  await expect(page.getByText('These rows were not imported.', { exact: false })).toBeVisible();
  await expect(page.getByText(`${name} Bad, Std 99 Z`)).toBeVisible();
  await expect(page.getByText(`${name} One`)).toBeHidden();
  await expectNoHorizontalScroll(page);

  // The office corrects the file and chooses it whole again: only the corrected child is new.
  const corrected = csv.replace('Std 99 Z,M,31/02/2018', 'Std 2 A,M,28/02/2018');
  await page.locator('input[type=file]').setInputFiles({ name: 'children.csv', mimeType: 'text/csv', buffer: Buffer.from(corrected) });
  await expect(page.getByText('2 children of this file are already in the class', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Import 1 student' }).click();
  await page.getByRole('link', { name: 'See the students' }).click();
  await page.getByLabel('Search', { exact: true }).fill(name);
  await expect(rows(page)).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('marks typed while saving are kept, and leaving unsaved marks asks first', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'principal@demo.test');
  await page.goto('/marks?term=ANNUAL');
  await choose(page, page, 'Class', 'Std 3 A');
  await expect(page).toHaveURL(/sectionId=\d+.*term=ANNUAL/);
  await expect(page.getByRole('combobox', { name: 'Class' })).toHaveText('Std 3 A');
  const marks = page.getByRole('textbox', { name: /: Marks$/ });
  const max = page.getByRole('textbox', { name: /: Out of$/ });
  const save = page.getByRole('button', { name: 'Save', exact: true });
  const value = String(10 + Math.floor(Math.random() * 30));
  await expect(marks.first()).toBeVisible();
  await max.first().fill('50');
  await marks.first().fill(value);
  await max.nth(1).fill('50');
  await marks.nth(1).fill('');
  // Enter goes to the next child.
  await marks.first().press('Enter');
  await expect(marks.nth(1)).toBeFocused();

  await page.route('**/api/v1/marks', async (route) => {
    if (route.request().method() === 'PUT') await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  const answer = page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().endsWith('/api/v1/marks'));
  await save.click();
  await marks.nth(1).fill('7');
  expect((await answer).ok()).toBe(true);
  await expect(marks.first()).toHaveValue(value);
  await expect(marks.nth(1)).toHaveValue('7');
  await expect(page.getByText('Not saved yet')).toBeVisible();

  await choose(page, page, 'Term', 'Semester 1');
  await page.getByRole('button', { name: 'Stay here' }).click();
  await expect(marks.nth(1)).toHaveValue('7');
  await save.click();
  await expect(page.getByRole('status').getByText('Saved', { exact: true })).toBeVisible(); // the button turned into a tick
  await expect(page.getByText('Not saved yet')).toBeHidden();
  await expect(save).toBeEnabled(); // it says "Saving…" until the answer is there
  await page.reload();
  await expect(marks.nth(1)).toHaveValue('7');
  await expect(page.getByRole('combobox', { name: 'Class' })).toHaveText('Std 3 A');

  // From the marks to the printable report card and back to the same sheet.
  await page
    .getByRole('link', { name: /^Report card of / })
    .nth(1)
    .click();
  await expect(page.getByRole('combobox', { name: 'Term' })).toHaveText('Annual');
  await expect(page.getByRole('cell', { name: '7 / 50', exact: true })).toBeVisible();
  await expect(page).toHaveTitle(/^Report card, /);
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(marks.nth(1)).toHaveValue('7');
  expect(errors).toEqual([]);
});

test('certificate and report card say what is wrong instead of showing an empty page', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  // Still studying: nothing to print yet.
  await page.goto('/students');
  const href = await rows(page).first().getAttribute('href');
  const name = await rows(page).first().locator('b').innerText();
  await page.goto(`${href}/certificate`);
  await expect(page.getByText('This child is still studying here.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: /Print/ })).toBeDisabled();
  await page.getByRole('link', { name: "Open the child's page" }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

  // No connection: a message with "Try again", and it works afterwards.
  await page.route('**/history', (r) => r.abort());
  await page.goto(`${href}/certificate`);
  const again = page.getByRole('button', { name: 'Try again' });
  await expect(again).toBeVisible({ timeout: 20000 });
  await page.unroute('**/history');
  await again.click();
  await expect(page.getByRole('table')).toBeVisible();

  await page.goto('/students?q=Aarav+Shaikh&allYears=true&status=left');
  const left = await rows(page).first().getAttribute('href');
  await page.goto(`/report-card/${left.split('/').at(-1)}?term=nonsense`);
  await expect(page.getByText(/^This child is not in any class in /)).toBeVisible();
  expect(errors).toEqual([]);
});

test('the whole Aadhaar number: entered once, hidden, shown on request to the office only', async ({ page, browser }) => {
  const errors = watchErrors(page);
  const number = newAadhaar();
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  await page.getByRole('button', { name: 'Add student' }).click();
  const dialog = page.getByRole('dialog');
  const name = newName('Aadhaar');
  await dialog.getByLabel(/^Full name/).fill(name);
  await choose(page, dialog, /^Class/, 'Std 1 A');
  await dialog.getByRole('button', { name: /^More details/ }).click();
  await dialog.getByLabel('Aadhaar number').fill(number);
  await dialog.getByRole('button', { name: 'Save student' }).click();
  const anyway = dialog.getByRole('button', { name: 'No, add as a new child' });
  await expect(anyway.or(page.getByText(name, { exact: false })).first()).toBeVisible();
  if (await anyway.isVisible()) await anyway.click();
  await expect(dialog).toBeHidden();
  await page.getByLabel('Search', { exact: true }).fill(name);
  await expect(rows(page)).toHaveCount(1);
  await rows(page).click();
  await page.getByRole('tab', { name: 'Details' }).click();
  const hidden = page.getByText(`XXXX XXXX ${number.slice(-4)}`);
  await expect(hidden).toBeVisible();
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await expect(page.getByText(number.replace(/(\d{4})(?=\d)/g, '$1 '))).toBeVisible();
  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  await expect(hidden).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Another change leaves it alone.
  await page.getByRole('button', { name: 'Edit student' }).click();
  await expect(dialog.getByLabel('Aadhaar number')).toHaveValue(`XXXX XXXX ${number.slice(-4)}`);
  await dialog.getByLabel('Address').fill('Teen Hath Naka');
  await dialog.getByRole('button', { name: 'Save student' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Teen Hath Naka')).toBeVisible();
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await expect(page.getByText(number.replace(/(\d{4})(?=\d)/g, '$1 '))).toBeVisible();

  // Their class teacher sees the last 4 digits only.
  const context = await browser.newContext();
  const teacher = await context.newPage();
  await login(teacher, 'sunita@demo.test');
  await teacher.goto(page.url());
  await expect(teacher.getByText(`XXXX XXXX ${number.slice(-4)}`)).toBeVisible();
  await expect(teacher.getByRole('button', { name: 'Show', exact: true })).toHaveCount(0);
  await context.close();
  expect(errors).toEqual([]);
});
