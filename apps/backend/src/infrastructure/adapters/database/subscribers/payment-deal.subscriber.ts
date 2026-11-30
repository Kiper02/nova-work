import { createDomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import type { DomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import { PAYMENT_EVENT_TYPES } from '../../../../core/domain/Payment/events/payment-events.js';
import type { PaymentDealOrmRow } from '../schemas/payment-deal.schema.types.js';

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
