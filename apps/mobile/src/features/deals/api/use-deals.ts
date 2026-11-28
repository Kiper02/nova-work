import type {
  CreateDealRequestDto,
  SplitDealRequestDto,
} from '../../../../../../packages/shared/src/dto/payments.js';
import {
  isDealEntityView,
  type DealApi,
  type DealEntityView,
} from '../../../entities/deal/api/deal-api.js';
import { clientErrorMessage } from '../../../shared/api/typed-request.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';
import type { QueryClient } from '../../../shared/query/query-provider.js';
import { invalidateAfterMutation, type MutationKind } from '../../../shared/query/invalidation.js';

export interface UseDealsOptions {
  readonly api: DealApi;
  readonly client: QueryClient;
  readonly userId: string;
  readonly onError: (message: string) => void;
}

export interface DealsFacade {
  load(dealId: string): Promise<DealEntityView>;
  create(input: CreateDealRequestDto): Promise<DealEntityView>;
  hold(dealId: string, idempotencyKey: string): Promise<DealEntityView>;
  split(
    dealId: string,
    idempotencyKey: string,
    input: SplitDealRequestDto,
  ): Promise<DealEntityView>;
  payout(dealId: string, idempotencyKey: string): Promise<DealEntityView>;
}

export function useDeals(options: UseDealsOptions): DealsFacade {
  async function run(
    kind: MutationKind,
    action: () => Promise<DealEntityView>,
  ): Promise<DealEntityView> {
    try {
      const deal = await action();
      invalidateAfterMutation(options.client, kind, options.userId);
      options.client.set(queryKeys.dealStatus(options.userId, deal.id), deal, isDealEntityView);
      return deal;
    } catch (error) {
      options.onError(clientErrorMessage(error));
      throw error;
    }
  }

  return {
    load(dealId: string): Promise<DealEntityView> {
      return options.client.fetch(
        queryKeys.dealStatus(options.userId, dealId),
        () => options.api.get(dealId),
        isDealEntityView,
      );
    },
    create(input: CreateDealRequestDto): Promise<DealEntityView> {
      return run('deal-created', () => options.api.create(input));
    },
    hold(dealId: string, idempotencyKey: string): Promise<DealEntityView> {
      return run('deal-held', () => options.api.hold(dealId, idempotencyKey));
    },
    split(
      dealId: string,
      idempotencyKey: string,
      input: SplitDealRequestDto,
    ): Promise<DealEntityView> {
      return run('deal-split', () => options.api.split(dealId, idempotencyKey, input));
    },
    payout(dealId: string, idempotencyKey: string): Promise<DealEntityView> {
      return run('deal-paid', () => options.api.payout(dealId, idempotencyKey));
    },
  };
}
