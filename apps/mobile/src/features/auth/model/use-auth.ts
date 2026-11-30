'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { authApi } from '../../../entities/user/api/auth-api.js';
import { headerTransport } from '../../../shared/api/client.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { hydrateSessionStorage } from '../../../shared/storage/session.storage.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';

const CURRENT_USER = 'current';

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.userProfile(CURRENT_USER),
    queryFn: () => authApi.me(),
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: async () => {
      headerTransport.clear();
      await invalidateAfterMutation(client, 'logout', CURRENT_USER);
    },
    onError: showApiError,
  });
}

export function useSessionPresence() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void hydrateSessionStorage()
      .then((stored) => {
        if (active) {
          setSessionId(stored);
          setReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { sessionId, ready, setSessionId };
}
