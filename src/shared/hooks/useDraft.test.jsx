import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import useDraft from './useDraft';

const start = (source) => renderHook(({ s }) => useDraft(s, (x) => ({ ...x })), { initialProps: { s: source } });

describe('useDraft', () => {
  it('follows the server until the user changes something', () => {
    const { result, rerender } = start({ name: 'A' });
    rerender({ s: { name: 'B' } });
    expect(result.current[0]).toEqual({ name: 'B' });
    expect(result.current[2].touched).toBe(false);
  });

  it('keeps what was typed when a refetch brings a new object, and follows again after a save', () => {
    const { result, rerender } = start({ name: 'A' });
    act(() => result.current[1]((d) => ({ ...d, name: 'typed' })));
    rerender({ s: { name: 'A' } });
    expect(result.current[0]).toEqual({ name: 'typed' });
    expect(result.current[2].touched).toBe(true);
    act(() => result.current[2].commit(result.current[0]));
    expect(result.current[2].touched).toBe(false);
    rerender({ s: { name: 'saved by server' } });
    expect(result.current[0]).toEqual({ name: 'saved by server' });
  });
});
