import type { JsonValue } from '../../Domain/Shared/Enums/ErrorCode.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import { dealStatusChangedEvent } from '../../Domain/PaymentDeal/Events/PaymentEvents.js';
import { PaymentApplicationError } from '../../Domain/PaymentDeal/Exceptions/PaymentError.js';
import { withSplitStatus, type DealSplit } from '../../Domain/PaymentDeal/Entities/DealSplit.js';
import { assertDealOwner, transitionDeal } from '../../Domain/PaymentDeal/Entities/PaymentDeal.js';
import {
  DealSplitStatuses,
  DealStatuses,
  PaymentOperationTypes,
} from '../../Domain/PaymentDeal/Enums/PaymentStatus.js';
import type { IPaymentRepositoryPort } from '../../Ports/PaymentRepositoryPort.js';
import type { IPaymentGatewayPort } from '../../Ports/PaymentGatewayPort.js';
import {
  createPayloadHash,
  type PaymentIdempotencyService,
} from '../../Domain/PaymentDeal/Services/PaymentIdempotencyService.js';

export interface PayoutDealInput {
  readonly userId: string;
  readonly dealId: string;
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly payload: JsonValue;
}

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
    assertDealOwner(deal, input.userId);
    const replay = deal.status === DealStatuses.PAID;
    if (!replay && deal.status !== DealStatuses.SPLIT) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: 'status',
        from: deal.status,
      });
    }
    const paid = replay ? deal : transitionDeal(deal, DealStatuses.PAID);
    const payloadHash = createPayloadHash({
      dealId: input.dealId,
      type: PaymentOperationTypes.PAYOUT,
      operationKey: input.idempotencyKey,
      payload: input.payload,
    });

    return this.unitOfWork.run(async (context) => {
      if (!replay) {
        const splits = await this.repository.listSplitsByDeal(deal.id);
        const paidSplits: DealSplit[] = splits.map((split) =>
          withSplitStatus(split, DealSplitStatuses.PAID),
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
