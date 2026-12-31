import { describe, expect, it } from 'vitest';
import { NO_PERSON, contactBody, staffProblem } from './StaffFields';

const person = (more) => ({ ...NO_PERSON, name: 'Asha', ...more });

describe('a person on the staff list', () => {
  it('needs one way to log in', () => {
    expect(staffProblem(person())).toEqual(['phone', 'REQUIRED']);
    for (const way of [{ phone: '9820000000' }, { email: 'a@demo.test' }, { username: 'asha' }]) expect(staffProblem(person(way))).toBeNull();
  });

  it('who does not teach needs only a name', () => {
    expect(staffProblem(person({ role: 'support' }))).toBeNull();
    expect(staffProblem(person({ role: 'support', name: ' ' }))).toEqual(['name', 'REQUIRED']);
  });

  it.each(['ab', '98200', 'asha patil', 'आशा'])('cannot be called %s at login', (username) =>
    expect(staffProblem(person({ username }))).toEqual(['username', 'USERNAME']),
  );

  it('is sent without empty texts, the login name in small letters', () =>
    expect(contactBody(person({ username: ' Asha.Patil ' }))).toEqual({ name: 'Asha', phone: null, email: null, username: 'asha.patil' }));
});
