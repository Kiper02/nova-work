'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { rejectAgreementSchema } from '@shared/schemas/agreement.js';
import {
  agreementApi,
  type ListMyAgreementsInput,
} from '../../../entities/agreement/api/agreement-api.js';
import { showApiError } from '../../../shared/api/show-api-error.js';
import { zodFormOptions } from '../../../shared/forms/use-zod-form.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';

const CURRENT_USER = 'current';

export const agreementReasonFormOptions = zodFormOptions(rejectAgreementSchema);

export interface AcceptResponseVariables {
  readonly responseId: string;
  readonly taskId: string;
}

function agreementFilterKey(query: ListMyAgreementsInput): string {
  return JSON.stringify({
    status: query.status ?? null,
    page: query.page ?? 1,
    limit: query.limit ?? 20,
  });
}

export function useAgreement(agreementId: string) {
  return useQuery({
    queryKey: queryKeys.agreement(CURRENT_USER, agreementId),
    queryFn: () => agreementApi.get(agreementId),
    enabled: agreementId.length > 0,
  });
}

export function useAgreements(query: ListMyAgreementsInput = {}) {
  return useQuery({
    queryKey: queryKeys.agreements(CURRENT_USER, agreementFilterKey(query)),
    queryFn: () => agreementApi.listMine(query),
  });
}

export function useAcceptResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId }: AcceptResponseVariables) =>
      agreementApi.acceptResponse(responseId),
    onSuccess: async (agreement, variables) => {
      await invalidateAfterMutation(
        client,
        'agreement-created',
        CURRENT_USER,
        variables.taskId,
        variables.responseId,
        agreement.id,
      );
    },
    onError: showApiError,
  });
}

export const useCreateAgreementFromResponse = useAcceptResponse;
