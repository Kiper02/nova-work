'use client';

import { QueryClient, QueryClientProvider, type QueryKey } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { isQueryKey } from './query-key.factory';

export type { QueryClient, QueryKey } from '@tanstack/react-query';
export { useQueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

export function QueryProvider({ children }: { readonly children: ReactNode }): React.JSX.Element {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function isStoredQueryKey(value: unknown): value is QueryKey {
  return isQueryKey(value);
}
