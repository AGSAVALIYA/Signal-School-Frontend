import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

// The form for something new. "New" in the menu opens a page with ?new=1: the form is open at once, and the address is
// tidied up, so that going back or reloading does not open it again.
export default function useAdding() {
  const [params, setParams] = useSearchParams();
  const asked = params.has('new');
  const [adding, setAdding] = useState(asked);
  if (asked && !adding) setAdding(true); // asked for on the page itself
  useEffect(() => {
    if (!asked) return;
    const tidy = (now) => {
      now.delete('new');
      return now;
    };
    setParams(tidy, { replace: true, preventScrollReset: true });
  }, [asked, setParams]);
  return [adding, setAdding];
}
