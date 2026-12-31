import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// The attendance machine for the staff. The test plays the machine itself: it calls the website as a real one does.
const iso = (n) => new Date(Date.now() + n * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);

test('a machine is connected, its people are linked, and the times of the day appear', async ({ page, request }, info) => {
  const errors = watchErrors(page);
  const serial = `E2E${info.project.name.slice(0, 1)}${Date.now()}`.toUpperCase();
  const machine = (path, body) =>
    request.fetch(`/iclock/${path}SN=${serial}`, body === undefined ? {} : { method: 'POST', data: body, headers: { 'Content-Type': 'text/plain' } });
  await login(page, 'owner@demo.test');
  // The second school has no machine yet.
  await page.goto('/school?tab=organization');
  await page.locator('main').getByRole('button', { name: /open|work/i }).first().click(); // prettier-ignore
  await expect(page).toHaveURL(/dashboard/);
  await page.goto('/staff-attendance');
  await expect(page.getByText('Connect the attendance machine')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: 'Add machine' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Add' }).click();
  await expect(dialog.getByRole('textbox', { name: /Serial number/ })).toHaveAttribute('aria-invalid', 'true');
  await dialog.getByRole('textbox', { name: /Serial number/ }).fill(` ${serial.toLowerCase()} `);
  await dialog.getByRole('button', { name: 'Add' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Not connected yet')).toBeVisible();
  await expect(page.locator('dd', { hasText: new URL(page.url()).hostname })).toBeVisible();

  // It calls; the page notices by itself.
  const hello = await (await machine('cdata?options=all&')).text();
  expect(hello).toContain(`GET OPTION FROM: ${serial}`);
  expect(await (await machine('getrequest?')).text()).toContain('DATA QUERY USERINFO');
  await machine('cdata?table=OPERLOG&', 'USER PIN=1\tName=Imran Shaikh\nUSER PIN=2\tName=Visitor card\n');
  const day = iso(-1);
  const log = [`1\t${day} 09:41:10`, `1\t${day} 13:02:00`, `1\t${day} 13:35:00`, `1\t${day} 17:20:00`, `2\t${day} 11:00:00`].join('\n');
  expect(await (await machine('cdata?table=ATTLOG&Stamp=5&', log)).text()).toBe('OK: 5');
  await expect(page.getByText('Connected', { exact: true })).toBeVisible({ timeout: 15000 });

  await page.getByRole('tab', { name: /Who is who \(2\)/ }).click();
  await page.getByRole('button', { name: 'Imran Shaikh on the machine is Imran Shaikh' }).click();
  await expect(page.getByRole('combobox', { name: 'Who is Imran Shaikh?' })).toBeHidden();
  await page.getByRole('combobox', { name: 'Who is Visitor card?' }).click();
  await page.getByRole('option', { name: 'Not one of the staff' }).click();
  await expect(page.getByText('Everybody on the machine is known')).toBeVisible();
  await page.getByRole('radio', { name: 'Chosen' }).click();
  await expect(page.getByRole('combobox', { name: 'Who is Imran Shaikh?' })).toHaveText('Imran Shaikh');
  await expectNoHorizontalScroll(page);

  await page.goto(`/staff-attendance?day=${day}`);
  const main = page.locator('main');
  await expect(main.getByText('09:41').first()).toBeVisible();
  await expect(main.getByText(/13:02, 13:35/).first()).toBeVisible();
  await expect(main.getByText('17:20').first()).toBeVisible();
  // One person: the month.
  await main.getByRole('link', { name: /Imran Shaikh/ }).click();
  await expect(main.getByRole('heading', { name: 'Imran Shaikh' })).toBeVisible();
  await expect(main.getByText('7:39').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  await main.getByRole('button', { name: 'Everybody' }).click();
  await expect(main.getByRole('region', { name: /Staff attendance/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the times of a month, as Excel too, and a machine that is removed', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'principal@demo.test');
  const month = iso(-20).slice(0, 7);
  await page.goto(`/staff-attendance?month=${month}`);
  const table = page.getByRole('region', { name: /Staff attendance/ });
  await expect(table.getByRole('row')).not.toHaveCount(0);
  await expect(table).toContainText(/09:\d\d/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Excel/ }).click()]);
  expect(file.suggestedFilename()).toBe(`staff-attendance-${month}.xlsx`);
  await page.getByRole('radio', { name: 'Other dates' }).click();
  await page.getByLabel('From').fill(iso(-58));
  await expect(page.getByText('How many days each person came in each month.')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('tab', { name: 'Machine' }).click();
  await page.getByRole('button', { name: 'Remove machine' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove machine' }).click();
  await expect(page.getByText('Machine removed')).toBeVisible();
  // What it sent stays.
  await page.getByRole('tab', { name: 'Times' }).click();
  await page.goto(`/staff-attendance?month=${month}`);
  await expect(table).toContainText(/09:\d\d/);
  expect(errors).toEqual([]);
});

test('teachers do not see it', async ({ page }) => {
  await login(page, 'sunita@demo.test');
  await page.goto('/staff-attendance');
  await expect(page.locator('main')).not.toContainText('machine');
});
