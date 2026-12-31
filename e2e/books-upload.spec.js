import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// Books added from a PDF. The PDF is printed by the browser itself; every book is deleted again.
test.use({ serviceWorkers: 'block' });
const dialog = (page) => page.getByRole('dialog');
const newName = (what) => `Fork H ${what} ${Date.now().toString(36)}`;

async function makePdf(context, name, texts) {
  const page = await context.newPage();
  await page.setContent(texts.map((x) => `<h1 style="break-after: page; font-size: 90px">${x}</h1>`).join(''));
  const buffer = await page.pdf({ width: '300px', height: '400px', pageRanges: `1-${texts.length}` });
  await page.close();
  return { name: `${name}.pdf`, mimeType: 'application/pdf', buffer };
}
const choose = (page, pdf) => dialog(page).locator('input[type=file]').setInputFiles(pdf);
const openAdd = async (page) => {
  await page.goto('/books');
  await page.locator('main').getByRole('button', { name: 'Add a book' }).click();
};
const card = (page, title) => page.locator('main li').filter({ hasText: title });
const edit = (page, title) => card(page, title).getByRole('button', { name: /^Edit/ }).click();
const remove = async (page, title) => {
  await edit(page, title);
  await dialog(page).getByRole('button', { name: 'Delete this book' }).click();
  await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(card(page, title)).toHaveCount(0);
};

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('a PDF becomes a book, which is changed and deleted', async ({ page, context }) => {
  const title = newName('book');
  const pdf = await makePdf(context, title.replaceAll(' ', '_'), ['One', 'Two', 'Three']);
  let lost = 0;
  await page.route('**/api/v1/books/*/pages/2', (route) => (route.request().method() === 'PUT' && !lost++ ? route.abort() : route.fallback()));
  await login(page, 'principal@demo.test');
  await openAdd(page);
  await choose(page, { name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('no book') });
  await expect(dialog(page).getByText(/This file cannot be read/)).toBeVisible();
  await choose(page, pdf);
  await expect(dialog(page).getByLabel('Name of the book')).toHaveValue(title);
  await expect(dialog(page).getByText(/, 3 pages$/)).toBeVisible();
  await expect(dialog(page).getByText('For all our schools')).toHaveCount(0); // a principal has one school
  await dialog(page).getByRole('button', { name: 'Std 1', exact: true }).click();
  await expect(dialog(page).getByRole('button', { name: 'All classes' })).toHaveAttribute('aria-pressed', 'false');
  await expectNoHorizontalScroll(page);
  await dialog(page).getByRole('button', { name: 'Add the book' }).click();
  await expect(dialog(page).getByText('The internet is away. It goes on by itself.')).toBeVisible();
  await expect(page.getByText(`"${title}" is ready to read`)).toBeVisible({ timeout: 20000 });
  await expect(dialog(page)).toHaveCount(0);
  await expect(card(page, title)).toContainText('Std 1, 3 pages');

  await edit(page, title);
  await dialog(page).getByLabel('Name of the book').fill(`${title} B`);
  await dialog(page).getByRole('button', { name: 'All classes' }).click();
  await dialog(page).getByRole('button', { name: 'Save' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(card(page, `${title} B`)).toContainText('3 pages');
  await remove(page, `${title} B`);
});

test('an unfinished book goes on with the same PDF only, and can be given up', async ({ page, context }) => {
  test.setTimeout(150000); // it gives up on a page only after a minute
  const title = newName('half');
  const pdf = await makePdf(context, title, ['One', 'Two', 'Three']);
  const other = await makePdf(context, title, ['Four', 'Five', 'Six']);
  const sent = [];
  let refuse = true;
  await page.route('**/api/v1/books/*/pages/*', (route) => {
    if (route.request().method() !== 'PUT') return route.fallback();
    const n = Number(route.request().url().split('/').at(-1));
    if (n === 2 && refuse) return route.fulfill({ status: 500, json: { error: { code: 'INTERNAL' } } });
    sent.push(n);
    return route.fallback();
  });
  await login(page, 'owner@demo.test');
  await openAdd(page);
  await choose(page, pdf);
  await dialog(page).getByRole('switch', { name: 'For all our schools' }).check();
  await dialog(page).getByRole('button', { name: 'Add the book' }).click();
  await expect(dialog(page).getByText(/The pages sent so far are kept/)).toBeVisible();
  await expect(dialog(page).getByText('Page 2 of 3')).toBeVisible();
  await expect(dialog(page).locator('img')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await dialog(page).getByRole('button', { name: 'Later' }).click();
  await expect(dialog(page)).toHaveCount(0);

  await edit(page, title);
  await expect(dialog(page).getByText(/Some pages of/)).toBeVisible();
  await choose(page, other);
  await expect(dialog(page).getByText(/This is not the same PDF/)).toBeVisible();
  await choose(page, pdf);
  await dialog(page).getByRole('button', { name: 'Go on' }).click();
  await expect(dialog(page).getByText('Page 2 of 3')).toBeVisible();

  // Escape asks; what was sent is deleted with the book.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Go on' }).click();
  await expect(dialog(page).getByText('Page 2 of 3')).toBeVisible();
  refuse = false;
  await dialog(page).getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText(`"${title}" is ready to read`)).toBeVisible({ timeout: 20000 });
  expect(sent).toEqual([1, 2, 3]);
  await remove(page, title);

  refuse = true;
  await openAdd(page);
  await choose(page, pdf);
  await dialog(page).getByRole('button', { name: 'Add the book' }).click();
  await expect(dialog(page).getByText(/The pages sent so far are kept/)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Stop and delete' }).click();
  await dialog(page).getByRole('button', { name: 'Stop and delete' }).last().click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(card(page, title)).toHaveCount(0);
});
