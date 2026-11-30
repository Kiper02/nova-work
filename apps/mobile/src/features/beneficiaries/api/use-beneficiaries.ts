'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { beneficiaryApi } from '../../../entities/beneficiary/api/beneficiary-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';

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
    onError: showApiError,
  });
}
