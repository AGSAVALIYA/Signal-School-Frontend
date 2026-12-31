import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, login, watchErrors } from './helpers';

// Photos and PDFs of a health check-up: with a new one, added later, opened and deleted.
const main = (page) => page.locator('main');
const phone = () => test.info().project.name !== 'desktop';
const pdf = (name) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF'),
});
// A picture that the browser itself makes, as a phone's camera would.
const photo = async (page, name) => {
  const base64 = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 1600 });
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1200, 1600);
    g.fillStyle = '#123';
    g.font = '80px sans-serif';
    g.fillText('Made-up report', 100, 200);
    return c.toDataURL('image/jpeg').split(',')[1];
  });
  return { name, mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
};

test('a check-up with a photo and a PDF, one more added later, and one deleted', async ({ page }) => {
  const errors = watchErrors(page);
  await login(page, 'sunita@demo.test');
  await page.goto('/students?sectionId=18');
  await main(page)
    .locator('a:is(.row, .open)[href^="/students/"]')
    .nth(phone() ? 3 : 4)
    .click();
  await page.getByRole('tab', { name: 'Health' }).click();
  await main(page).getByRole('button', { name: 'Add health check-up' }).click();
  const dialog = page.getByRole('dialog');
  const save = dialog.getByRole('button', { name: 'Save' });
  await expect(save).toBeDisabled();
  await dialog.getByTestId('health-files').setInputFiles([await photo(page, 'eyes.jpg'), pdf('blood.pdf')]);
  await expect(dialog.getByText('blood.pdf')).toBeVisible();
  await expect(save).toBeEnabled(); // the files are enough
  await expectNoHorizontalScroll(page);
  await save.click();
  await expect(dialog).toHaveCount(0);

  const check = main(page).getByRole('article').first();
  await expect(check.getByRole('link', { name: 'blood.pdf' })).toHaveAttribute('href', /\/files\/health\/.+\.pdf\?/);
  await check.getByRole('button', { name: /^Open eyes/ }).click();
  const picture = page.getByRole('dialog').getByRole('img');
  await expect.poll(() => picture.evaluate((x) => x.naturalHeight)).toBeGreaterThan(1000);
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

  await check.getByTestId('health-files').setInputFiles([pdf('चष्मा.pdf')]);
  await expect(check.getByRole('link', { name: 'चष्मा.pdf' })).toBeVisible();
  await check.getByRole('button', { name: 'Delete: blood.pdf' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(check.getByRole('link', { name: 'blood.pdf' })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});
