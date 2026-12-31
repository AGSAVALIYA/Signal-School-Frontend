import { expect, test } from '@playwright/test';
import { change, expectNoHorizontalScroll, login, watchErrors } from './helpers.js';

// The office and setup screens. Records these tests add are named "Fork B …" and are deleted again; what cannot be deleted
// (a new person, a new academic year, a closed school) is answered by the test itself, so the database stays as it is.
const dialog = (page) => page.getByRole('dialog');
const main = (page) => page.locator('main');
const phone = () => test.info().project.name === 'phone';
const newName = (what) => `Fork B ${what} ${Date.now().toString(36)}`;

// A tap beside a dialog: it must stay open.
const tapBeside = async (page) => {
  await page.mouse.click(4, 4);
  await page.waitForTimeout(300);
};

const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};

const openYear = async (page, name) => {
  await page.goto('/years');
  await main(page)
    .locator('section')
    .filter({ has: page.getByRole('heading', { name }) })
    .getByRole('button', { name: 'Open this year' })
    .click();
};

let errors;
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test.describe('dashboard', () => {
  test('the health alert opens the list of children, and a child opens at its health tab', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await main(page)
      .getByRole('link', { name: /^Health follow-ups \d+ should see the doctor again$/ })
      .click();
    await expect(page).toHaveURL(/\/follow-ups$/);
    const rows = main(page).locator('a[href*="tab=health"]');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThan(3);
    await expectNoHorizontalScroll(page);
    await rows.first().click();
    await expect(page).toHaveURL(/\/students\/\d+\?tab=health$/);
    await expect(page.getByRole('tab', { name: 'Health' })).toHaveAttribute('aria-selected', 'true');
  });

  test('the office clerk only gets links that open', async ({ page }) => {
    await login(page, 'clerk@demo.test');
    const children = main(page).getByRole('link', { name: /^Students \d+ \d+ classes, \d+ teachers$/ });
    await expect(children).toBeVisible();
    for (const to of ['/staff', '/classes', '/years', '/holidays']) await expect(main(page).locator(`a[href^="${to}"]`)).toHaveCount(0);
    await children.click();
    await expect(page).toHaveURL(/\/students$/);
  });

  test('a day off is not shown as missing attendance', async ({ page }) => {
    await change(page, '**/api/v1/dashboard*', (b) => {
      b.data.today.holiday = { name: null, type: 'weekly_off' };
      b.data.today.sections.forEach((s) => (s.submittedAt = null));
    });
    await login(page, 'principal@demo.test');
    await expect(
      main(page)
        .getByText(/No attendance is needed today|closed today/i)
        .first(),
    ).toBeVisible();
    await expect(main(page).getByText(/not taken/i)).toHaveCount(0);
  });
});

