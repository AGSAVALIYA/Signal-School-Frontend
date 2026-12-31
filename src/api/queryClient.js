import { QueryClient } from '@tanstack/react-query';
import i18n from '../i18n';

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

// Lists hold the names of children in the language of the app.
i18n.on('languageChanged', () => queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== '/me' }));

export const invalidate = (prefixes) => queryClient.invalidateQueries({ predicate: (q) => prefixes.some((p) => String(q.queryKey[0]).startsWith(p)) });
