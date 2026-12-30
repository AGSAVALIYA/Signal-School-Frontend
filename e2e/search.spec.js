import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// One box that finds everything: children, classes, lessons, people, and every page, tab and setting of the app.
test.use({ serviceWorkers: 'block' });
const dialog = (page) => page.getByRole('dialog', { name: 'Search' });
const field = (page) => dialog(page).getByRole('searchbox');
const first = (page) => dialog(page).locator('a.row').first();
const lit = (page) => page.locator('[data-found]');
const isPhone = (page) => page.viewportSize().width < 700;

async function openSearch(page) {
  await expect(page.locator('header')).toBeVisible(); // logged in
  if (isPhone(page))
    await page
      .locator('header')
      .getByRole('button', { name: /^Search/ })
      .click();
  else await page.keyboard.press('Control+k');
  await expect(field(page)).toBeFocused();
}
async function type(page, text) {
  await openSearch(page);
  await field(page).fill(text);
}

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('opens from the bar and the keyboard, and closes again', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await openSearch(page);
  await expect(dialog(page).getByRole('heading', { name: 'Often needed' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  if (isPhone(page)) {
    // The phone's Back closes the search, not the page.
    await page.locator('nav').getByRole('link', { name: 'Students' }).click();
    await expect(page).toHaveURL(/students/);
    await openSearch(page);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL(/students/);
  } else {
    await page.goto('/students');
    await page.getByRole('main').getByRole('searchbox').press('/'); // somebody is writing
    await expect(dialog(page)).toHaveCount(0);
    await page.getByRole('heading', { level: 1 }).click();
    await page.keyboard.press('/');
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue('');
    await page.mouse.click(5, 400); // beside it
    await expect(dialog(page)).toHaveCount(0);
  }
});

test('finds a child, and with one more word its tab', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await type(page, 'geeta naik');
  await expect(first(page)).toContainText('Geeta Naik');
  await expect(dialog(page).getByRole('group', { name: 'Go to: Geeta Naik' }).getByRole('link')).toHaveText([
    'Diary',
    'Health',
    'Details',
    'Past years',
    'Report card',
  ]);
  await field(page).fill('geeta naik health');
  await expect(first(page)).toContainText('Geeta Naik, Health');
  await field(page).press('Enter');
  await expect(page).toHaveURL(/\/students\/\d+\?tab=health$/);
  await expect(page.getByRole('tab', { name: 'Health' })).toHaveAttribute('aria-selected', 'true');

  // Opened before: it is offered again, by its name, although only its number was kept.
  await page.reload();
  await openSearch(page);
  await expect(dialog(page).getByRole('heading', { name: 'Opened last' })).toBeVisible();
  await expect(first(page)).toContainText('Geeta Naik, Health');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('Geeta');
});

test('whoever types and presses Enter at once gets what was typed', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await type(page, 'anjali');
  await expect(first(page)).toContainText('Anjali');
  await field(page).fill('harsh more');
  await field(page).press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Harsh More' })).toBeVisible();
});

test('leads to a class, its marks and its register', async ({ page }) => {
  await login(page, 'principal@demo.test');
  for (const [text, line, address] of [
    ['class 5', 'Std 5 A', /\/classes\/\d+$/],
    ['5a marks', 'Std 5 A, Marks', /\/marks\?sectionId=\d+/],
    ['1a register', 'Std 1 A, Register', /\/attendance\/register\?period=month&section=\d+/],
    ['maths 5a', 'Maths', /\/syllabus\/subjects\/\d+$/],
  ]) {
    await type(page, text);
    await expect(first(page)).toContainText(line);
    await first(page).click();
    await expect(page, text).toHaveURL(address);
    await expect(dialog(page)).toHaveCount(0);
  }
});

test('a setting on a long page comes into sight, lights up and has the cursor', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await type(page, 'sunday');
  await expect(first(page)).toContainText('Weekly holidays');
  await expect(first(page)).toContainText('In School settings');
  await first(page).click();
  await expect(lit(page)).toContainText('Weekly holidays');
  await expect(lit(page)).toBeInViewport();
  await expect(page.getByRole('checkbox', { name: 'Monday' })).toBeFocused();
  await expect(lit(page)).toHaveCount(0); // a moment later all is as before
  await expect(page.getByRole('checkbox', { name: 'Monday' })).toBeInViewport();

  // On the page that is open already, too.
  await type(page, 'udise');
  await first(page).click();
  await expect(page.getByLabel('UDISE code')).toBeFocused();
  await expect(lit(page)).toBeInViewport();

  // Going back does not light it up again.
  await page.goBack();
  await expect(page).toHaveURL(/dashboard/);
  await page.goForward();
  await expect(page.getByLabel('UDISE code')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(lit(page)).toHaveCount(0);

  // An action opens its form.
  await type(page, 'new admission');
  await field(page).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Add student' })).toBeVisible();
});

