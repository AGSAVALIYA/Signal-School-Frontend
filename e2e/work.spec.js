import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, picture, watchErrors } from './helpers.js';

const main = (page) => page.locator('main');
const dialog = (page) => page.getByRole('dialog');

test('a teacher marks a topic as done with photos, the principal rates it, and the teacher never sees that', async ({ page, browser, baseURL }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await page.goto('/syllabus');
  const open = main(page).locator('button.topic[aria-checked=false]').first();
  const name = (await open.textContent()).trim();
  await open.click();
  // Without a photo it stays open, and says what is missing.
  await dialog(page).getByRole('button', { name: 'Mark as done' }).click();
  await expect(dialog(page).getByText('At least 1 photo of the activity')).toBeVisible();
  // One that does not arrive is sent again with a tap.
  await page.route('**/api/v1/syllabus/photos', (route) => route.abort(), { times: 1 });
  await page.getByTestId('work-photos').setInputFiles([picture('one.png'), picture('two.png')]);
  await dialog(page).getByRole('button', { name: 'Try again' }).click();
  await expect(dialog(page).getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await expect(dialog(page).getByRole('button', { name: /^Remove photo/ })).toHaveCount(2);
  await page.getByTestId('work-photos').setInputFiles([picture('three.png'), picture('four.png')]); // one too many
  await expect(dialog(page).getByRole('button', { name: /^Remove photo/ })).toHaveCount(3);
  await expect(page.getByTestId('work-photos')).toHaveCount(0);
  await dialog(page).getByRole('button', { name: 'Remove photo 3' }).click();
  await dialog(page)
    .getByLabel(/What did the children do/)
    .fill('They built words with cards');
  await expectNoHorizontalScroll(page);
  await dialog(page).getByRole('button', { name: 'Mark as done' }).click();
  await expect(dialog(page)).toHaveCount(0);
  const line = main(page).locator('button.topic').filter({ hasText: name }).first();
  await expect(line).toHaveAttribute('aria-checked', 'true');
  await expect(line).toContainText('2 photos');

  // The principal, on another phone.
  const other = await browser.newContext({ baseURL, viewport: page.viewportSize(), timezoneId: 'Asia/Kolkata' });
  const boss = await other.newPage();
  await login(boss, 'principal@demo.test');
  await boss.goto('/teacher-work');
  await main(boss)
    .getByRole('link', { name: /Sunita Patil/ })
    .click();
  const card = main(boss).getByRole('article', { name, exact: true }).last();
  await expect(card.getByText('They built words with cards')).toBeVisible();
  await card.getByRole('button', { name: /^Open photo 1/ }).click();
  await dialog(boss).getByRole('button', { name: 'Next photo (1 of 2)' }).click();
  await dialog(boss).getByRole('button', { name: 'Close' }).click();
  await card
    .locator('label')
    .filter({ hasText: /: 2, Needs improvement/ })
    .click();
  await expect(card.getByRole('radio', { name: /: 2, Needs improvement/ })).toBeChecked();
  await expect(card.getByText('Saved')).toBeVisible();
  await card.getByRole('textbox').fill('SECRET only cards are seen');
  await card.getByRole('textbox').blur();
  await expect(card.getByText('Saved')).toBeVisible();
  await expectNoHorizontalScroll(boss);
  await boss.reload();
  await expect(card.getByRole('textbox')).toHaveValue('SECRET only cards are seen');
  await expect(card.getByText('Needs improvement', { exact: true })).toBeVisible();

  // The month as a whole: seven points, each with stars and a remark; their average is worked out.
  const month = main(boss)
    .locator('section')
    .filter({ has: boss.getByRole('heading', { name: /^Monthly review/ }) });
  await expect(month.getByRole('heading', { level: 3 })).toHaveCount(8);
  const parents = month.locator('label').filter({ hasText: 'Contact with parents: 1, Not good' });
  await parents.click();
  await expect(month.getByRole('radio', { name: 'Contact with parents: 1, Not good' })).toBeChecked();
  await expect(month.getByText('Saved')).toBeVisible();
  const words = month.getByRole('textbox', { name: 'Remark: Contact with parents' });
  if (!(await words.isVisible())) await month.getByRole('button', { name: 'Remark: Contact with parents' }).click();
  await words.fill('SECRET calls nobody');
  await words.blur();
  await expect(month.getByText('Saved')).toBeVisible();
  await expectNoHorizontalScroll(boss);
  await boss.reload();
  await expect(words).toHaveValue('SECRET calls nobody');
  await expect(month.getByRole('radio', { name: 'Contact with parents: 1, Not good' })).toBeChecked();

  // Printed: every photo is there in full before the window opens.
  await boss.evaluate(() => {
    window.print = () => {
      const all = [...document.querySelectorAll('.print-only .photos img')];
      window.printed = { photos: all.length, ready: all.every((x) => x.complete && x.naturalWidth > 0), large: all.every((x) => !x.src.includes('.thumb')) };
    };
  });
  await main(boss)
    .getByRole('button', { name: /^Print/ })
    .click();
  await boss.waitForFunction(() => window.printed);
  const printed = await boss.evaluate(() => window.printed);
  expect(printed).toEqual({ photos: expect.any(Number), ready: true, large: true });
  expect(printed.photos).toBeGreaterThan(2);
  const paper = boss.locator('.print-only').filter({ hasText: 'Work report' });
  await expect(paper).toContainText('SECRET only cards are seen');
  await expect(paper.getByRole('row', { includeHidden: true })).toHaveCount(8);
  await expect(paper).toContainText('SECRET calls nobody');
  await main(boss).getByRole('switch', { name: 'Print ratings and remarks' }).click();
  await expect(paper).not.toContainText('SECRET');
  const [file] = await Promise.all([boss.waitForEvent('download'), main(boss).getByRole('button', { name: /Excel/ }).click()]);
  expect(file.suggestedFilename()).toMatch(/^work-Sunita Patil-\d{4}-\d\d\.xlsx$/);
  await other.close();

  // The teacher finds the work and no word about it.
  await page.goto('/me');
  await main(page)
    .getByRole('link', { name: /My work/ })
    .click();
  const mine = main(page).getByRole('article', { name, exact: true }).first();
  await expect(mine.getByText('They built words with cards')).toBeVisible();
  await expect(main(page)).not.toContainText(/SECRET|improvement|rating/i);
  await expectNoHorizontalScroll(page);

  // Not done after all.
  await page.goto('/syllabus');
  await line.click();
  await dialog(page).getByRole('button', { name: 'Not done after all' }).click();
  await dialog(page).last().getByRole('button', { name: 'Not done after all' }).click();
  await expect(line).toHaveAttribute('aria-checked', 'false');
  expect(errors).toEqual([]);
});

test('teachers cannot open the work of the others, and the report stands on the page of a person', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/staff');
  await main(page)
    .getByRole('link', { name: /Rahul Verma/ })
    .click();
  await page.getByRole('tab', { name: 'Work' }).click();
  await expect(main(page).getByText('Planned topics done').first()).toBeVisible();
  await expect(main(page).getByRole('article').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await login(page, 'rahul@demo.test');
  await page.goto('/teacher-work');
  await expect(main(page).getByRole('heading', { name: "Teachers' work" })).toHaveCount(0);
});

test('the trust owner changes the points of the monthly review; what was rated before stays', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'owner@demo.test');
  await page.goto('/teacher-work');
  await main(page)
    .getByRole('link', { name: /Rahul Verma/ })
    .click();
  const review = main(page)
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: /^Monthly review/ }) });
  await expect(review.getByRole('heading', { level: 3 })).toHaveCount(8);
  const report = page.url();
  await review.getByRole('link', { name: 'Change points' }).click();
  const field = (n) => main(page).getByRole('textbox', { name: `Point ${n}`, exact: true });
  const save = main(page).getByRole('button', { name: 'Save', exact: true });
  await expect(field(7)).toHaveValue('Commitment to the goals of Signal Shala');
  await expect(save).toBeDisabled();
  await expectNoHorizontalScroll(page);

  // Another name, one removed, one added and moved up. Without a name it cannot be saved, nor twice with the same.
  await field(1).fill('Topics done on time');
  await main(page).getByRole('button', { name: 'Remove: Innovation' }).click();
  await main(page).getByRole('button', { name: 'Add a point' }).click();
  await expect(field(7)).toBeFocused();
  await save.click();
  await expect(main(page).getByRole('alert')).toHaveText('Write a name for every point, or remove it.');
  await field(7).fill('Quality of teaching');
  await save.click();
  await expect(main(page).getByRole('alert')).toHaveText('Two points have the same name.');
  await field(7).fill('Comes on time');
  await main(page).getByRole('button', { name: 'Move up: Comes on time' }).click();
  await save.click();
  await expect(main(page).getByText('Saved')).toBeVisible();

  // Rated before, so the removed one is still in this month.
  await page.goto(report);
  await expect(review.getByRole('heading', { level: 3 })).toHaveText([
    'Topics done on time',
    'Quality of teaching',
    'Bond with the children',
    'Contact with parents',
    'Part in the programmes of the organisation',
    'Comes on time',
    'Commitment to the goals of Signal Shala',
    'Innovation',
    'Remark for the whole month',
  ]);
  await review.locator('label').filter({ hasText: 'Comes on time: 5, Very good' }).click();
  await expect(review.getByText('Saved')).toBeVisible();

  // Back to the seven.
  await page.goto('/teacher-work/points');
  await main(page).getByRole('button', { name: 'Remove: Comes on time' }).click();
  await main(page).getByRole('button', { name: 'Bring back: Innovation' }).click();
  await save.click();
  await expect(main(page).getByText('Saved')).toBeVisible();
  await page.reload();
  await expect(field(7)).toHaveValue('Innovation');
  await expect(main(page).getByRole('button', { name: 'Bring back: Comes on time' })).toBeVisible();
  expect(errors).toEqual([]);
});
