import { describe, expect, it } from 'vitest';
import { namesToSend, othersThan } from './otherNames';
import { writtenIn } from './transliterate';

describe('a name in the other languages', () => {
  it('knows the usual names from English letters', () => {
    expect(writtenIn('Asha Patil', 'en')).toEqual({ mr: 'आशा पाटील', hi: 'आशा पाटील', gu: 'આશા પાટીલ' });
    expect(writtenIn('sunil  JADHAV', 'mr').mr).toBe('सुनील  जाधव');
  });
  it('writes others as they sound', () => {
    const heard = { Lekha: 'लेखा', Ovi: 'ओवी', Neel: 'नील', Tushar: 'तुशर', Sharvari: 'शर्वरी', Bhumi: 'भुमी', Satpute: 'सतपुते', Mandar: 'मंदर', Aai: 'आई' };
    for (const [latin, deva] of Object.entries(heard)) expect([latin, writtenIn(latin, 'en').mr]).toEqual([latin, deva]);
  });
  it('writes Marathi and Gujarati names in the other letters', () => {
    expect(writtenIn('आशा पवार', 'mr')).toEqual({ hi: 'आशा पवार', gu: 'આશા પવાર', en: 'Asha Pawar' });
    expect(writtenIn('આશા પવાર', 'gu')).toEqual({ mr: 'आशा पवार', hi: 'आशा पवार', en: 'Asha Pawar' });
    const latin = { लेखा: 'Lekha', मंदार: 'Mandar', विश्वास: 'Vishvas', तुषार: 'Tushar', सातपुते: 'Satpute', अंबिका: 'Ambika' };
    for (const [deva, heard] of Object.entries(latin)) expect([deva, writtenIn(deva, 'mr').en]).toEqual([deva, heard]);
  });
  it('is asked for in the languages it is not written in', () => {
    expect([othersThan('Asha', 'mr'), othersThan('आशा', 'hi')].map((x) => x.join())).toEqual(['mr,hi,gu', 'mr,gu,en']);
    expect(namesToSend('आशा', { mr: 'old', hi: ' आशा ', gu: '' }, 'mr')).toEqual({ hi: 'आशा', gu: null, en: null });
  });
});
