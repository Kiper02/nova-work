'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type LoginInput } from '../../../entities/user/api/auth-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { toast } from '../../../shared/ui/toaster';

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: async (result) => {
      await invalidateAfterMutation(client, 'login', result.user.id);
      toast.success('Signed in', { description: 'Redirecting to your workspace.' });
    },
    onError: showApiErrorToast,
  });
}
