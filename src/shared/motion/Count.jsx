import { useEffect, useRef } from 'react';
import { pop } from './motion';

// A number that gives a small jump when it changes, so that the eye finds it.
export default function Count({ value }) {
  const el = useRef(null);
  const before = useRef(value);
  useEffect(() => {
    if (before.current !== value) pop(el.current, 1.35);
    before.current = value;
  }, [value]);
  return (
    <span ref={el} style={{ display: 'inline-block', fontVariantNumeric: 'tabular-nums' }}>
      {value}
    </span>
  );
}
