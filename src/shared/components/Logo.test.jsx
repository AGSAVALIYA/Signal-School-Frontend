import { existsSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import i18n, { LANGUAGES } from '../../i18n';
import { Letterhead, MARK } from './Logo';

afterEach(() => i18n.changeLanguage('en'));
const logos = () => [...document.querySelectorAll('img')].map((img) => img.getAttribute('src'));

describe('logos', () => {
  it('has a file for every language, Marathi with Marathi letters', async () => {
    for (const { code } of LANGUAGES) {
      await i18n.changeLanguage(code);
      const { unmount } = render(<Letterhead school={{ name: 'Signal Shala, Thane', logoUrl: null }} />);
      for (const src of [...logos(), MARK]) expect(existsSync(`public${src}`), src).toBe(true);
      expect(logos().every((src) => src.includes('-mr.') === (code === 'mr'))).toBe(true);
      unmount();
    }
  });

  it("shows the school's own logo when it has one, beside the parent organisation", () => {
    render(<Letterhead school={{ name: 'Signal Shala, Thane', logoUrl: '/files/schools/1/a.jpg' }} />);
    expect(logos()).toEqual(['/files/schools/1/a.jpg', '/samarth-bharat.webp']);
    expect(screen.getByAltText('Samarth Bharat Vyaspeeth')).toBeTruthy();
  });
});
