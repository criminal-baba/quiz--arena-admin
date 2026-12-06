import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError, setCsrfToken } from '../api/client';

export const ME_KEY = ['me'] as const;

export function createQueryClient() {
  const signOutIfExpired = (error: unknown) => {
    if (error instanceof ApiError && error.code === 'not_authenticated') {
      setCsrfToken(null);
      client.setQueryData(ME_KEY, null);
    }
    if (error instanceof ApiError && error.code === 'password_change_required') {
      void client.invalidateQueries({ queryKey: ME_KEY });
    }
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: signOutIfExpired }),
    mutationCache: new MutationCache({ onError: signOutIfExpired }),
    defaultOptions: {
      queries: { retry: false, staleTime: 5_000, networkMode: 'always' },
      mutations: { networkMode: 'always' },
    },
  });
  return client;
}