test.describe('teachers and staff', () => {
  test('one person is found by mobile number and opened', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/staff');
    await page.getByLabel('Search', { exact: true }).fill('9820000003');
    await expect(main(page).getByText('1 person')).toBeVisible();
    await main(page)
      .getByRole('link', { name: /Ganesh Pawar/ })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ganesh Pawar' })).toBeVisible();
    await expect(page.getByLabel('Mobile number')).toHaveValue('9820000003');
    await page.getByRole('tab', { name: 'Activity' }).click();
    await expect(page).toHaveURL(/tab=activity/);
    await expect(main(page).getByText('Something went wrong')).toHaveCount(0);
  });

  test('a mobile number in use is explained, and a tap beside the form keeps what was typed', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/staff');
    await page.getByRole('button', { name: 'Add teacher or staff' }).click();
    await dialog(page).getByLabel(/^Name/).fill('Fork B Person');
    await dialog(page).getByLabel('Mobile number').fill('9820000003');
    await tapBeside(page);
    await expect(dialog(page).getByLabel(/^Name/)).toHaveValue('Fork B Person');
    await dialog(page).getByRole('button', { name: 'Add' }).click();
    await expect(dialog(page).getByText(/already uses this mobile number/)).toBeVisible();
    await expect(dialog(page).getByLabel(/^Name/)).toHaveValue('Fork B Person');
    await expect(dialog(page).getByLabel('Mobile number')).toBeFocused();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Stay here' }).click();
    // "Cancel" asks as well: it is as easily touched as the space beside the form.
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('the temporary password stays until it is shared', async ({ page }) => {
    await page.route('**/api/v1/users', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            status: 201,
            json: { data: { user: { id: 999999, name: 'Fork B Person', phone: '9822200000', email: null, role: 'teacher' }, tempPassword: 'Mango-4821' } },
          })
        : route.fallback(),
    );
    await login(page, 'principal@demo.test');
    await page.goto('/staff');
    await page.getByRole('button', { name: 'Add teacher or staff' }).click();
    await dialog(page).getByLabel(/^Name/).fill('Fork B Person');
    await dialog(page).getByLabel('Mobile number').fill('9822200000');
    await dialog(page).getByRole('button', { name: 'Add' }).click();
    await expect(dialog(page).getByText('Mango-4821')).toBeVisible();
    await tapBeside(page);
    await expect(dialog(page).getByText('Mango-4821')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Have you shared the password?')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).last().click();
    await expect(dialog(page).getByText('Mango-4821')).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Copy message' })).toBeVisible();
  });

  // A person is never deleted; these two are made inactive at the end.
  test('a teacher gets a login name, and somebody who does not teach needs only a name', async ({ page, browser }) => {
    const id = `${Date.now().toString(36)}x`;
    const add = async (name) => {
      await page.goto('/staff');
      await page.getByRole('button', { name: 'Add teacher or staff' }).click();
      await dialog(page).getByLabel(/^Name/).fill(name);
    };
    const send = () => dialog(page).getByRole('button', { name: 'Add' }).click();
    const deactivate = async () => {
      await main(page).getByRole('button', { name: 'Make inactive' }).click();
      await dialog(page).getByRole('button', { name: 'Make inactive' }).click();
      await expect(main(page).getByRole('button', { name: 'Make active again' })).toBeVisible();
    };
    const open = async (name) => {
      await page.goto('/staff');
      await page.getByLabel('Search', { exact: true }).fill(name);
      await main(page)
        .getByRole('link', { name: new RegExp(name) })
        .click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    };
    await login(page, 'principal@demo.test');

    const teacher = `Fork H teacher ${id}`;
    await add(teacher);
    await dialog(page).getByLabel('Login name').fill('no spaces');
    await send();
    await expect(dialog(page).getByText(/3 to 40 small English letters/)).toBeVisible();
    await dialog(page).getByLabel('Login name').fill(`Fork.${id}`);
    await send();
    await expect(dialog(page).getByText(`fork.${id}`)).toBeVisible();
    const password = await dialog(page).locator('b').nth(1).textContent();
    await dialog(page).getByRole('button', { name: 'Done' }).click();

    const phone = await (await browser.newContext()).newPage();
    await phone.goto('/');
    await phone.getByRole('radio', { name: 'English' }).click();
    await phone.getByLabel(/login name/).fill(`FORK.${id}`);
    await phone.getByLabel(/^Password/).fill(password);
    await phone.getByRole('button', { name: 'Log in' }).click();
    await expect(phone.getByText(`Welcome, ${teacher}`)).toBeVisible();
    await phone.context().close();

    await open(teacher);
    await expect(main(page).getByText(/You can add a mobile number/)).toBeVisible();
    await deactivate();

    const helper = `Fork H helper ${id}`;
    await add(helper);
    await choose(page, dialog(page), 'Role', 'Non-teaching staff');
    await expect(dialog(page).getByLabel('Login name')).toHaveCount(0);
    await send();
    await expect(page.getByText(`${helper} is on the list`)).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await open(helper);
    await expect(page.getByRole('tab', { name: 'Classes' })).toHaveCount(0);
    await expect(main(page).getByRole('button', { name: 'Reset password' })).toHaveCount(0);
    await deactivate();
  });

  test('a principal cannot change a trust owner or their own role', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/staff');
    await main(page)
      .getByRole('link', { name: /Meera Kulkarni/ })
      .click();
    await expect(main(page).getByText('Only a trust owner can change this account.')).toBeVisible();
    await expect(page.getByLabel(/^Name/)).toBeDisabled();
    for (const name of ['Reset password', 'Make inactive']) await expect(main(page).getByRole('button', { name })).toHaveCount(0);
    await page.goto('/staff');
    await main(page)
      .getByRole('link', { name: /Anita Deshmukh/ })
      .click();
    await expect(main(page).getByText('You cannot change your own role')).toBeVisible();
    await expect(main(page).getByRole('button', { name: 'Make inactive' })).toHaveCount(0);
  });

  test('leaving a changed profile asks first', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/staff');
    await main(page)
      .getByRole('link', { name: /Rahul Verma/ })
      .click();
    await page.getByLabel(/^Name/).fill('Fork B not saved');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByText('Your changes are not saved')).toBeVisible();
    await page.getByRole('button', { name: 'Stay here' }).click();
    await expect(page.getByLabel(/^Name/)).toHaveValue('Fork B not saved');
  });
});

