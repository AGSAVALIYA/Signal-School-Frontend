import { describe, expect, it } from 'vitest';
import { fileName } from './client';

describe('the name of a downloaded file', () => {
  it('is the one the server gives', () => {
    expect(fileName('attachment; filename=attendance-2026-12.xlsx')).toBe('attendance-2026-12.xlsx');
    expect(fileName('attachment; filename="attendance-Std 1 A-2026-12.xlsx"')).toBe('attendance-Std 1 A-2026-12.xlsx');
    expect(fileName('attachment; filename="a \\"b\\".xlsx"')).toBe('a "b".xlsx');
  });
  it('keeps every script', () => {
    const name = 'attendance-कक्षा 1-2026-12.xlsx';
    expect(fileName(`attachment; filename="attendance-????? 1-2026-12.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}`)).toBe(name);
  });
  it('is left to the page when there is none, or none that can be read', () => {
    expect(fileName(undefined)).toBe('');
    expect(fileName('attachment')).toBe('');
    expect(fileName("attachment; filename=plain.xlsx; filename*=UTF-8''%E0%A4")).toBe('plain.xlsx');
  });
});
