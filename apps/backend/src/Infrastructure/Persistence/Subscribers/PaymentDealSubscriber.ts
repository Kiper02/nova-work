import { createDomainEvent } from '../../../Core/Domain/Shared/Events/DomainEvent.js';
import type { DomainEvent } from '../../../Core/Domain/Shared/Events/DomainEvent.js';
import { PAYMENT_EVENT_TYPES } from '../../../Core/Domain/PaymentDeal/Events/PaymentEvents.js';
import type { PaymentDealOrmRow } from '../Entities/Payment/PaymentDealSchema.js';

export class PaymentDealSubscriber {
  readonly listenTo = ['payment_deals'];

  afterInsert(row: PaymentDealOrmRow, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: PAYMENT_EVENT_TYPES.DEAL_CREATED,
      aggregateId: row.id,
      correlationId,
      payload: { userId: row.userId, dealId: row.id },
    });
  }

  afterUpdate(row: PaymentDealOrmRow, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: PAYMENT_EVENT_TYPES.DEAL_STATUS_CHANGED,
      aggregateId: row.id,
      correlationId,
      payload: { userId: row.userId, dealId: row.id },
    });
  }
}
