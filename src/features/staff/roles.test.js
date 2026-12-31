import { describe, expect, it } from 'vitest';
import en from '../../i18n/locales/en.json';
import { can, isStaff, roleName } from '../../shared/utils/permissions';
import i18n from '../../i18n';
import { othersThan } from '../../shared/utils/otherNames';
import { GROUPS, keyOf, roleBody, same, toggle, wordOf } from './roles';

describe('what somebody may do', () => {
  it('is what the server says, else the standard of the role', () => {
    const mine = { role: 'teacher', permissions: ['diary.write'] };
    expect([can(mine, 'diary.write'), can(mine, 'marks.write')]).toEqual([true, false]);
    expect([can({ role: 'teacher' }, 'marks.write'), can('clerk', 'marks.write'), can(null, 'marks.write'), can(undefined, 'marks.write')]).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect([isStaff({ role: 'admin' }), isStaff('owner'), isStaff({ role: 'clerk' }), isStaff(null)]).toEqual([true, true, false, false]);
  });
  it('is called as the trust calls it', () => {
    const t = (k) => k;
    expect([roleName(t, { role: 'clerk', roleName: 'Coordinator' }), roleName(t, { role: 'clerk' }), roleName(t, null)]).toEqual([
      'Coordinator',
      'staff.roles.clerk',
      '',
    ]);
  });
});

describe('the ticks of a role', () => {
  it('have words for every permission, each once', () => {
    const all = Object.values(GROUPS).flat();
    expect(new Set(all).size).toBe(all.length);
    expect(all.map((p) => wordOf(p).split('.').at(-1)).sort()).toEqual(Object.keys(en.roles.can).sort());
  });
  it('keep together what needs each other', () => {
    expect(toggle([], 'attendance.override')).toEqual(['attendance.override', 'attendance.write']);
    expect(toggle(['attendance.override', 'attendance.write', 'diary.write'], 'attendance.write')).toEqual(['diary.write']);
    expect(same(['a', 'b'], ['b', 'a']) && !same(['a'], ['a', 'b'])).toBe(true);
  });
  it('turn a role into the one word of the form, and back', () => {
    expect([keyOf({ role: 'clerk', staffRoleId: 7 }), keyOf({ role: 'clerk', staffRoleId: null })]).toEqual(['r7', 'clerk']);
    expect([roleBody('r7'), roleBody('clerk')]).toEqual([{ staffRoleId: 7 }, { role: 'clerk' }]);
  });
});

describe('the name of a role in other languages', () => {
  it('is shown in the language of the app, when the trust has written it', async () => {
    const head = { role: 'owner', roleName: 'Project Head', roleNames: { mr: 'प्रकल्प प्रमुख' } };
    const before = i18n.language;
    await i18n.changeLanguage('mr');
    expect(roleName((k) => k, head)).toBe('प्रकल्प प्रमुख');
    await i18n.changeLanguage('gu');
    expect(roleName((k) => k, head)).toBe('Project Head');
    await i18n.changeLanguage(before);
  });
  it('can be written in the languages in which it is not written yet', () => {
    const others = [othersThan('Coordinator', 'mr'), othersThan('समन्वयक', 'en'), othersThan('समन्वयक', 'hi'), othersThan('સંયોજક', 'en')];
    expect(others.map((x) => x.join())).toEqual(['mr,hi,gu', 'hi,gu,en', 'mr,gu,en', 'mr,hi,en']);
  });
});
