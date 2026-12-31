import { expect, test } from '@playwright/test';
import { login, watchErrors } from './helpers.js';

// Reading books: from a topic to its page, turning pages, typing a number, the contents.
test.use({ serviceWorkers: 'block' });
const main = (page) => page.locator('main');
const number = (page) => page.getByRole('textbox', { name: 'Page' });
const openBook = async (page, title) => {
  await page.goto('/books');
  await main(page).getByRole('link', { name: title }).click();
  await expect(page.getByRole('img', { name: /^Page \d+$/ }).first()).toHaveAttribute('data-painted', '');
};

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test('a topic of the syllabus opens the book at the page that explains it', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/syllabus');
  await main(page).getByRole('link', { name: 'Open the book: Numbers up to 100' }).click();
  await expect(page.getByRole('heading', { name: 'Fun with Numbers' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Page 2', exact: true })).toBeVisible();
  await expect(number(page)).toHaveValue(/^1$|^1–2$/); // the number printed in the book: its cover has none
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'Syllabus' })).toBeVisible();
});

test('pages turn under the finger, at the edge, with the keys and by number', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await openBook(page, /गोष्टी आणि गाणी/);
  await number(page).fill('1');
  await number(page).press('Enter');
  await expect(number(page)).toHaveValue('1');
  const box = await page.getByTestId('book-stage').boundingBox();
  const [y, middle] = [box.y + box.height * 0.7, box.x + box.width / 2];
  const pull = async (from, to) => {
    await page.mouse.move(from, y);
    await page.mouse.down();
    await page.mouse.move(to, y - 10, { steps: 12 });
    await page.waitForTimeout(250);
    await page.mouse.up();
  };
  // A small pull falls back, a long one turns the page.
  await pull(box.x + box.width - 30, box.x + box.width - 70);
  await page.waitForTimeout(700);
  await expect(number(page)).toHaveValue('1');
  await pull(box.x + box.width - 30, middle - 60);
  await expect(number(page)).toHaveValue(/^2/);
  await page.mouse.click(box.x + 15, y);
  await expect(number(page)).toHaveValue('1');
  await page.keyboard.press('ArrowRight');
  await expect(number(page)).toHaveValue(/^2/);
  await number(page).fill('९'); // 9, as Marathi writes it
  await number(page).press('Enter');
  await expect(number(page)).toHaveValue(/9/);
  await number(page).fill('900');
  await number(page).press('Enter');
  await expect(number(page)).toHaveValue(/12$/);
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
  await page.reload(); // stays where one was
  await expect(number(page)).toHaveValue(/12$/);
});

test('the contents lead to a page, and nothing on the page can be saved as a picture', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await openBook(page, /Fun with Numbers/);
  await expect(page.locator('[data-testid=book-stage] img')).toHaveCount(0);
  expect(await page.getByTestId('book-stage').evaluate((el) => el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })))).toBe(
    false,
  );
  await page.getByRole('button', { name: 'Contents' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Shapes/ })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(number(page)).toHaveValue(/5/);
});

test('two taps and two fingers make a page larger, one finger moves it', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await openBook(page, /Fun with Numbers/);
  const before = await number(page).inputValue();
  const stage = page.getByTestId('book-stage');
  const box = await stage.boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const view = () =>
    stage.locator('.zoom').evaluate((el) => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return { z: m.a, x: m.e };
    });
  await page.mouse.dblclick(x, y);
  await expect.poll(async () => (await view()).z).toBeCloseTo(2.4);
  const from = (await view()).x;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 5 });
  await page.mouse.up();
  expect((await view()).x - from).toBeCloseTo(60, 0);
  await page.waitForTimeout(400);
  await page.mouse.dblclick(x, y);
  await expect.poll(async () => (await view()).z).toBe(1);

  const phone = await page.context().newCDPSession(page);
  const touch = (type, apart) =>
    phone.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: apart === undefined ? [] : [{ x: x - apart, y, id: 1 }, { x: x + apart, y, id: 2 }], // prettier-ignore
    });
  await touch('touchStart', 40);
  for (const apart of [50, 65, 80]) await touch('touchMove', apart);
  await touch('touchEnd');
  await expect.poll(async () => (await view()).z).toBeCloseTo(2, 1);
  await expect(number(page)).toHaveValue(before); // no page was turned meanwhile
});
