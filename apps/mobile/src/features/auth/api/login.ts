'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type LoginInput, type LoginResult } from '../../../entities/user/api/auth-api.js';
import { headerTransport } from '../../../shared/api/client.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: LoginInput): Promise<LoginResult> => {
      const result = await authApi.login(input);
      if (result.session.id === undefined) {
        throw new Error('Missing session identifier in login response');
      }
      headerTransport.issue(result.session.id);
      return result;
    },
    onSuccess: async (result) => {
      await invalidateAfterMutation(client, 'login', result.user.id);
    },
    onError: showApiError,
  });
}
