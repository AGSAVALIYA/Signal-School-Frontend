import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers';

// The school's own report card (गुणपत्रिका): filled in child by child, printed as the school designed it. Every class of the demo has one.
test.use({ serviceWorkers: 'block' }); // its answers would pass by the changed ones below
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
  // A few words beside a grade.
  await first.getByRole('button', { name: 'Comment' }).click();
  await first.getByRole('textbox', { name: 'Comment' }).fill('अजून सराव हवा');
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
  await expect(card.getByText('अजून सराव हवा')).toBeVisible();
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
  await without(page, 'Std 5 A');
  await login(page, 'principal@demo.test');
  await page.goto('/marks/cards');
  await main(page).getByRole('combobox', { name: 'Class' }).click();
  await page.getByRole('option', { name: 'Std 5 A' }).click();
  await expect(main(page).getByText('Std 5 A does not have this card')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await main(page).getByRole('link', { name: 'Open the card with marks' }).click();
  await expect(main(page).getByRole('article').first()).toBeVisible();
});

test('teachers see the cards of their own classes', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/marks/cards');
  await main(page).getByRole('combobox', { name: 'Class' }).click();
  await expect(page.getByRole('option')).toHaveText(['Std 1 A']);
});

test('without a class that has a card there is no tab for it', async ({ page }) => {
  await without(page);
  await login(page, 'sunita@demo.test');
  await page.goto('/marks');
  await expect(main(page).getByRole('tab', { name: 'Results' })).toBeVisible();
  await expect(main(page).getByRole('tab', { name: 'Report card' })).toHaveCount(0);
  await page.goto('/marks/cards');
  await expect(main(page).getByText('No class with this card')).toBeVisible();
});

// Classes that are named in another way have no card.
const without = (page, name) =>
  page.route('**/api/v1/sections*', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    for (const x of body.data) if (!name || x.name === name) x.reportForm = null;
    await route.fulfill({ response: res, json: body });
  });

