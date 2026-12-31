import { describe, expect, it } from 'vitest';
import en from '../i18n/locales/en.json';
import gu from '../i18n/locales/gu.json';
import hi from '../i18n/locales/hi.json';
import mr from '../i18n/locales/mr.json';
import { PLACES, TABS_OF, homeOf, oftenNeeded, placesFor, tabsOf, whereIs } from './places';
import { routes } from './routes';

const read = (texts) => (key, values) => {
  const text = key.split('.').reduce((o, k) => o?.[k], texts);
  return text?.replace(/{{(\w+)}}/g, (_, k) => values[k]);
};
const LANGUAGES = { en, hi, mr, gu };
const now = (role, more) => ({ role, access: { role }, readOnly: false, yearId: 3, schools: 2, canInstall: true, ...more });
const ids = (role, more) => placesFor(now(role, more)).map((p) => p.id);
const ROLES = ['owner', 'admin', 'clerk', 'teacher'];

describe.each(Object.entries(LANGUAGES))('places in %s', (_, texts) => {
  const t = read(texts);
  it('have a name, a place and other words', () => {
    for (const p of PLACES) {
      expect(t(p.name), p.name).toBeTruthy();
      expect(whereIs(t, p), p.id).not.toMatch(/undefined|{{|^$/);
      expect(t(`search.words.${p.id}`), p.id).toBeTruthy();
    }
    expect(Object.keys(texts.search.words).sort()).toEqual([...new Set(PLACES.map((p) => p.id))].sort());
  });
  it('have words for every tab', () => {
    for (const [kind, tabs] of Object.entries(TABS_OF))
      for (const tab of tabs) {
        expect(t(tab.name), tab.name).toBeTruthy();
        expect(t(`search.tabs.${kind}.${tab.id}`), tab.id).toBeTruthy();
      }
  });
});

describe('places', () => {
  it.each(ROLES)('lead a %s only to pages of that role', (role) => {
    expect(new Set(ids(role)).size).toBe(ids(role).length);
    const paths = routes(role).map((r) => new RegExp(`^${r.path.replace(/:\w+/g, '\\d+')}$`));
    for (const p of placesFor(now(role)))
      expect(
        paths.some((x) => x.test(p.to.split('?')[0])),
        `${p.id}: ${p.to}`,
      ).toBe(true);
    for (const [kind, tabs] of Object.entries(TABS_OF))
      for (const tab of tabsOf(kind, now(role, { mine: true, teaches: true }))) {
        expect(tabs).toContain(tab);
        const to = tab.to({ id: 1, sectionId: 2 }).split('?')[0];
        expect(
          paths.some((x) => x.test(to)),
          to,
        ).toBe(true);
      }
  });
  it('are only those one may use, here and now', () => {
    expect(ids('teacher')).toEqual(expect.arrayContaining(['takeAttendance', 'classDiary', 'changePassword', 'registerWeek']));
    for (const id of ['addStaff', 'resetPassword', 'weeklyOffs', 'colours', 'importStudents', 'streak']) expect(ids('teacher')).not.toContain(id);
    expect(ids('clerk')).toContain('importStudents');
    expect(ids('clerk')).not.toContain('takeAttendance');
    expect(ids('admin')).not.toContain('addSchool');
    expect(ids('owner')).toContain('addSchool');
    expect(ids('admin', { readOnly: true })).not.toContain('addStudent');
    expect(ids('admin', { readOnly: true })).toContain('downloadAttendance');
    expect(ids('admin', { schools: 1 })).not.toContain('switchSchool');
  });
  it('know the tabs of a class for its teacher and for others', () => {
    const own = tabsOf('sections', now('teacher', { mine: true, teaches: true })).map((x) => x.id);
    expect(own).toEqual(['attendance', 'children', 'register', 'syllabus', 'marks', 'results']);
    expect(tabsOf('sections', now('teacher', { mine: false, teaches: false })).map((x) => x.id)).toEqual(['children', 'register', 'syllabus', 'results']);
    expect(homeOf('sections', tabsOf('sections', now('admin'))).id).toBe('page');
    expect(homeOf('sections', tabsOf('sections', now('clerk'))).id).toBe('children');
  });
  it.each(ROLES)('offer a %s some of them at once', (role) => {
    expect(oftenNeeded(placesFor(now(role)), role).length).toBeGreaterThan(3);
  });
});
