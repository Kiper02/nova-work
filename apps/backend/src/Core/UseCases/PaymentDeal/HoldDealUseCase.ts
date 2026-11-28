import type { JsonValue } from '../../Domain/Shared/Enums/ErrorCode.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import { dealStatusChangedEvent } from '../../Domain/PaymentDeal/Events/PaymentEvents.js';
import { PaymentApplicationError } from '../../Domain/PaymentDeal/Exceptions/PaymentError.js';
import {
  assertDealOwner,
  transitionDeal,
  type PaymentDeal,
} from '../../Domain/PaymentDeal/Entities/PaymentDeal.js';
import {
  DealStatuses,
  PaymentOperationTypes,
} from '../../Domain/PaymentDeal/Enums/PaymentStatus.js';
import type { IPaymentRepositoryPort } from '../../Ports/PaymentRepositoryPort.js';
import type { IPaymentGatewayPort } from '../../Ports/PaymentGatewayPort.js';
import {
  createPayloadHash,
  type PaymentIdempotencyService,
} from '../../Domain/PaymentDeal/Services/PaymentIdempotencyService.js';

export interface HoldDealInput {
  readonly userId: string;
  readonly dealId: string;
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly payload: JsonValue;
}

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
    assertDealOwner(deal, input.userId);
    const replay = deal.status === DealStatuses.HELD;
    if (!replay && deal.status !== DealStatuses.CREATED) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: 'status',
        from: deal.status,
      });
    }
    const held = replay ? deal : transitionDeal(deal, DealStatuses.HELD);
    const payloadHash = createPayloadHash({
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
