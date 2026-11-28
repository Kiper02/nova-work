import { createDomainEvent } from '../../../Core/Domain/Shared/Events/DomainEvent.js';
import type { DomainEvent } from '../../../Core/Domain/Shared/Events/DomainEvent.js';
import { PAYMENT_EVENT_TYPES } from '../../../Core/Domain/PaymentDeal/Events/PaymentEvents.js';
import type { BeneficiaryOrmRow } from '../Entities/Payment/BeneficiarySchema.js';

export class BeneficiarySubscriber {
  readonly listenTo = ['beneficiaries'];

  afterInsert(row: BeneficiaryOrmRow, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: PAYMENT_EVENT_TYPES.BENEFICIARY_REGISTERED,
      aggregateId: row.id,
      correlationId,
      payload: { userId: row.userId, beneficiaryId: row.id },
    });
  }

  afterUpdate(row: BeneficiaryOrmRow, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: PAYMENT_EVENT_TYPES.BENEFICIARY_VERIFIED,
      aggregateId: row.id,
      correlationId,
      payload: { userId: row.userId, beneficiaryId: row.id },
    });
  }
}
