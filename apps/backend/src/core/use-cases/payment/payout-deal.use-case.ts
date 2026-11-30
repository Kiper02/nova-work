import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { dealStatusChangedEvent } from '../../domain/Payment/events/payment-events.js';
import { PaymentApplicationError } from '../../domain/Payment/exceptions/payment-application.error.js';
import { DealSplitEntityService } from '../../domain/Payment/entities/deal-split.entity.service.js';
import type { DealSplit } from '../../domain/Payment/entities/deal-split.entity.js';
import { PaymentDealEntityService } from '../../domain/Payment/entities/payment-deal.entity.service.js';
import {
  DealSplitStatuses,
  DealStatuses,
  PaymentOperationTypes,
} from '../../domain/Payment/enums/payment-status.js';
import type { IPaymentRepositoryPort } from '../../ports/payment-repository.port.js';
import type { IPaymentGatewayPort } from '../../ports/payment-gateway.port.js';
import { PaymentIdempotencyCrypto } from '../../domain/Payment/services/payment-idempotency.crypto.js';
import type { PaymentIdempotencyService } from '../../domain/Payment/services/payment-idempotency.js';
import type { PayoutDealInput } from './payout-deal.use-case.types.js';

export type { PayoutDealInput } from './payout-deal.use-case.types.js';

export class PayoutDealUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly repository: IPaymentRepositoryPort,
    private readonly gateway: IPaymentGatewayPort,
    private readonly idempotency: PaymentIdempotencyService,
  ) {}

  async execute(input: PayoutDealInput) {
    const deal = await this.repository.findDealById(input.dealId);
    if (deal === null) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', { field: 'dealId' });
    }
    PaymentDealEntityService.assertDealOwner(deal, input.userId);
    const replay = deal.status === DealStatuses.PAID;
    if (!replay && deal.status !== DealStatuses.SPLIT) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: 'status',
        from: deal.status,
      });
    }
    const paid = replay ? deal : PaymentDealEntityService.transitionDeal(deal, DealStatuses.PAID);
    const payloadHash = PaymentIdempotencyCrypto.createPayloadHash({
      dealId: input.dealId,
      type: PaymentOperationTypes.PAYOUT,
      operationKey: input.idempotencyKey,
      payload: input.payload,
    });

    return this.unitOfWork.run(async (context) => {
      if (!replay) {
        const splits = await this.repository.listSplitsByDeal(deal.id);
        const paidSplits: DealSplit[] = splits.map((split) =>
          DealSplitEntityService.withSplitStatus(split, DealSplitStatuses.PAID),
        );
        for (const split of paidSplits) {
          await this.repository.saveSplit(context, split);
        }
        await this.repository.saveDeal(context, paid);
        context.addEvent(dealStatusChangedEvent(deal.id, deal.userId, input.correlationId));
      }
      await this.idempotency.execute(context, {
        dealId: deal.id,
        userId: deal.userId,
        operationKey: input.idempotencyKey,
        type: PaymentOperationTypes.PAYOUT,
        payloadHash,
        correlationId: input.correlationId,
        execute: () => this.gateway.payout(paid, input.idempotencyKey, input.correlationId),
      });
      return paid;
    });
  }
}
