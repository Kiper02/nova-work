'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type RegisterInput } from '../../../entities/user/api/auth-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { toast } from '../../../shared/ui/toaster';

export function useRegister() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      await authApi.register(input);
      return authApi.login({
        email: input.email,
        password: input.password,
        clientType: 'WEB',
      });
    },
    onSuccess: async (result) => {
      await invalidateAfterMutation(client, 'register', result.user.id);
      toast.success('Account created', { description: 'You are signed in.' });
    },
    onError: showApiErrorToast,
  });
}
