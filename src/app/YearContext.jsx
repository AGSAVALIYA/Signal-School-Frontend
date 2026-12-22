import { createContext, useContext, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { session } from '../api/session';
import { useGet, useSession } from '../api/hooks';

const YearContext = createContext(null);

// The academic year that is open: the school's current one, unless another was opened under Academic years or on a child's
// "Past years" tab (YearBanner says so and leads back). session.yearId = null: the current year.
export function YearProvider({ children }) {
  const s = useSession();
  const qc = useQueryClient();
  const { data, refetch } = useGet(s.schoolId ? '/academic-years' : null, undefined, { staleTime: 60000, meta: { noYear: true } });
  const years = useMemo(() => data?.data ?? [], [data]);

  // The opened year was deleted or became the current one: without this the server would be asked for it for ever.
  const opened = years.find((y) => y.id === s.yearId);
  const over = Boolean(s.yearId && years.length && (!opened || opened.status === 'active'));
  useEffect(() => {
    if (over) session.set({ yearId: null });
  }, [over]);

  const value = useMemo(() => {
    const current = years.find((y) => y.status === 'active') || null;
    const selected = (s.yearId && years.find((y) => y.id === s.yearId)) || current;
    const readOnly = Boolean(selected && selected.status === 'closed' && !(selected.unlockedUntil && new Date(selected.unlockedUntil) > new Date()));
    return {
      years,
      current,
      selected,
      isPast: Boolean(selected && selected.id !== current?.id), // or planned: any year but the current one
      readOnly,
      refetch,
      setYear(id) {
        session.set({ yearId: id && id !== current?.id ? id : null });
        qc.invalidateQueries();
      },
    };
  }, [years, s.yearId, qc, refetch]);

  return <YearContext.Provider value={value}>{children}</YearContext.Provider>;
}

export const useYear = () => useContext(YearContext);