test('a topic opens its subject with the chapter unfolded', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await type(page, 'plants around');
  await expect(first(page)).toContainText(/Std \d A, .+, chapter Plants and animals/);
  await first(page).click();
  await expect(lit(page)).toContainText('Plants around us');
  await expect(lit(page)).toBeInViewport();
  await expect(page.getByRole('button', { name: /^Plants and animals/ })).toHaveAttribute('aria-expanded', 'true');
});

test('a found holiday lights up in the list', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await type(page, 'christmas');
  await expect(first(page)).toContainText('Christmas');
  await first(page).click();
  await expect(page).toHaveURL(/\/holidays$/);
  await expect(lit(page)).toContainText('Christmas');
  await expect(lit(page)).toBeInViewport();
});

test('a teacher finds the own work, and nothing that only the office may open', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await type(page, '1a attendance');
  await expect(first(page)).toContainText('Std 1 A, Attendance');
  for (const office of ['weekly holidays', 'rahul verma', 'add teacher or staff', 'reset password']) {
    await field(page).fill(office);
    await expect(dialog(page).getByRole('status')).toContainText(/results?|Nothing found/);
    await expect(dialog(page).locator('a[href^="/school"], a[href^="/staff"], a[href^="/classes"]')).toHaveCount(0);
  }
  await field(page).fill('homework');
  await first(page).click();
  await expect(lit(page)).toContainText('Class diary');
});

test('forgives a wrong letter, and says so for a name', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await type(page, 'passward');
  await expect(first(page)).toContainText('Change password');
  await field(page).fill('rahool');
  await expect(dialog(page).getByText('Nothing is called “rahool”. Perhaps you mean:')).toBeVisible();
  await expect(first(page)).toContainText('Rahul');
  await field(page).fill('qqqqqq');
  await expect(dialog(page).getByText('Nothing found for “qqqqqq”').last()).toBeVisible();
});

test('finds in Hindi, by Hindi and English words, and names in both scripts', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/me');
  await page.getByRole('radio', { name: 'हिंदी' }).click();
  await expect(page.locator('main').getByText('भाषा', { exact: true })).toBeVisible();
  const box = page.getByRole('dialog').getByRole('searchbox');
  const top = page.getByRole('dialog').locator('a.row').first();
  if (isPhone(page)) await page.locator('header').getByRole('button', { name: /खोजें$/ }).click();
  else await page.keyboard.press('Control+k');
  for (const [text, line] of [
    ['पासवर्ड', 'पासवर्ड बदलें'],
    ['password', 'पासवर्ड बदलें'],
    ['राहुल', 'Rahul Ansari'],
    ['कक्षा ५ अंक', 'Std 5 A, अंक'],
    ['chutti', 'छुट्टियाँ'],
  ]) {
    await box.fill(text);
    await expect(top, text).toContainText(line);
  }
});

test('the answer to an older question never comes after a newer one', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.route('**/api/v1/search?q=ra', async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue().catch(() => {});
  });
  await type(page, 'ra');
  await page.waitForTimeout(400); // it is asked
  await field(page).fill('sunita patil');
  await expect(first(page)).toContainText('Sunita Patil');
  await page.waitForTimeout(1500);
  await expect(first(page)).toContainText('Sunita Patil');
});

test('without internet pages and settings are still found', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await openSearch(page);
  await page.route('**/api/v1/search**', (route) => route.abort());
  await field(page).fill('text size');
  await expect(first(page)).toContainText('Text size');
  await expect(dialog(page).getByText(/^No internet\. Only pages and settings are found/)).toBeVisible();
  await field(page).press('Enter');
  await expect(lit(page)).toBeInViewport();
});

test('arrow keys go through the lines, and typing goes on in the box', async ({ page }) => {
  test.skip(isPhone(page), 'a phone has no arrow keys');
  await login(page, 'principal@demo.test');
  await type(page, 'rahul');
  await expect(first(page)).toContainText('Rahul Ansari');
  const lines = dialog(page).locator('a.row');
  await page.keyboard.press('ArrowDown');
  await expect(lines.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(dialog(page).getByRole('link', { name: 'Diary' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(lines.nth(1)).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('k');
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('rahulk');
});

test('logging out forgets what was opened', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await type(page, 'log out');
  await field(page).press('Enter');
  await expect(page.locator('main').getByRole('button', { name: 'Log out' })).toBeFocused();
  const kept = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ss.search.')).length);
  expect(await kept()).toBe(1);
  await page.keyboard.press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByLabel(/^Password/i)).toBeVisible();
  expect(await kept()).toBe(0);
});

test('can be used by everybody', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page, 'principal@demo.test');
  const scan = async () => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => v.id);
  await openSearch(page);
  expect(await scan()).toEqual([]);
  await field(page).fill('rahul');
  await expect(first(page)).toContainText('Rahul');
  expect(await scan()).toEqual([]);
  await expectNoHorizontalScroll(page);
  if (isPhone(page))
    for (const el of await dialog(page).locator('a, button').all()) expect((await el.boundingBox()).height, await el.textContent()).toBeGreaterThanOrEqual(40);
});
