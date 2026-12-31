import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers';

// Roles of the trust and the rights of the usual ones. Everything is put back at the end: other tests work with the same people.
const main = (page) => page.locator('main');
const phone = () => test.info().project.name !== 'desktop';
const box = (page, name) => main(page).getByRole('checkbox', { name });
const save = (page) => main(page).getByRole('button', { name: 'Save', exact: true }).click();

test('the owner makes a role, gives it to somebody, and it decides what that person sees', async ({ page, browser }) => {
  test.slow();
  const errors = watchErrors(page);
  const name = phone() ? 'Coordinator P' : 'Coordinator D';
  const login2 = phone() ? 'coord.phone' : 'coord.desk';
  await login(page, 'owner@demo.test');
  await page.goto('/staff');
  await main(page).getByRole('link', { name: 'Roles and permissions' }).click();
  await main(page).getByRole('link', { name: 'Add a role' }).click();
  await save(page);
  await expect(main(page).getByText('Required')).toBeVisible();
  await main(page).getByRole('textbox', { name: 'Name of the role' }).fill(name);
  await expect(box(page, 'Academic years')).toHaveCount(0); // not for somebody with only the own classes
  await main(page).getByRole('radio', { name: 'Whole school' }).click();
  await expect(box(page, 'Academic years')).toBeVisible();
  await box(page, 'Change attendance of old, locked days').check();
  await expect(box(page, 'Take attendance')).toBeChecked(); // it needs that
  await expectNoHorizontalScroll(page);
  await save(page);
  await expect(main(page).getByRole('link', { name: new RegExp(`${name}.*Whole school, 3 permissions`) })).toBeVisible();

  await page.goto('/staff?new=1');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Kiran Coordinator');
  await dialog.getByRole('combobox', { name: 'Role' }).click();
  await page.getByRole('option', { name }).click();
  await dialog.getByRole('textbox', { name: 'Login name' }).fill(login2);
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  const password = await page.getByRole('dialog').locator('b').nth(1).textContent();

  const other = await (await browser.newContext({ viewport: page.viewportSize() })).newPage();
  await other.goto('/');
  await other.getByRole('radio', { name: 'English' }).click();
  await other.getByLabel(/Mobile number, email/i).fill(login2);
  await other.getByLabel(/^Password/i).fill(password.trim());
  await other.getByRole('button', { name: /^Log in$/i }).click();
  await other.getByLabel(/^New password/i).fill('a-new-password-1');
  await other.getByRole('button', { name: 'Save and start' }).click();
  await expect(other).toHaveURL(/dashboard/);
  await other.goto('/me');
  await expect(main(other).getByText(name).first()).toBeVisible();
  await other.goto('/marks'); // was not ticked
  await expect(main(other).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(main(other).getByRole('heading', { level: 1, name: 'Marks' })).toHaveCount(0);
  await other.goto('/attendance');
  await main(other).locator('a[href^="/attendance/"]').first().click();
  await expect(
    main(other)
      .getByRole('button', { name: /: Absent$/ })
      .first(),
  ).toBeEnabled();
  await other.context().close();

  // A role that somebody has cannot go.
  await page.goto('/staff/roles');
  await main(page)
    .getByRole('link', { name: new RegExp(name) })
    .click();
  await main(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('1 person still has this role. Give them another one first.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the rights of a usual role are changed and put back', async ({ page }) => {
  test.skip(phone(), 'once is enough: it counts for everybody');
  await login(page, 'owner@demo.test');
  await page.goto('/staff/roles/clerk');
  await box(page, 'Enter marks and report cards').check();
  await save(page);
  await expect(main(page).getByRole('link', { name: /Office clerk.*changed/ })).toBeVisible();
  await main(page)
    .getByRole('link', { name: /Office clerk/ })
    .click();
  await expect(box(page, 'Enter marks and report cards')).toBeChecked();
  await main(page).getByRole('button', { name: 'Back to the usual permissions' }).click();
  await expect(box(page, 'Enter marks and report cards')).not.toBeChecked();
  await save(page);
  await expect(main(page).getByRole('link', { name: /Office clerk/ })).not.toContainText('changed');
});

test('a principal gives roles but does not change them', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/staff');
  await expect(
    main(page)
      .getByRole('button', { name: 'Add person' })
      .or(main(page).getByRole('button', { name: /^Add/ }))
      .first(),
  ).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Roles and permissions' })).toHaveCount(0);
});

test('the head of the project: names in every language, filled in by themselves, saved only on Save', async ({ page }) => {
  test.skip(phone(), 'once is enough: a name is given once');
  const errors = watchErrors(page);
  await login(page, 'owner@demo.test');
  await page.goto('/staff/roles/new');
  await main(page).getByRole('textbox', { name: 'Name of the role' }).fill('Project Head');
  await main(page).getByRole('button', { name: 'Name in other languages' }).click();
  await expect(main(page).getByRole('textbox', { name: 'मराठी' })).toHaveValue('प्रकल्प प्रमुख');
  await expect(main(page).getByText('These are suggestions. Please read them before you save.')).toBeVisible();
  await main(page).getByRole('textbox', { name: 'ગુજરાતી' }).fill('પ્રોજેક્ટ હેડ'); // the own word wins
  await main(page).getByRole('radio', { name: 'All schools' }).click();
  await expect(main(page).getByRole('checkbox')).toHaveCount(0);
  await save(page);
  await expect(main(page).getByRole('link', { name: /Project Head.*All schools/ })).toBeVisible();

  // The owner takes the name; it stands there in the language of the app.
  await page.goto('/staff');
  await main(page)
    .getByRole('link', { name: /Meera Kulkarni/ })
    .click();
  await main(page).getByRole('combobox', { name: 'Role' }).click();
  await expect(page.getByRole('option')).toHaveCount(2); // never less than an owner by accident
  await page.getByRole('option', { name: 'Project Head' }).click();
  await save(page);
  await expect(main(page).getByText('Project Head').first()).toBeVisible();
  await page.goto('/me');
  await main(page).getByRole('radio', { name: 'मराठी' }).click();
  await expect(main(page).getByText(/प्रकल्प प्रमुख/)).toBeVisible();
  await main(page).getByRole('radio', { name: 'ગુજરાતી' }).click();
  await expect(main(page).getByText(/પ્રોજેક્ટ હેડ/)).toBeVisible();
  await main(page).getByRole('radio', { name: 'English' }).click();
  expect(errors).toEqual([]);
});

test('without a translation the names are typed', async ({ page }) => {
  await login(page, 'owner@demo.test');
  await page.route('**/api/v1/roles/translate', (route) => route.fulfill({ json: { data: { mr: 'योग शिक्षक' } } }));
  await page.goto('/staff/roles/new');
  await main(page).getByRole('textbox', { name: 'Name of the role' }).fill('Yoga Teacher');
  await main(page).getByRole('button', { name: 'Name in other languages' }).click();
  await expect(main(page).getByRole('textbox', { name: 'मराठी' })).toHaveValue('योग शिक्षक');
  await expect(
    main(page)
      .getByRole('textbox', { name: 'हिन्दी' })
      .or(main(page).getByRole('textbox', { name: 'हिंदी' })),
  ).toHaveValue('');
  await expect(page.getByText('Not every language could be translated now.', { exact: false })).toBeVisible();
  await expectNoHorizontalScroll(page);
});
