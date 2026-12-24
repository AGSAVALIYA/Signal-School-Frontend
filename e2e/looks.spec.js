import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { login, watchErrors, expectNoHorizontalScroll, openAttendance } from './helpers';

// Finished screens, not one that is still fading in.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

// The look (Material You): one colour, how strong it shows, and "easier to read". The principal chooses it for the school,
// everybody may have an own one, and whatever is chosen the screens stay readable.
const DEFAULT = { color: '#0B4A8F', tone: 'clear', strong: false };
// One colour of each kind that could go wrong: pale, loud, dark, and the thick lines.
const LOOKS = {
  'soft gold': { color: '#9A6A00', tone: 'soft', strong: false },
  'bright green': { color: '#2E7D32', tone: 'bright', strong: false },
  'clear orange': { color: '#B3541E', tone: 'clear', strong: false },
  'easier to read': { color: '#0B4A8F', tone: 'clear', strong: true },
};
// The main shade the app works out for the purple swatch.
const PURPLE = 'rgb(140, 67, 131)';

const token = async (request, identifier) => {
  const res = await request.post('/api/v1/auth/login', { data: { identifier, password: 'password123' } });
  return { Authorization: `Bearer ${(await res.json()).data.accessToken}` };
};
async function setLook(request, look) {
  const res = await request.patch('/api/v1/school', { data: { look }, headers: await token(request, 'owner@demo.test') });
  expect(res.ok()).toBeTruthy();
}
const setOwn = async (request, who, look) => request.patch('/api/v1/me', { data: { look }, headers: await token(request, who) });

