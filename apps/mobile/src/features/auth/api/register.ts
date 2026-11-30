'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type RegisterInput } from '../../../entities/user/api/auth-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';

export function useRegister() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: async (user) => {
      await invalidateAfterMutation(client, 'register', user.id);
    },
    onError: showApiError,
  });
}
