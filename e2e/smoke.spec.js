import { test, expect } from '@playwright/test';
import { login, watchErrors, expectNoHorizontalScroll, openAttendance } from './helpers';

// Every page each role can open renders without crashing, without console errors and without sideways scrolling.
const PAGES = {
  'owner@demo.test': [
    '/dashboard',
    '/follow-ups',
    '/attendance',
    '/attendance/register',
    '/students',
    '/students/import',
    '/syllabus',
    '/marks',
    '/marks/cards',
    '/marks/results',
    '/classes',
    '/classes?tab=grades',
    '/classes?tab=activities',
    '/staff',
    '/staff-attendance',
    '/teacher-work',
    '/teacher-work/4',
    '/teacher-work/points',
    '/staff-attendance?tab=people',
    '/staff-attendance?tab=machines',
    '/staff/roles',
    '/staff/roles/admin',
    '/years',
    '/years/new',
    '/years/3/children',
    '/holidays',
    '/school',
    '/school?tab=organization',
    '/audit',
    '/me',
  ],
  'principal@demo.test': ['/dashboard', '/school?tab=look', '/me'],
  'clerk@demo.test': ['/dashboard', '/follow-ups', '/attendance', '/students', '/students/import', '/syllabus', '/me'],
  'sunita@demo.test': ['/', '/attendance', '/students', '/syllabus', '/my-work', '/books', '/marks', '/marks/results', '/me'],
};

for (const [user, paths] of Object.entries(PAGES)) {
  test(`${user} can open every page`, async ({ page }) => {
    test.slow(); // many pages
    const errors = watchErrors(page);
    await login(page, user);
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('main h1, main h2').first(), path).toBeVisible();
      await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 15000 });
      await expect(page.getByText('Something went wrong')).toHaveCount(0);
      await expectNoHorizontalScroll(page);
      await page.screenshot({
        path: `e2e-results/screens/${test.info().project.name}-${user.split('@')[0]}${path.replace(/[/?=]/g, '_') || '_home'}.png`,
        fullPage: true,
      });
    }
    expect(errors).toEqual([]);
  });
}

test('teacher takes attendance for the class in a few taps', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await openAttendance(page);
  const absent = page.getByRole('button', { name: /: Absent$/ }).first();
  await expect(absent).toBeVisible();
  // One tap per child. (On a sheet that an earlier run saved with this child absent, tap Leave instead.)
  const tap = (await absent.getAttribute('aria-pressed')) === 'true' ? page.getByRole('button', { name: /: Leave$/ }).first() : absent;
  await tap.click();
  await expect(tap).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Save attendance/i }).click();
  await expect(page.getByText(/Saved at/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /Save attendance/i })).toHaveCount(0); // nothing left to save
  expect(errors).toEqual([]);
});

test('switching language changes the whole interface', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/me');
  await page.getByRole('radio', { name: 'मराठी' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/My profile|Me/);
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/v1/me') && r.request().method() === 'PATCH');
  await page.getByRole('radio', { name: 'English' }).click();
  await saved;
});

test('office records a health check-up and prints a leaving certificate', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  await page.locator('main a:is(.row, .open)').first().click();
  await page.getByRole('tab', { name: 'Health' }).click();
  await page.getByRole('button', { name: 'Add health check-up' }).click();
  await page.getByLabel('Weight (kg)').fill('21.5');
  await page.getByLabel('Needs a doctor again').check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Weight: 21.5 kg')).toBeVisible();
  await expect(page.getByText(/needs to see a doctor again/)).toBeVisible();

  await page.getByRole('tab', { name: 'Details' }).click();
  await page.getByRole('button', { name: 'Mark as left school' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Reason').click();
  await page.getByRole('option', { name: 'Joined another school' }).click();
  await dialog.getByLabel('Joining school (if known)').fill('ZP School Kalwa');
  await dialog.getByRole('button', { name: 'Mark as left school' }).click();
  await page.getByRole('link', { name: 'Leaving certificate' }).click();
  await expect(page.getByText('ZP School Kalwa')).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test('extra large text still fits a phone screen', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/me');
  await page.getByRole('radio', { name: 'Extra large' }).click();
  await expect(page.locator('html')).toHaveAttribute('style', /font-size: 130%/);
  for (const path of ['/', '/students', '/syllabus', '/me']) {
    await page.goto(path);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
  // The five words of the bar below stand beside each other, not on top of each other.
  if (test.info().project.name === 'phone') {
    const words = await page
      .getByRole('navigation', { name: 'Menu' })
      .locator('a')
      .evaluateAll((all) =>
        all.map((a) => {
          const r = document.createRange();
          r.selectNode(a.lastChild);
          const { left, right } = r.getBoundingClientRect();
          return { left, right };
        }),
      );
    expect(words).toHaveLength(5);
    for (const [i, w] of words.slice(1).entries()) expect(w.left - words[i].right).toBeGreaterThan(2);
  }
  await page.goto('/');
  await openAttendance(page);
  await expect(page.getByRole('button', { name: /: Absent$/ }).first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.goto('/me');
  await page.getByRole('radio', { name: 'Normal' }).click();
});

test('principal filters the activity log', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'owner@demo.test');
  await page.goto('/audit');
  await page.getByLabel('Kind of change').click();
  await page.getByRole('option', { name: 'Health' }).click();
  await expect(page.locator('main')).toContainText(/health check-up|No activity yet/);
  await page.getByLabel('Person').click();
  await page.getByRole('option').nth(1).click();
  await expect(page.locator('main h1')).toBeVisible();
  expect(errors).toEqual([]);
});

test('office is warned before admitting a child twice, and sees one child’s month', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'clerk@demo.test');
  await page.goto('/students');
  const first = page.locator('main a:is(.row, .open)').first();
  const name = (await first.locator('b').textContent()).trim();
  await page.getByRole('button', { name: 'Add student' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Full name/).fill(name);
  await dialog.getByRole('combobox', { name: /^Class/ }).click();
  await page.getByRole('option').first().click();
  await dialog.getByRole('button', { name: 'Save student' }).click();
  await expect(dialog.getByText('Is this child already in the school records?')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'No, add as a new child' })).toBeVisible();
  await dialog
    .getByText(new RegExp(`^${name}, .*GR`))
    .first()
    .click();
  await expect(page).toHaveURL(/\/students\/\d+$/);
  await expect(page.getByRole('region', { name: /^Attendance in / }).getByRole('button', { name: 'Previous month' })).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test('teacher enters marks on a phone-friendly form and cannot exceed the maximum', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await page.goto('/marks');
  await page.getByLabel('Maximum marks for everyone').fill('50');
  await page.getByRole('button', { name: 'Fill in' }).click();
  const firstMarks = page.getByRole('textbox', { name: /: Marks$/ }).first();
  await firstMarks.fill('60');
  await expect(page.getByText('More than maximum marks')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await firstMarks.fill('42');
  // On a phone the remark opens on demand, ready to type, and stays while its text is deleted to write another one.
  const remark = page.getByRole('textbox', { name: /: Remarks$/ }).first();
  const add = page.getByRole('button', { name: /: Add a remark$/ }).first();
  if (await add.isVisible()) {
    await add.click();
    await expect(remark).toBeFocused();
  }
  await remark.fill('Reads well');
  await remark.fill('');
  await remark.fill('Reads very well');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.reload();
  await expect(remark).toHaveValue('Reads very well');
  await remark.fill('');
  await expect(remark).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});
