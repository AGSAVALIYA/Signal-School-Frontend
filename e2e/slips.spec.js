import { expect, test } from '@playwright/test';
import { change, login, watchErrors } from './helpers.js';

// Small slips of everyday use that hand tests found: a double tap, a page that is gone, a look at another child.
const main = (page) => page.locator('main');
const dialog = (page) => page.getByRole('dialog');

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('what was typed for a new child is still there after a look at a child who may be the same', async ({ page }) => {
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  const known = (await main(page).locator('a:is(.row, .open) b').first().textContent()).trim();
  await page.getByRole('button', { name: 'Add student' }).click();
  await dialog(page)
    .getByLabel(/^Full name/)
    .fill(known);
  await dialog(page)
    .getByRole('combobox', { name: /^Class/ })
    .click();
  await page.getByRole('option').first().click();
  await dialog(page).getByRole('button', { name: 'Save student' }).click();
  await dialog(page).getByRole('link', { name: known }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: known })).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: 'Add student' }).click();
  await expect(dialog(page).getByText('What you typed before is still here.')).toBeVisible();
  await expect(dialog(page).getByLabel(/^Full name/)).toHaveValue(known);

  // Given up now, it does not come back.
  await dialog(page).getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Leave without saving' }).click();
  await page.getByRole('button', { name: 'Add student' }).click();
  await expect(dialog(page).getByLabel(/^Full name/)).toHaveValue('');
});

test('a double tap on "Mark as taught" marks one topic', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/syllabus');
  await main(page).locator('a[href^="/syllabus/subjects/"]').first().click();
  const button = page.getByRole('button', { name: 'Mark as taught' }).first(); // the big one: the next topic
  await expect(button).toBeEnabled();
  let sent = 0;
  await page.route('**/api/v1/syllabus/topics/*/complete', async (route) => {
    sent += 1;
    await route.continue();
  });
  const next = page.waitForResponse('**/api/v1/syllabus/topics/*/complete');
  await button.dispatchEvent('click');
  await next;
  await page.waitForTimeout(250); // the next topic stands there now
  await button.dispatchEvent('click');
  await expect(button).toBeEnabled();
  expect(sent).toBe(1);
});

test('a child, a class or a year that does not exist says so and leads back', async ({ page }) => {
  await login(page, 'principal@demo.test');
  for (const path of ['/students/999999', '/classes/999999', '/years/999999/children', '/staff/999999']) {
    await page.goto(path);
    await expect(main(page).getByText('Not found', { exact: true })).toBeVisible();
    await expect(main(page).getByRole('button', { name: 'Try again' })).toHaveCount(0);
  }
  await main(page).getByRole('button', { name: 'Back' }).last().click();
  await expect(main(page).getByText('Not found', { exact: true })).toHaveCount(0);
});

test('the next person on a shared phone begins at the first screen', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/me');
  await main(page).getByRole('button', { name: 'Log out' }).click();
  await dialog(page).getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByLabel(/^Password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('typed numbers are taken in Indian digits and with a comma, and anything else is refused', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/marks');
  const box = (label) => page.getByRole('textbox', { name: new RegExp(`: ${label}$`) }).first();
  await expect(box('Marks')).toBeVisible();
  const [marks, outOf] = [await box('Marks').inputValue(), await box('Out of').inputValue()];
  const save = page.getByRole('button', { name: 'Save', exact: true });
  await box('Out of').fill('५०');
  await box('Marks').fill('३७,५');
  await expect(save).toBeEnabled();
  await box('Marks').fill('3o');
  await expect(save).toBeDisabled();
  await box('Marks').fill(marks);
  await box('Out of').fill(outOf);
});

test.describe('changed answers', () => {
  test.use({ serviceWorkers: 'block' });

  test('classes without a class teacher or subjects are on the list of things to do', async ({ page }) => {
    await change(page, '**/api/v1/dashboard', (b) => {
      b.data.counts.withoutTeacher = 2;
      b.data.counts.withoutSubjects = 1;
    });
    await login(page, 'principal@demo.test');
    await expect(main(page).getByRole('link', { name: '2 classes have no class teacher' })).toHaveAttribute('href', '/classes');
    await expect(main(page).getByRole('link', { name: '1 class has no subjects' })).toHaveAttribute('href', '/classes');
  });
});
