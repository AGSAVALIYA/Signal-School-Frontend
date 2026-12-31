import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers';

// The school's own report card (गुणपत्रिका): filled in child by child, printed as the school designed it. In the demo Balwadi has one.
const main = (page) => page.locator('main');
const phone = () => test.info().project.name !== 'desktop';
const rows = (page) => main(page).locator('a.row');
const line = (page, text) => main(page).getByRole('group', { name: text });

test('a teacher fills in a card and goes on to the next child', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'principal@demo.test');
  await page.goto('/marks');
  await main(page).getByRole('tab', { name: 'Report card' }).click();
  // Three children have an empty card; each size of the test run takes one of its own.
  await main(page).getByRole('tab', { name: 'तिमाही' }).click();
  const row = rows(page)
    .filter({ hasText: '0 of 54' })
    .nth(phone() ? 0 : 1);
  const name = (await row.locator('b').first().textContent()).replace(/^\d+\. /, '');
  await row.click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await main(page).getByRole('tab', { name: 'वार्षिक' }).click();
  // One line by hand, a second tap takes it back; the others with one tap.
  const first = line(page, 'पूर्ण वाक्यात बोलतो');
  await first.getByRole('button', { name: /^ब,/ }).click();
  await first.getByRole('button', { name: /^ब,/ }).click();
  await expect(first.getByRole('button', { name: /^ब,/ })).toHaveAttribute('aria-pressed', 'false');
  await first.getByRole('button', { name: /^क,/ }).click();
  await main(page).getByRole('button', { name: 'अ – उत्तम' }).click();
  await expect(first.getByRole('button', { name: /^क,/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(main(page).getByText('54 of 54')).toBeVisible();
  await main(page).getByRole('button', { name: 'आनंदी' }).click();
  await line(page, 'शेरा').getByRole('button', { name: /^अ,/ }).click();
  await main(page).getByRole('textbox', { name: 'वार्षिक' }).fill('अभ्यासात चांगली प्रगती.');
  await expectNoHorizontalScroll(page);

  // Leaving now would lose it.
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Stay here' }).click();
  await main(page).getByRole('button', { name: 'Save and next child' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toHaveCount(0);
  await expect(main(page).getByText('0 of 54')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await main(page).getByRole('tab', { name: 'वार्षिक' }).click();
  await expect(rows(page).filter({ hasText: name })).toContainText('54 of 54');

  // What was filled in stands on the paper.
  await rows(page).filter({ hasText: name }).click();
  await main(page).getByRole('link', { name: 'Open report card' }).click();
  const card = main(page).getByRole('article', { name: `Report card of ${name}` });
  await expect(card.getByText('क', { exact: true })).toHaveCount(1);
  await expect(card.getByText('अभ्यासात चांगली प्रगती.')).toBeVisible();
  await expect(card.getByText(name)).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test('a class is printed with six full pages for each child; the marks have a card of their own', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/marks/cards');
  await main(page).getByRole('link', { name: 'All report cards' }).click();
  const cards = main(page).getByRole('article');
  await expect(cards.first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^Print/ })).toBeEnabled();
  const count = await cards.count();
  await expect(main(page).getByText(`${count} children, 6 pages each`)).toBeVisible();
  if (!phone()) {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(count * 6);
  }
  await main(page).getByRole('tab', { name: 'Marks only' }).click();
  await expect(main(page).getByRole('combobox', { name: 'Term' })).toBeVisible();
  await expect(cards).toHaveCount(count);
});

test('opens also when the school year comes later than the class', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.route('**/api/v1/academic-years', async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue().catch(() => {});
  });
  await page.goto('/marks/cards');
  await expect(rows(page).first()).toBeVisible();
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
});

test('a class without this card can be chosen too: it says so and leads to its card with marks', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/marks/cards');
  await main(page).getByRole('combobox', { name: 'Class' }).click();
  await page.getByRole('option', { name: 'Std 5 A' }).click();
  await expect(main(page).getByText('Std 5 A does not have this card')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await main(page).getByRole('link', { name: 'Open the card with marks' }).click();
  await expect(main(page).getByRole('article').first()).toBeVisible();
});

test('teachers of other classes do not see it', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/marks');
  await expect(main(page).getByRole('tab', { name: 'Results' })).toBeVisible();
  await expect(main(page).getByRole('tab', { name: 'Report card' })).toHaveCount(0);
  await page.goto('/marks/cards');
  await expect(main(page).getByText('No class with this card')).toBeVisible();
});