test('the final report puts all four terms on one sheet, also what is not saved yet', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await page.goto('/marks/cards');
  await main(page).getByRole('tab', { name: 'सहामाही' }).click();
  const row = rows(page).filter({ hasText: '58 of 58' }).first();
  const name = (await row.locator('b').first().textContent()).replace(/^\d+\. /, '');
  await row.click();
  await main(page).getByRole('tab', { name: 'वार्षिक' }).click();
  const first = line(page, 'आवाजातील फरक ओळखतो');
  await first.getByRole('button', { name: /^क,/ }).click();
  await first.getByRole('button', { name: 'Comment' }).click();
  await first.getByRole('textbox', { name: 'Comment' }).fill('W'.repeat(60));
  await main(page).getByRole('tab', { name: 'अंतिम' }).click();
  const sheet = main(page).getByRole('article', { name: `Final report of ${name}` });
  // In the table of all comments near the top, and at its line.
  await expect(sheet.getByRole('row', { name: `आवाजातील फरक ओळखतो वार्षिक ${'W'.repeat(60)}` })).toBeVisible();
  await expect(sheet.locator('.notes').getByText('W'.repeat(60))).toBeVisible();
  await expect(sheet.getByRole('row', { name: /ऐकणे व बोलणे/ }).getByRole('cell')).toHaveCount(5);
  await expect(
    sheet
      .getByRole('row', { name: /ऐकणे व बोलणे/ })
      .getByRole('cell')
      .nth(3),
  ).toHaveText('क');
  await expect(
    sheet
      .getByRole('row', { name: /ऐकणे व बोलणे/ })
      .getByRole('cell')
      .nth(2),
  ).toHaveText('–');
  await expect(
    sheet
      .getByRole('row', { name: /^सराव आवश्यक|क – सराव/ })
      .getByRole('cell')
      .nth(3),
  ).toHaveText('१');
  await expect(sheet.getByRole('row', { name: /हजर दिवस/ }).first()).toBeVisible();
  await expect(sheet.locator('.line:not(.head)')).toHaveCount(58);
  await expect(main(page).getByText('117 of 232')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await main(page).getByRole('button', { name: 'Save', exact: true }).click();
  await main(page)
    .getByRole('link', { name: /^Print/ })
    .click();
  await expect(sheet).toBeVisible();
  await expect(main(page).getByRole('tab', { name: 'Final report' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: /^Print/ })).toBeEnabled();
  if (!phone()) {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length).toBeLessThanOrEqual(3);
  }
  // The same for the whole class.
  await page.goto('/marks/cards');
  await main(page).getByRole('tab', { name: 'अंतिम' }).click();
  await expect(rows(page).filter({ hasText: name })).toContainText('117 of 232');
  await main(page).getByRole('link', { name: 'All report cards' }).click();
  await expect(
    main(page)
      .getByRole('article', { name: /^Final report of/ })
      .nth(3),
  ).toBeVisible();
  await expect(main(page).getByText(/^\d+ children$/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('each class has the card of its age', async ({ page }) => {
  await login(page, 'principal@demo.test');
  for (const [name, lines, words] of [
    ['Balwadi A', 54, 'पूर्ण वाक्यात बोलतो'],
    ['Std 4 A', 58, '२ ते २० पाढे म्हणतो'],
    ['Std 5 A', 62, 'सम व विषम संख्या ओळखतो'],
  ]) {
    await page.goto('/marks/cards');
    await main(page).getByRole('combobox', { name: 'Class' }).click();
    await page.getByRole('option', { name, exact: true }).click();
    await rows(page)
      .filter({ hasText: `of ${lines}` })
      .first()
      .click();
    await expect(line(page, words)).toBeVisible();
    await main(page).getByRole('link', { name: 'Open report card' }).click();
    await expect(main(page).locator('img.page')).toHaveCount(6);
    await expect
      .poll(() =>
        main(page)
          .locator('img.page')
          .evaluateAll((all) => all.every((x) => x.complete && x.naturalWidth > 1000)),
      )
      .toBe(true);
  }
});

// The longest that can be written: in broad letters, in one word without a gap, and in many short words.
const FULL = { broad: 'क्ष्मऔ', word: 'W', words: 'छान प्रगती ' };
for (const [kind, piece] of Object.entries(FULL))
  test(`the longest comments fit into their boxes, on the screen and on paper: ${kind}`, async ({ page }) => {
    await login(page, 'principal@demo.test');
    const long = (n) => piece.repeat(n).slice(0, n).trim();
    await page.route('**/api/v1/report-cards/*', async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      const a = {};
      for (let s = 1; s <= 13; s += 1)
        for (let n = 1; n <= 9; n += 1) for (const t of [1, 2, 3, 4]) Object.assign(a, { [`${s}.${n}.${t}`]: 'B', [`${s}.${n}.${t}.note`]: long(60) });
      for (const what of ['care', 'home'])
        for (const c of [1, 2, 3, 4]) for (const h of [1, 2]) Object.assign(a, { [`${what}.${c}.${h}`]: 'A', [`${what}.${c}.${h}.note`]: long(60) });
      for (const n of [1, 2, 3]) a[`meet.${n}.topic`] = long(80);
      for (const h of [1, 2]) Object.assign(a, { [`about.${h}`]: long(180), [`remark.${h}`]: 'C', [`remark.${h}.note`]: long(120) });
      a.skills = long(180);
      body.data.answers = a;
      body.data.student.marathiName = long(150);
      await route.fulfill({ response: res, json: body });
    });
    await page.goto('/marks/cards');
    await main(page).getByRole('tab', { name: 'तिमाही' }).click();
    await rows(page).first().click();
    await main(page).getByRole('link', { name: 'Open report card' }).click();
    await expect(main(page).locator('.fit').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const tooBig = () =>
      page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.fit')];
        const out = boxes.filter((box) => {
          const text = box.firstElementChild.getBoundingClientRect();
          const room = (box.classList.contains('at') ? box : box.parentElement).getBoundingClientRect();
          return text.height > room.height + 0.6 || text.right > room.right + 0.6 || box.firstElementChild.scrollWidth > box.firstElementChild.clientWidth + 1;
        });
        return { boxes: boxes.length, out: out.map((x) => `${x.className}: ${x.style.cssText}`).slice(0, 5) };
      });
    const screen = await tooBig();
    expect(screen.boxes).toBeGreaterThan(200);
    expect(screen.out).toEqual([]);
    await page.emulateMedia({ media: 'print' });
    expect((await tooBig()).out).toEqual([]);
    if (process.env.CARD_PDF && !phone()) await page.pdf({ path: `${process.env.CARD_PDF}-${kind}.pdf`, preferCSSPageSize: true, printBackground: true });
  });

test('a slow answer says so, and does not show the wrong card meanwhile', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/marks/cards');
  await rows(page).first().click();
  const link = await main(page).getByRole('link', { name: 'Open report card' }).getAttribute('href');
  let answer;
  await page.route('**/api/v1/report-cards/*', (route) => (answer = route));
  await page.goto(link);
  await expect(main(page).getByText('This is taking longer than usual.')).toBeVisible({ timeout: 12000 });
  await expect(main(page).getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(main(page).getByRole('combobox')).toHaveCount(0);
  await answer.continue();
  await expect(main(page).getByRole('article')).toBeVisible();
});
