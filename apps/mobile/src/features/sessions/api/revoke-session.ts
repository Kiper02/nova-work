'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionApi } from '../../../entities/session/api/session-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';

const CURRENT_USER = 'current';

export function useSessions() {
  return useQuery({
    queryKey: queryKeys.userSessions(CURRENT_USER),
    queryFn: () => sessionApi.list(),
  });
}

export function useRevokeSession() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => sessionApi.revoke(sessionId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'session-revoked', CURRENT_USER);
    },
    onError: showApiError,
  });
}