const scan = async (page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.length}× e.g. ${v.nodes[0].target.join(' ')} — ${v.help}`);
};
const settle = (page) => expect(page.getByRole('progressbar')).toHaveCount(0, { timeout: 15000 });
const main = (page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--wait'));
const primary = (page, rgb) =>
  expect
    .poll(async () => {
      const hex = await main(page);
      return `rgb(${[1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16)).join(', ')})`;
    })
    .toBe(rgb);
const BLUE = 'rgb(13, 75, 144)';

test.afterAll(async ({ request }) => {
  await setLook(request, DEFAULT);
  await setOwn(request, 'rahul@demo.test', null);
});

test('principal tries a colour on their own screen, then uses it for the whole school', async ({ page, browser }) => {
  const errors = watchErrors(page);
  await login(page, 'principal@demo.test');
  await page.goto('/school?tab=look');
  await primary(page, BLUE);
  await page.getByRole('button', { name: 'Purple' }).click();
  await primary(page, PURPLE);
  await expect(page.getByRole('button', { name: 'Purple' })).toHaveAttribute('aria-pressed', 'true');
  await expectNoHorizontalScroll(page);

  // Nobody else has it yet: leaving the page forgets it.
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Students' }).click();
  await primary(page, BLUE);
  await page.goBack();
  await page.getByRole('button', { name: 'Purple' }).click();
  await page.getByRole('button', { name: 'Use for the whole school' }).click();
  await expect(page.getByText('Everyone in the school now sees these colours.')).toBeVisible();

  // A teacher logging in on another phone gets the school's colours.
  const teacher = await browser.newPage({ viewport: { width: 360, height: 740 } });
  await login(teacher, 'sunita@demo.test');
  await primary(teacher, PURPLE);
  await teacher.close();

  // Cancel goes back to the saved ones.
  await page.getByRole('button', { name: 'Green', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await primary(page, PURPLE);
  expect(errors).toEqual([]);
});

test('a teacher makes own colours: every tap counts at once, also after a reload', async ({ page, request }) => {
  await setLook(request, DEFAULT);
  const errors = watchErrors(page);
  await login(page, 'rahul@demo.test');
  await page.goto('/me');
  await page.getByRole('link', { name: /My colours/ }).click();
  await expect(page.getByRole('radio', { name: 'Same as the school' })).toBeChecked();
  await page.getByRole('radio', { name: 'My own' }).click();
  const saved = () => page.waitForResponse((r) => r.url().endsWith('/me') && r.request().method() === 'PATCH' && r.ok());
  let answer = saved();
  await page.getByRole('button', { name: 'Purple' }).click();
  await answer;
  await primary(page, PURPLE);
  answer = saved();
  await page.getByRole('switch', { name: /Easier to read/ }).click();
  await answer;
  await page.reload();
  await expect(page.getByRole('switch', { name: /Easier to read/ })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Purple' })).toHaveAttribute('aria-pressed', 'true');

  // Any other colour: the slider also works with the keyboard.
  answer = saved();
  await page.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await answer;
  await expect(page.getByRole('button', { name: 'Purple' })).toHaveAttribute('aria-pressed', 'false');

  answer = saved();
  await page.getByRole('radio', { name: 'Same as the school' }).click();
  await answer;
  await primary(page, BLUE);
  expect(errors).toEqual([]);
});

test('the colour slider follows quick arrow keys', async ({ page }) => {
  await login(page, 'rahul@demo.test');
  await page.goto('/me/look');
  await page.getByRole('radio', { name: 'My own' }).click();
  const slider = page.getByRole('slider', { name: 'Any other colour' });
  await slider.focus();
  await page.keyboard.press('Home');
  for (let i = 0; i < 10; i += 1) await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('30');
  await page.waitForTimeout(800); // saved meanwhile
  await expect(slider).toHaveValue('30');
});

test.describe('while the new colours spread', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('a quick tap is not lost', async ({ page }) => {
    await login(page, 'principal@demo.test');
    await page.goto('/school?tab=look');
    const at = async (name) => {
      const { x, y, width, height } = await page.getByRole('button', { name, exact: true }).boundingBox();
      return [x + width / 2, y + height / 2];
    };
    await page.waitForTimeout(600); // the page has arrived
    await page.getByRole('slider').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const [green, pink] = [await at('Green'), await at('Pink')];
    await page.mouse.click(...green);
    await page.waitForFunction(() => 'spread' in document.documentElement.dataset);
    await page.mouse.click(...pink);
    await expect(page.getByRole('button', { name: 'Pink' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-spread');
  });
});

test('the colour of a picture', async ({ page }) => {
  await login(page, 'principal@demo.test');
  await page.goto('/school?tab=look');
  // A green picture, drawn here.
  const picture = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 60, height: 60 });
    const pen = c.getContext('2d');
    pen.fillStyle = '#1f8a4c';
    pen.fillRect(0, 0, 60, 60);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page
    .locator('main input[type=file]')
    .last()
    .setInputFiles({ name: 'tree.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') });
  await expect(page.getByRole('button', { name: 'Use for the whole school' })).toBeVisible();
  const [r, g, b] = (await main(page))
    .trim()
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16));
  expect(g).toBeGreaterThan(r);
  expect(g).toBeGreaterThan(b);
  await page.getByRole('button', { name: 'Cancel' }).click();
});

for (const [name, look] of Object.entries(LOOKS)) {
  test(`${name}: main screens are accessible and fit the screen`, async ({ page, request }) => {
    await setLook(request, look);
    const errors = watchErrors(page);
    await login(page, 'sunita@demo.test');
    const found = [];
    for (const path of ['/', '/students', '/me/look']) {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
      for (const v of await scan(page)) found.push(`${path}: ${v}`);
    }
    await page.goto('/');
    await openAttendance(page);
    await expect(page.getByRole('button', { name: /: Absent$/ }).first()).toBeVisible();
    for (const v of await scan(page)) found.push(`attendance: ${v}`);
    // The month of the class: every kind of day has its own colour.
    await page.getByRole('button', { name: /^Date: / }).click();
    await expect(page.getByRole('dialog').locator('[data-look=taken]').first()).toBeVisible();
    for (const v of await scan(page)) found.push(`calendar: ${v}`);
    await page.keyboard.press('Escape');
    await page.goto('/me');
    await page.getByRole('button', { name: /Log out/ }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Log out/ })
      .click();
    await login(page, 'principal@demo.test');
    for (const path of ['/dashboard', '/school?tab=look']) {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
      for (const v of await scan(page)) found.push(`${path}: ${v}`);
    }
    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });
}
