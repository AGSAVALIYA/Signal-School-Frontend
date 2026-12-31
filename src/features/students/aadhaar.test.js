import { describe, expect, it } from 'vitest';
import { inFours, isAadhaar, masked } from './aadhaar';
import { schemaFor, toBody, toForm } from './studentSchema';

describe('Aadhaar number', () => {
  it('is checked by its last digit', () => {
    expect(['234123412346', '2341 2341 2346', '9999-4105-7058'].every(isAadhaar)).toBe(true);
    expect(['234123412345', '243123412346', '134123412346', '1234', 'XXXX XXXX 2346'].some(isAadhaar)).toBe(false);
  });
  it('is written in fours', () => {
    expect([inFours('234123412346'), masked('2346'), masked(null)]).toEqual(['2341 2341 2346', 'XXXX XXXX 2346', '']);
  });
  it('is sent only when it was typed anew, and taken away when the box was emptied', () => {
    const child = { name: 'Asha', aadhaarLast4: '2346', enrollment: { classSectionId: 1 } };
    const form = toForm(child);
    expect(form.aadhaar).toBe('XXXX XXXX 2346');
    expect(toBody(form, child)).not.toHaveProperty('aadhaar');
    expect(toBody({ ...form, aadhaar: '9999 4105 7058' }, child).aadhaar).toBe('9999 4105 7058');
    expect(toBody({ ...form, aadhaar: '' }, child).aadhaar).toBeNull();
    const wrong = (aadhaar) =>
      schemaFor(true, child)
        .safeParse({ ...form, aadhaar })
        .error?.issues.map((i) => i.message);
    expect(wrong(form.aadhaar)).toBeUndefined();
    expect(wrong('')).toBeUndefined();
    expect(wrong('XXXX XXXX 2347')).toEqual(['AADHAAR']);
    expect(wrong('2346')).toEqual(['AADHAAR']);
  });
});
