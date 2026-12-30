import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers';

// The frame around the pages: menu, "New", the school one works in, and lists that are tables on a computer.
let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));
const main = (page) => page.locator('main');
const phone = () => test.info().project.name === 'phone';

test('"New" opens the form for a child from any page, once', async ({ page }) => {
  test.skip(phone(), 'phones have the button on the page itself');
  await login(page, 'principal@demo.test');
  await page.goto('/syllabus');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Add student' }).click();
  await expect(page.getByRole('dialog', { name: 'Add student' })).toBeVisible();
  await expect(page).toHaveURL(/\/students$/);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(main(page).getByRole('table', { name: 'Students' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Also when the page is open already.
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Add student' }).click();
  await expect(page.getByRole('dialog', { name: 'Add student' })).toBeVisible();
});

test('"New" offers a teacher only what a teacher may do', async ({ page }) => {
  test.skip(phone(), 'phones have the button on the page itself');
  await login(page, 'sunita@demo.test');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Add student', 'Take attendance']);
});

test('the menu can be made small, and stays so', async ({ page }) => {
  test.skip(phone(), 'phones have the bar below');
  await login(page, 'principal@demo.test');
  const menu = page.getByRole('navigation', { name: 'Menu' });
  const wide = (await menu.boundingBox()).width;
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect.poll(async () => (await menu.boundingBox()).width).toBeLessThan(wide / 2);
  await page.reload();
  await expect(menu).toBeVisible();
  expect((await menu.boundingBox()).width).toBeLessThan(wide / 2);
  await menu.getByRole('link', { name: 'Holidays' }).click(); // the names are still there for those who listen
  await expect(page).toHaveURL(/\/holidays$/);
});

test('children are a table that can be ordered, and a click on a row opens the child', async ({ page }) => {
  test.skip(phone(), 'phones have rows');
  await login(page, 'principal@demo.test');
  await page.goto('/students');
  const table = main(page).getByRole('table', { name: 'Students' });
  await expect(table.getByRole('columnheader', { name: 'Class' })).toHaveAttribute('aria-sort', 'ascending');
  const names = () => table.locator('tbody th b').allTextContents();
  const byClass = await names();
  await table.getByRole('button', { name: 'Name' }).click();
  await expect(table.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending');
  await expect.poll(async () => (await names())[0]).not.toBe(byClass[0]);
  const up = await names();
  await table.getByRole('button', { name: 'Name' }).click();
  await expect(page).toHaveURL(/sort=name&dir=desc/);
  await expect.poll(async () => (await names())[0] !== up[0]).toBe(true);
  // Lines between the rows and between the columns.
  const cell = table.locator('tbody tr').first().locator('td').first();
  const lines = await cell.evaluate((el) => ['borderBottomWidth', 'borderRightWidth'].map((k) => getComputedStyle(el)[k]));
  expect(lines).toEqual(['1px', '1px']);
  const first = (await names())[0];
  await cell.click();
  await expect(page.getByRole('heading', { level: 1, name: first })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/sort=name&dir=desc/);
});

test('somebody with several schools changes between them in the bar above', async ({ page }) => {
  await login(page, 'owner@demo.test');
  const school = page.locator('header').getByRole('button', { name: /Signal|Nerul|Thane/ });
  const here = (await school.textContent()).trim();
  await school.click();
  const other = page.getByRole('menuitem').filter({ hasNotText: here }).first();
  const there = (await other.textContent()).trim();
  await other.click();
  await expect(school).toHaveText(there);
  await expect(page.getByRole('heading', { level: 1, name: /^Namaste/ })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('"More" on a phone says what is inside, and closes with ×', async ({ page }) => {
  test.skip(!phone(), 'a computer has the menu at the side');
  await login(page, 'principal@demo.test');
  await page.getByRole('button', { name: 'More' }).click();
  const sheet = page.getByRole('dialog', { name: 'More' });
  await expect(sheet.getByRole('link', { name: /^Teachers & staff Add people/ })).toBeVisible();
  await expect(sheet.getByRole('link', { name: /^Me Language/ })).toBeVisible();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
});

test('a button keeps its shape under the finger', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/students');
  const add = page.getByRole('button', { name: 'Add student' }).last();
  await expect(add).toBeVisible();
  const shape = () => add.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  const calm = await shape();
  const box = await add.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(120);
  expect(await shape()).toBe(calm);
  await expect(add.locator('.ripple')).toHaveCount(1);
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.ripple')).toHaveCount(0);
});