const openClass = async (page, name) => {
  await page.goto('/classes');
  await main(page)
    .getByRole('link', { name: new RegExp(`^${name}`) })
    .click();
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
};
const removeClass = async (page, name) => {
  await openClass(page, name);
  await main(page).getByRole('button', { name: 'Delete this class' }).click();
  await dialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL(/\/classes$/);
  await expect(main(page).getByText(name, { exact: true })).toHaveCount(0);
};
// Adds a class and its subjects; the class stays open.
const addClass = async (page, name, subjects) => {
  await page.goto('/classes');
  await choose(page, main(page), 'Class level', 'Std 7');
  await choose(page, main(page), 'Subjects and plan like', 'Start empty');
  await page.getByLabel(/^Class name/).fill(name);
  // Going on before the answer would take the class back on a slow machine: the page is left while it is being sent.
  const added = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/v1/sections'));
  await main(page).getByRole('button', { name: 'Add' }).click();
  await added;
  await openClass(page, name);
  await page.getByLabel('New subjects').fill(subjects);
  await main(page).getByRole('button', { name: 'Add' }).click();
  for (const subject of subjects.split(', ')) await expect(main(page).getByText(subject, { exact: true })).toBeVisible();
};

test.describe('classes and activities', () => {
  test('a class without a level, and a class with children, explain themselves', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/classes');
    await page.getByLabel(/^Class name/).fill('Fork B class');
    await main(page).getByRole('button', { name: 'Add' }).first().click();
    await expect(main(page).getByText('Choose the class level first')).toBeVisible();
    await expect(page.getByLabel(/^Class name/)).toHaveValue('Fork B class');
    await main(page)
      .getByRole('link', { name: /^Std 1 A/ })
      .click();
    await main(page).getByRole('button', { name: 'Delete this class' }).click();
    await expect(dialog(page).getByText('Std 1 A cannot be deleted yet')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Show the students' }).click();
    await expect(page).toHaveURL(/\/students\?.*sectionId=\d+/);
  });

  test('a class can be added, given subjects, renamed and deleted', async ({ page }) => {
    const name = newName('class');
    await login(page, 'principal@demo.test');
    await addClass(page, name, 'Hindi, Maths');
    await main(page).getByRole('button', { name: 'Change the name of Maths' }).click();
    await dialog(page).getByRole('textbox').fill('Hindi');
    await dialog(page).getByRole('button', { name: 'Save' }).click();
    await expect(dialog(page).getByText('This name is already used')).toBeVisible();
    await dialog(page).getByRole('textbox').fill('Science');
    await dialog(page).getByRole('textbox').press('Enter');
    await expect(dialog(page)).toHaveCount(0);
    await expect(main(page).getByText('Science', { exact: true })).toBeVisible();
    await main(page)
      .getByRole('button', { name: `Change the name of ${name}` })
      .click();
    await dialog(page).getByRole('textbox').fill(`${name} B`);
    await dialog(page).getByRole('button', { name: 'Save' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await removeClass(page, `${name} B`);
  });

  test('a new class takes over the subjects of a class of its level', async ({ page }) => {
    const name = newName('like');
    await login(page, 'principal@demo.test');
    await page.goto('/classes');
    await choose(page, main(page), 'Class level', 'Std 7');
    await expect(main(page).getByRole('combobox', { name: 'Subjects and plan like' })).toHaveText('Std 7 A');
    await page.getByLabel(/^Class name/).fill(name);
    await main(page).getByRole('button', { name: 'Add' }).click();
    await openClass(page, name);
    await expect(main(page).getByText('Maths', { exact: true })).toBeVisible();
    await removeClass(page, name);
  });

  test('a new class gets a teacher and a syllabus, and a topic is marked as taught', async ({ page }) => {
    const name = newName('syllabus');
    await login(page, 'principal@demo.test');
    await addClass(page, name, 'Maths');
    await choose(page, main(page), 'Class teacher', 'Farida Shaikh');
    await expect(page.getByText('Saved')).toBeVisible();

    await page.goto('/staff');
    await main(page)
      .getByRole('link', { name: /Farida Shaikh/ })
      .click();
    await page.getByRole('tab', { name: 'Classes' }).click();
    await expect(main(page).getByText(name)).toHaveCount(1);
    await choose(page, main(page), 'Class', name);
    await choose(page, main(page), 'Subject', 'Maths');
    await main(page).getByRole('button', { name: 'Add' }).click();
    await expect(main(page).getByRole('button', { name: new RegExp(`Take away.*${name}`) })).toHaveCount(2);
    await main(page)
      .getByRole('button', { name: new RegExp(`Take away.*${name}`) })
      .first()
      .click();
    await dialog(page).getByRole('button', { name: 'Take away' }).click();
    await expect(main(page).getByRole('button', { name: new RegExp(`Take away.*${name}`) })).toHaveCount(1);

    await page.goto('/syllabus');
    await choose(page, main(page), 'Class', name);
    await main(page).getByRole('link', { name: /Maths/ }).click();
    await main(page).getByRole('button', { name: 'Add topics' }).click();
    // The month of today is open. Topics still in the box are saved too.
    await page.getByLabel('Add topics').fill('Counting\nAdding');
    await main(page).getByRole('button', { name: 'Save' }).click();
    await expect(main(page).getByText('0 of 2 topics taught (0%)')).toBeVisible();
    // A principal who fills in for somebody may do it without a photo.
    await main(page).getByRole('checkbox', { name: 'Counting' }).click();
    await dialog(page).getByRole('button', { name: 'Mark as done' }).click();
    await expect(main(page).getByText('1 of 2 topics taught (50%)')).toBeVisible();
    // The class's own month shows the same, and the rest is marked there.
    await page.goto('/syllabus');
    await choose(page, main(page), 'Class', name);
    await expect(main(page).getByText('1 of 2 topics taught', { exact: true })).toBeVisible();
    await main(page).getByRole('checkbox', { name: 'Adding' }).click();
    await dialog(page).getByRole('button', { name: 'Mark as done' }).click();
    await expect(main(page).getByText('2 of 2 topics taught', { exact: true })).toBeVisible();
    await removeClass(page, name);
  });

  test('children of every class can be chosen for an activity', async ({ page }) => {
    const name = newName('activity');
    const box = dialog(page);
    const members = (count) => main(page).getByRole('button', { name: `${name}: ${count}` });
    await login(page, 'principal@demo.test');
    await page.goto('/classes?tab=activities');
    await page.getByLabel('New activity').fill(name);
    await main(page).getByRole('button', { name: 'Add' }).first().click();
    await members('0 members').click();
    await expect(box.getByRole('checkbox')).toHaveCount(50);
    const first = await box.getByRole('checkbox').first().locator('xpath=ancestor::label').textContent();
    await box.getByRole('checkbox').first().check();
    await box.getByRole('button', { name: /^Show more/ }).click();
    await expect(box.getByRole('checkbox')).toHaveCount(100);

    // Another list does not lose the child chosen before.
    await choose(page, box, 'Class', 'Std 7 A');
    await expect(box.getByRole('checkbox').first().locator('xpath=ancestor::label')).toContainText('Std 7 A');
    await box.getByRole('checkbox').first().check();
    await expect(box.getByText('2 children chosen')).toBeVisible();
    await tapBeside(page);
    await box.getByRole('button', { name: 'Save' }).click();
    await expect(box).toHaveCount(0, { timeout: 15000 });

    await members('2 members').click();
    await expect(box.getByText('2 children chosen')).toBeVisible();
    await expect(box.getByRole('checkbox', { name: first, exact: true })).toBeChecked();
    await box.getByRole('button', { name: 'Cancel' }).click();
    await main(page)
      .getByRole('button', { name: `Delete: ${name}` })
      .click();
    await expect(box.getByText(/2 members/)).toBeVisible();
    await box.getByRole('button', { name: 'Delete' }).click();
    await expect(main(page).getByText(name)).toHaveCount(0, { timeout: 15000 });
  });
});

test.describe('holidays', () => {
  test('several days are added, shown and deleted as one entry', async ({ page }) => {
    const [from, to] = phone() ? ['2027-03-02', '2027-03-04'] : ['2027-03-08', '2027-03-10'];
    const name = newName('days');
    await login(page, 'principal@demo.test');
    await page.goto('/holidays');
    await page.getByLabel(/^First day/).fill(to);
    await page.getByLabel(/^Last day/).fill(from);
    await page.getByLabel('Holiday name').fill(name);
    await main(page).getByRole('button', { name: 'Add' }).click();
    await expect(main(page).getByText('The last day is before the first day')).toBeVisible();
    await page.getByLabel(/^First day/).fill(from);
    await page.getByLabel(/^Last day/).fill(to);
    await main(page).getByRole('button', { name: 'Add' }).click();
    await expect(page.getByText('3 days added')).toBeVisible();
    await expect(main(page).getByText(name)).toHaveCount(1);
    await expect(
      main(page)
        .getByText(/3 days/)
        .first(),
    ).toBeVisible();
    await main(page)
      .getByRole('button', { name: new RegExp(`Delete.*${name}`) })
      .click();
    await expect(dialog(page).getByText(/All 3 days are deleted/)).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Delete' }).click();
    await expect(main(page).getByText(name)).toHaveCount(0);
  });

  test('a closed year shows its holidays but no form', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await openYear(page, '2025-26');
    if (phone()) await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('link', { name: /^Holidays/ }).click();
    await expect(page.getByRole('heading', { name: 'Holidays', level: 1 })).toBeVisible();
    await expect(main(page).getByRole('button', { name: /^Delete/ })).toHaveCount(0);
    await expect(page.getByLabel('Holiday name')).toHaveCount(0);
  });
});

test.describe('another academic year', () => {
  const banner = (page) =>
    main(page)
      .getByText(/2025-26/)
      .first();

  test('opens under Academic years, says so on every screen, and one tap leads back', async ({ page, context }) => {
    await login(page, 'principal@demo.test');
    await expect(page.locator('header').getByRole('combobox')).toHaveCount(0);
    await openYear(page, '2025-26');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(main(page).getByText('You are looking at 2025-26.', { exact: false })).toBeVisible();
    await page.reload();
    await expect(banner(page)).toBeVisible();

    // A class belongs to its year: the way back leads to the classes of the current year.
    await page.getByRole('link', { name: 'Attendance', exact: true }).click();
    await main(page).locator('a[href^="/attendance/"]:not([href$="register"])').first().click();
    await expect(page).toHaveURL(/\/attendance\/\d+/);
    await expectNoHorizontalScroll(page);

    // Whoever starts the app anew is in the current year.
    const anew = await context.newPage();
    await anew.goto('/dashboard');
    await expect(anew.getByRole('heading', { level: 1, name: /^Namaste/ })).toBeVisible();
    await expect(anew.getByText(/You are looking at/)).toHaveCount(0);
    await anew.close();

    await page.getByRole('button', { name: 'Back to 2026-27' }).click();
    await expect(page).toHaveURL(/\/attendance$/);
    await expect(main(page).getByText(/You are looking at/)).toHaveCount(0);
  });

  test('a planned year opens at its classes; a year that is gone does not lock anyone in', async ({ page }) => {
    let gone = false;
    await change(page, '**/api/v1/academic-years', (b) => {
      const other = b.data.find((y) => y.name === '2025-26');
      if (gone) b.data.splice(b.data.indexOf(other), 1);
      else other.status = 'planned';
    });
    await login(page, 'principal@demo.test');
    await openYear(page, '2025-26');
    await expect(page).toHaveURL(/\/classes$/);
    await expect(main(page).getByText('You are in 2025-26, the year being prepared.', { exact: false })).toBeVisible();
    gone = true;
    await page.reload();
    await expect(main(page).getByText('Std 1 A').first()).toBeVisible();
    await expect(main(page).getByText(/the year being prepared/)).toHaveCount(0);
  });
});

test.describe('new academic year', () => {
  test('choices survive going back, and nothing is lost by leaving', async ({ page }) => {
    let sent;
    await page.route('**/api/v1/academic-years/rollover', (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ status: 400, json: { error: { code: 'YEAR_OVERLAP', message: 'overlap' } } });
    });
    await login(page, 'principal@demo.test');
    await page.goto('/years/new');
    const next = page.getByRole('button', { name: 'Next' });
    await next.click();
    await page.getByRole('checkbox', { name: 'Create Std 7 A' }).uncheck();
    await next.click();
    await expect(next).toBeDisabled();
    await expect(
      main(page)
        .getByText(/needs? a new class chosen/)
        .first(),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).last().click();
    await expect(page.getByRole('checkbox', { name: 'Create Std 7 A' })).not.toBeChecked();
    await page.getByRole('checkbox', { name: 'Create Std 7 A' }).check();
    // Correcting the first step keeps the later ones.
    await page.getByRole('button', { name: 'Back' }).last().click();
    await page.getByLabel(/^Name/).fill('2027-28 test');
    await next.click();
    await next.click();
    await next.click();
    await expect(main(page).getByRole('heading', { name: '2027-28 test' })).toBeVisible();
    await expect(main(page).getByText(/2027-28 test starts by itself on/)).toBeVisible();
    await page.getByRole('button', { name: 'Create the new year' }).click();
    // The refusal is about the dates: the wizard is back where they can be changed.
    await expect(page.getByLabel(/^Name/)).toHaveValue('2027-28 test');
    expect(sent.plan.name).toBe('2027-28 test');
    if (phone()) await page.getByRole('button', { name: 'Back' }).first().click();
    else await page.getByRole('link', { name: 'Holidays' }).click();
    await expect(page.getByText('Your changes are not saved')).toBeVisible();
    await page.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page).not.toHaveURL(/years\/new/);
  });
});

