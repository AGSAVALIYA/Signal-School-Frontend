import { keepPreviousData, useInfiniteQuery, useMutation, useQueries, useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { api, inYear } from './client';
import { invalidate } from './queryClient';
import { session } from './session';

export const useSession = () => useSyncExternalStore(session.subscribe, session.get);

// Query keyed by URL + params + school + year, so switching school or year refetches cleanly. No URL = not yet.
// `year`: another academic year than the one on screen.
export function useGet(url, params, { enabled = true, year, ...options } = {}) {
  const { schoolId, yearId } = useSession();
  return useQuery({
    queryKey: [url, params ?? null, schoolId ?? null, year ?? yearId ?? null],
    queryFn: () => api.get(url, params, inYear(year)),
    ...options,
    enabled: Boolean(url) && enabled,
  });
}

// The same address asked with several params, e.g. for every class; each answer is the one that useGet with these params has.
export function useGetEach(url, list) {
  const { schoolId, yearId } = useSession();
  return useQueries({
    queries: list.map((params) => ({ queryKey: [url, params, schoolId ?? null, yearId ?? null], queryFn: () => api.get(url, params) })),
  });
}

// A long list loaded page by page: `data` is every row loaded so far, `meta.total` how many there are.
// Show <ShowMore q={q} /> under the list. The current rows stay on screen while a new search loads.
export function useGetPages(url, params, { enabled = true, pageSize = 50, ...options } = {}) {
  const { schoolId, yearId } = useSession();
  return useInfiniteQuery({
    queryKey: [url, { ...params, pageSize }, schoolId ?? null, yearId ?? null, 'pages'],
    queryFn: ({ pageParam }) => api.get(url, { ...params, page: pageParam, pageSize }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.data.length && pages.reduce((n, p) => n + p.data.length, 0) < last.meta.total ? pages.length + 1 : undefined),
    // Somebody added to the list meanwhile: a row pushed to the next page must not appear twice.
    select: ({ pages }) => ({ data: [...new Map(pages.flatMap((p) => p.data).map((r) => [r.id, r])).values()], meta: pages.at(-1).meta }),
    placeholderData: keepPreviousData,
    ...options,
    enabled: Boolean(url) && enabled,
  });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Mutation that refreshes queries whose URL starts with any of the `invalidate` prefixes. The saved data is safe at
// that point, so a slow connection keeps the user waiting for the refreshed list 3 seconds at most.
export function useSend(fn, { invalidate: prefixes = [], onSuccess } = {}) {
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, vars) => {
      await Promise.race([invalidate(prefixes), wait(3000)]);
      onSuccess?.(data, vars);
    },
  });
}
