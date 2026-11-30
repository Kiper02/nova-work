import type { AgreementStatus } from '@shared/constants/index.js';
import { createDomainEvent, type DomainEvent } from '../../Shared/events/domain-event.js';
import { AGREEMENT_EVENT_TYPES } from './agreement-events.constants.js';

export class AgreementEventsFactory {
  static created(agreementId: string, taskId: string, responseId: string, customerId: string, performerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: AGREEMENT_EVENT_TYPES.CREATED, aggregateId: agreementId, correlationId, payload: { agreementId, taskId, responseId, customerId, performerId } });
  }
  static termsUpdated(agreementId: string, taskId: string, actorId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: AGREEMENT_EVENT_TYPES.TERMS_UPDATED, aggregateId: agreementId, correlationId, payload: { agreementId, taskId, actorId } });
  }
  static statusChanged(agreementId: string, taskId: string, fromStatus: AgreementStatus | null, toStatus: AgreementStatus, actorId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: AGREEMENT_EVENT_TYPES.STATUS_CHANGED, aggregateId: agreementId, correlationId, payload: { agreementId, taskId, actorId, ...(fromStatus === null ? {} : { fromStatus }), toStatus } });
  }
}
