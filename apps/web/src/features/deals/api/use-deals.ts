'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateDealRequestDto, SplitDealRequestDto } from '@shared/dto/payments';
import { dealApi } from '../../../entities/deal/api/deal-api';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { invalidateAfterMutation } from '../../../shared/query/invalidation';
import { queryKeys } from '../../../shared/query/query-key.factory';

const CURRENT_USER = 'current';

export function useDeal(dealId: string) {
  return useQuery({
    queryKey: queryKeys.dealStatus(CURRENT_USER, dealId),
    queryFn: () => dealApi.get(dealId),
    enabled: dealId.length > 0,
  });
}

export function useCreateDeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDealRequestDto) => dealApi.create(input),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'deal-created', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useHoldDeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ dealId, idempotencyKey }: { dealId: string; idempotencyKey: string }) =>
      dealApi.hold(dealId, idempotencyKey),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'deal-held', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function useSplitDeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      dealId,
      idempotencyKey,
      input,
    }: {
      dealId: string;
      idempotencyKey: string;
      input: SplitDealRequestDto;
    }) => dealApi.split(dealId, idempotencyKey, input),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'deal-split', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}

export function usePayoutDeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ dealId, idempotencyKey }: { dealId: string; idempotencyKey: string }) =>
      dealApi.payout(dealId, idempotencyKey),
    onSuccess: async () => {
      await invalidateAfterMutation(client, 'deal-paid', CURRENT_USER);
    },
    onError: showApiErrorToast,
  });
}
