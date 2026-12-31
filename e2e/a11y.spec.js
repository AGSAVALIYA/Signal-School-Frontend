import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { login, openAttendance } from './helpers';

// Finished screens, not one that is still fading in.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

// Automated accessibility scan (WCAG 2.1 A/AA rules) of the screens each role uses most.
const PAGES = {
  'sunita@demo.test': ['/', '/attendance', '/students', '/syllabus', '/my-work', '/books', '/books/2?page=3', '/me'],
  'owner@demo.test': [
    '/dashboard',
    '/follow-ups',
    '/attendance',
    '/attendance/register',
    '/students',
    '/students/import',
    '/syllabus',
    '/marks',
    '/marks/results',
    '/marks/results?sectionId=18&term=S1',
    '/marks/results/cards?sectionId=18&term=S1',
    '/marks/cards',
    '/marks/results/cards?sectionId=18&kind=final',
    '/staff/roles',
    '/staff/roles/new',
    '/staff/roles/teacher',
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
    '/years',
    '/years/new',
    '/years/3/children',
    '/holidays',
    '/audit',
    '/school',
    '/school?tab=look',
    '/school?tab=organization',
    '/me',
  ],
  'clerk@demo.test': ['/dashboard', '/follow-ups', '/students'],
};

const scan = async (page) => {
  // A colour that is still changing (the tab just left) is not what people read.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length}× e.g. ${v.nodes[0].target.join(' ')} — ${v.help}`);
};

test('login screen has no accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Log in$/ })).toBeVisible();
  expect(await scan(page)).toEqual([]);
});

for (const [user, paths] of Object.entries(PAGES)) {
  test(`${user} screens have no accessibility violations`, async ({ page }) => {
    test.slow(); // many pages
    await login(page, user);
    const found = [];
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('main h1, main h2').first()).toBeVisible();
      await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 15000 });
      for (const v of await scan(page)) found.push(`${path}: ${v}`);
    }
    expect(found).toEqual([]);
  });
}

test('attendance sheet has no accessibility violations', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await openAttendance(page);
  await expect(page.getByRole('button', { name: /: Absent$/ }).first()).toBeVisible();
  expect(await scan(page)).toEqual([]);
});

test('a forgotten day and its calendar have no accessibility violations', async ({ page }) => {
  await login(page, 'kavita@demo.test');
  const forgotten = page.locator('main').getByRole('link', { name: /Attendance was not taken/ });
  await expect(forgotten).toBeVisible();
  const found = [];
  for (const v of await scan(page)) found.push(`today: ${v}`);
  await forgotten.click();
  await page.getByRole('button', { name: /^Date: / }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: /: Not taken$/ })).toBeVisible();
  for (const v of await scan(page)) found.push(`calendar: ${v}`);
  expect(found).toEqual([]);
});

test('the pages of a child, a class and a person have no accessibility violations', async ({ page }) => {
  await login(page, 'owner@demo.test');
  await page.goto('/students');
  await page.locator('main a:is(.row, .open)').first().click();
  const found = [];
  for (const tab of ['Studies', 'Diary', 'Health', 'Details', 'Past years']) {
    await page.getByRole('tab', { name: tab }).click();
    await expect(page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 15000 });
    for (const v of await scan(page)) found.push(`${tab}: ${v}`);
  }
  await page.goto('/classes');
  await page.locator('main a[href^="/classes/"]').first().click();
  await expect(page.getByRole('heading', { name: 'Subjects' })).toBeVisible();
  for (const v of await scan(page)) found.push(`class: ${v}`);
  await page.goto('/staff');
  await page.locator('main a:is(.row, .open)[href^="/staff/"]').first().click();
  for (const tab of ['Profile', 'Classes', 'Activity']) {
    await page.getByRole('tab', { name: tab }).click();
    await expect(page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 15000 });
    for (const v of await scan(page)) found.push(`staff ${tab}: ${v}`);
  }
  expect(found).toEqual([]);
});
