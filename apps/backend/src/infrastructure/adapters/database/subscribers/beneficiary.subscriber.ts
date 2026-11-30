import { createDomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import type { DomainEvent } from '../../../../core/domain/Shared/events/domain-event.js';
import { PAYMENT_EVENT_TYPES } from '../../../../core/domain/Payment/events/payment-events.js';
import type { BeneficiaryOrmRow } from '../schemas/beneficiary.schema.types.js';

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
