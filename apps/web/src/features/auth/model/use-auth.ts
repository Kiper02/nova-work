'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../../../entities/user/api/auth-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { queryKeys } from '../../../shared/query/query-key.factory';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';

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
      await invalidateAfterMutation(client, 'logout', CURRENT_USER);
      if (typeof window !== 'undefined') {
        window.location.assign('/login');
      }
    },
    onError: showApiErrorToast,
  });
}
