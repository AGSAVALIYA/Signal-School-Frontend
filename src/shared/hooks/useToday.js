import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { todayISO } from '../utils/format';

// Today's date. A phone keeps the app open overnight: when it is looked at again on another day, yesterday's screens
// ("attendance saved") must not stay.
export default function useToday() {
  const qc = useQueryClient();
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const look = () => {
      if (document.visibilityState !== 'visible' || todayISO() === today) return;
      setToday(todayISO());
      qc.invalidateQueries();
    };
    const timer = setInterval(look, 60000);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [today, qc]);
  return today;
}
