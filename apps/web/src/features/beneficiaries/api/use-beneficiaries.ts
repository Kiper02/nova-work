'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { beneficiaryApi } from '../../../entities/beneficiary/api/beneficiary-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { queryKeys } from '../../../shared/query/query-key.factory';

const CURRENT_USER = 'current';

export function useBeneficiaries() {
  return useQuery({
    queryKey: queryKeys.beneficiaries(CURRENT_USER),
    queryFn: () => beneficiaryApi.list(),
  });
}

export function useCreateBeneficiary() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: unknown) => beneficiaryApi.create(input),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'beneficiary-created', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}
