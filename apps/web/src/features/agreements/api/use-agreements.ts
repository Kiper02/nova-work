'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AgreementDtoSchema,
  agreementIdSchema,
  cancelAgreementSchema,
  listMyAgreementsQuerySchema,
  rejectAgreementSchema,
} from '@shared/schemas/agreement';
import { z } from 'zod';
import {
  agreementApi,
  mapAgreementDto,
  type AgreementEntityView,
} from '../../../entities/agreement/api/agreement-api';
import { getWebHttpClient } from '../../../shared/api/client';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { queryKeys } from '../../../shared/query/query-key.factory';

const CURRENT_USER = 'current';

type CompletionAction = 'completion' | 'completion/accept';

async function postCompletionAction(
  agreementId: string,
  action: CompletionAction,
): Promise<AgreementEntityView> {
  const id = agreementIdSchema.parse(agreementId);
  const payload: unknown = await getWebHttpClient().post(
    `/agreements/${encodeURIComponent(id)}/${action}`,
    {},
  );
  return mapAgreementDto(AgreementDtoSchema.parse(payload));
}

export type AgreementListFilters = z.input<typeof listMyAgreementsQuerySchema>;
export type RejectAgreementInput = z.input<typeof rejectAgreementSchema>;
export type CancelAgreementInput = z.input<typeof cancelAgreementSchema>;

export function useAgreement(agreementId: string) {
  return useQuery({
    queryKey: queryKeys.agreement(CURRENT_USER, agreementId),
    queryFn: () => agreementApi.get(agreementId),
    enabled: agreementId.length > 0,
  });
}

export function useMyAgreements(filters: AgreementListFilters = {}, enabled = true) {
  const query = listMyAgreementsQuerySchema.parse(filters);
  return useQuery({
    queryKey: queryKeys.agreementList(CURRENT_USER, 'mine', query),
    queryFn: () => agreementApi.listMine(query),
    enabled,
  });
}

export function useAcceptResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (responseId: string) => agreementApi.createFromResponse(responseId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-created', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export const useCreateAgreementFromResponse = useAcceptResponse;

export function useConfirmAgreement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (agreementId: string) => agreementApi.confirm(agreementId),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-confirmed', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useRejectAgreement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ agreementId, input }: { agreementId: string; input: RejectAgreementInput }) =>
      agreementApi.reject(agreementId, rejectAgreementSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-rejected', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useCancelAgreement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ agreementId, input }: { agreementId: string; input: CancelAgreementInput }) =>
      agreementApi.cancel(agreementId, cancelAgreementSchema.parse(input)),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-cancelled', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useSubmitAgreementCompletion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (agreementId: string) => postCompletionAction(agreementId, 'completion'),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-confirmed', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export const useSubmitCompletion = useSubmitAgreementCompletion;

export function useAcceptAgreementCompletion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (agreementId: string) => postCompletionAction(agreementId, 'completion/accept'),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'agreement-confirmed', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export const useAcceptCompletion = useAcceptAgreementCompletion;