test.describe('school settings', () => {
  test('the number of days can be emptied, and leaving asks first', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/school');
    const days = page.getByLabel('Days teachers can change old attendance');
    await days.fill('');
    await expect(days).toHaveValue('');
    await main(page).getByRole('button', { name: 'Save' }).click();
    await expect(main(page).getByText('Enter a number from 0 to 60')).toBeVisible();
    await page.getByRole('link', { name: 'Today', exact: true }).click();
    await page.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('a closed school can be opened again, and missing numbers show as a dash', async ({ page }) => {
    let restored = false;
    await change(page, '**/api/v1/organization/summary', (b) => {
      b.data.push({
        ...b.data[0],
        id: 999999,
        name: 'Fork B school',
        status: restored ? 'active' : 'archived',
        students: 0,
        teachers: 0,
        attendancePercent: null,
        syllabusPercent: null,
      });
    });
    await page.route('**/api/v1/schools/999999/restore', (route) => {
      restored = true;
      return route.fulfill({ json: { data: { id: 999999, name: 'Fork B school', status: 'active' } } });
    });
    await login(page, 'owner@demo.test');
    await page.goto('/school?tab=organization');
    await expect(main(page).getByText('Fork B school')).toBeVisible();
    await expect(main(page).getByText('–%')).toHaveCount(0);
    await main(page).getByRole('button', { name: 'Open again' }).click();
    await expect(page.getByText('Fork B school is open again')).toBeVisible();
    await expect(main(page).getByRole('button', { name: 'Open again' })).toHaveCount(0);
  });
});

// One run at a time: both sizes would rename the same school.
test('a changed school name is shown in the bar at once', async ({ page }) => {
  test.skip(phone(), 'runs once, on the desktop size');
  await login(page, 'owner@demo.test');
  await page.goto('/school?tab=organization');
  await main(page).getByRole('button', { name: 'Work in this school' }).click();
  const bar = page.locator('header');
  await expect(bar.getByText('Signal Shala, Nerul')).toBeVisible();
  await page.goto('/school');
  const rename = async (name) => {
    await page.getByLabel('School name').fill(name);
    await main(page).getByRole('button', { name: 'Save' }).click();
    await expect(bar.getByText(name, { exact: true })).toBeVisible();
    await expect(main(page).getByRole('button', { name: 'Save' })).toBeDisabled();
  };
  await rename('Fork B school');
  await rename('Signal Shala, Nerul');
});

test.describe('syllabus', () => {
  const openPlan = async (page) => {
    await page.goto('/syllabus');
    await main(page)
      .getByRole('link', { name: /Std 5 A/ })
      .click();
    await main(page).getByRole('link', { name: 'Whole year' }).first().click();
    await main(page).getByRole('button', { name: 'Edit the plan' }).click();
  };

  test('typed topics are not lost by leaving the page', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await openPlan(page);
    await page.getByLabel('Add topics').fill('Fork B topic');
    await page.getByRole('button', { name: 'Back' }).first().click();
    await page.getByRole('button', { name: 'Stay here' }).click();
    await expect(page.getByLabel('Add topics')).toHaveValue('Fork B topic');
    await page.getByRole('button', { name: 'Back' }).first().click();
    await page.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page.getByLabel('Add topics')).toHaveCount(0);
  });

  test('a month of the year opens with a tap, and stays after a reload', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/syllabus');
    const june = main(page).getByRole('button', { name: /^June: / });
    await june.click();
    await expect(june).toHaveAttribute('aria-pressed', 'true');
    await expect(main(page).getByRole('heading', { name: 'June' })).toBeVisible();
    await page.reload();
    await expect(main(page).getByRole('heading', { name: 'June' })).toBeVisible();
  });
});

test('every entry of the activity log is written in words', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/audit');
  await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(main(page).getByText(/audit\.actions|\b(grade|section|subject|activity|holiday|school|user)\.[a-z_]+/)).toHaveCount(0);
});
