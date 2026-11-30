import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { dealStatusChangedEvent } from '../../domain/Payment/events/payment-events.js';
import { PaymentApplicationError } from '../../domain/Payment/exceptions/payment-application.error.js';
import { PaymentDealEntityService } from '../../domain/Payment/entities/payment-deal.entity.service.js';
import type { PaymentDeal } from '../../domain/Payment/entities/payment-deal.entity.js';
import { DealStatuses, PaymentOperationTypes } from '../../domain/Payment/enums/payment-status.js';
import type { IPaymentRepositoryPort } from '../../ports/payment-repository.port.js';
import type { IPaymentGatewayPort } from '../../ports/payment-gateway.port.js';
import { PaymentIdempotencyCrypto } from '../../domain/Payment/services/payment-idempotency.crypto.js';
import type { PaymentIdempotencyService } from '../../domain/Payment/services/payment-idempotency.js';
import type { HoldDealInput } from './hold-deal.use-case.types.js';

export type { HoldDealInput } from './hold-deal.use-case.types.js';

export class HoldDealUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly repository: IPaymentRepositoryPort,
    private readonly gateway: IPaymentGatewayPort,
    private readonly idempotency: PaymentIdempotencyService,
  ) {}

  async execute(input: HoldDealInput): Promise<PaymentDeal> {
    const deal = await this.repository.findDealById(input.dealId);
    if (deal === null) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', { field: 'dealId' });
    }
    PaymentDealEntityService.assertDealOwner(deal, input.userId);
    const replay = deal.status === DealStatuses.HELD;
    if (!replay && deal.status !== DealStatuses.CREATED) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: 'status',
        from: deal.status,
      });
    }
    const held = replay ? deal : PaymentDealEntityService.transitionDeal(deal, DealStatuses.HELD);
    const payloadHash = PaymentIdempotencyCrypto.createPayloadHash({
      dealId: input.dealId,
      type: PaymentOperationTypes.HOLD,
      operationKey: input.idempotencyKey,
      payload: input.payload,
    });

    return this.unitOfWork.run(async (context) => {
      if (!replay) {
        await this.repository.saveDeal(context, held);
        context.addEvent(dealStatusChangedEvent(deal.id, deal.userId, input.correlationId));
      }
      await this.idempotency.execute(context, {
        dealId: deal.id,
        userId: deal.userId,
        operationKey: input.idempotencyKey,
        type: PaymentOperationTypes.HOLD,
        payloadHash,
        correlationId: input.correlationId,
        execute: () => this.gateway.hold(held, input.idempotencyKey, input.correlationId),
      });
      return held;
    });
  }
}
