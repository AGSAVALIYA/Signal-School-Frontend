import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { session } from '../api/session';
import { useGet, useSession } from '../api/hooks';
import useToday from '../shared/hooks/useToday';

const YearContext = createContext(null);

export const isUnlocked = (year) => Boolean(year?.unlockedUntil && new Date(year.unlockedUntil) > new Date());

// The academic year that is open: the school's current one, unless another was opened under Academic years or on a child's
// "Past years" tab (YearBanner says so and leads back). session.yearId = null: the current year. Which year is the current
// one is decided by the server from the dates; nobody switches it by hand.
export function YearProvider({ children }) {
  const s = useSession();
  const qc = useQueryClient();
  const today = useToday();
  const { data, refetch } = useGet(s.schoolId ? '/academic-years' : null, undefined, { staleTime: 60000, refetchOnWindowFocus: true });
  const years = useMemo(() => data?.data ?? [], [data]);

  // The opened year was deleted or became the current one: without this the server would be asked for it for ever.
  const opened = years.find((y) => y.id === s.yearId);
  const gone = Boolean(s.yearId && years.length && (!opened || opened.status === 'active'));
  useEffect(() => {
    if (gone) session.set({ yearId: null });
  }, [gone]);

  // The new year has begun while the app was open: everything on screen belongs to the old one.
  const currentId = years.find((y) => y.status === 'active')?.id;
  const known = useRef(null);
  useEffect(() => {
    if (known.current && currentId && known.current !== currentId) qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== '/academic-years' });
    known.current = currentId ?? known.current;
  }, [currentId, qc]);

  const value = useMemo(() => {
    const current = years.find((y) => y.status === 'active') || null;
    const selected = (s.yearId && years.find((y) => y.id === s.yearId)) || current;
    const last = current && years.filter((y) => y.startDate < current.startDate).sort((a, b) => (a.startDate < b.startDate ? 1 : -1))[0];
    return {
      years,
      current,
      selected,
      // The year that follows the current one, once it has been prepared.
      next: years.filter((y) => y.status === 'planned' && y.sectionCount > 0).sort((a, b) => (a.startDate < b.startDate ? -1 : 1))[0] ?? null,
      // The year before, as long as its results can still be entered.
      finishing: isUnlocked(last) ? last : null,
      // Holidays between two years: the current one is over, or has not begun yet (a new school).
      phase: !current ? null : today > current.endDate ? 'over' : today < current.startDate ? 'before' : 'running',
      isPast: Boolean(selected && selected.id !== current?.id), // or planned: any year but the current one
      readOnly: Boolean(selected && selected.status === 'closed' && !isUnlocked(selected)),
      refetch,
      setYear(id) {
        session.set({ yearId: id && id !== current?.id ? id : null });
        qc.invalidateQueries();
      },
    };
  }, [years, s.yearId, today, qc, refetch]);

  return <YearContext.Provider value={value}>{children}</YearContext.Provider>;
}

export const useYear = () => useContext(YearContext);
