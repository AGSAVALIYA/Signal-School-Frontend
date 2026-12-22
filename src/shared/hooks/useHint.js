import { useCallback, useEffect, useState } from 'react';

// A short explanation that a screen shows on its own only the first few times on this phone (or until it is closed).
// After that it stays behind the "?" button. Holds no personal data.
const KEY = 'ss.hints';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const write = (key, times) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [key]: times }));
  } catch {
    /* storage blocked: the hint simply shows again */
  }
};

export default function useHint(key, times = 3) {
  const [show, setShow] = useState(() => (read()[key] || 0) < times);
  useEffect(() => {
    if (show) write(key, (read()[key] || 0) + 1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per visit
  const close = useCallback(() => {
    write(key, times);
    setShow(false);
  }, [key, times]);
  return [show, close];
}
