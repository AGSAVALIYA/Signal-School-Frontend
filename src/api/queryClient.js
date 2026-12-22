import { QueryClient } from '@tanstack/react-query';

// Phones often say "online" with no working internet, and the other way round. So requests are always tried
// ('always') and fail with a message, instead of waiting silently for the browser to report a connection.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'always',
      staleTime: 30000,
      retry: (count, err) => err?.code === 'NETWORK' && navigator.onLine && count < 2,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: { networkMode: 'always' },
  },
});

export const invalidate = (prefixes) => queryClient.invalidateQueries({ predicate: (q) => prefixes.some((p) => String(q.queryKey[0]).startsWith(p)) });
