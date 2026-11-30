import { createDomainEvent, type DomainEvent } from '../../Shared/events/domain-event.js';
import type { JsonValue } from '../../Shared/exceptions/error-code.js';
import { EVENT_TYPES } from '@shared/constants/index.js';

export const PAYMENT_EVENT_TYPES = {
  BENEFICIARY_REGISTERED: 'payment.beneficiary.registered',
  BENEFICIARY_VERIFIED: 'beneficiary.verified',
  DEAL_CREATED: 'payment.deal.created',
  DEAL_STATUS_CHANGED: 'payment.deal.status.changed',
  OPERATION_RECORDED: EVENT_TYPES.PAYMENT_OPERATION_RECORDED,
} as const;

type EventPayload = Readonly<Record<string, JsonValue>>;

function safePayload(ids: Readonly<Record<string, string>>): EventPayload {
  const payload: Record<string, JsonValue> = {};
  for (const [key, value] of Object.entries(ids)) {
    payload[key] = value;
  }
  return payload;
}

export function beneficiaryRegisteredEvent(
  beneficiaryId: string,
  userId: string,
  correlationId: string,
): DomainEvent {
  return createDomainEvent({
    eventType: PAYMENT_EVENT_TYPES.BENEFICIARY_REGISTERED,
    aggregateId: beneficiaryId,
    correlationId,
    payload: safePayload({ userId, beneficiaryId }),
  });
}

export function beneficiaryVerifiedEvent(
  beneficiaryId: string,
  userId: string,
  correlationId: string,
): DomainEvent {
  return createDomainEvent({
    eventType: PAYMENT_EVENT_TYPES.BENEFICIARY_VERIFIED,
    aggregateId: beneficiaryId,
    correlationId,
    payload: safePayload({ userId, beneficiaryId }),
  });
}

export function dealCreatedEvent(
  dealId: string,
  userId: string,
  correlationId: string,
): DomainEvent {
  return createDomainEvent({
    eventType: PAYMENT_EVENT_TYPES.DEAL_CREATED,
    aggregateId: dealId,
    correlationId,
    payload: safePayload({ userId, dealId }),
  });
}

export function dealStatusChangedEvent(
  dealId: string,
  userId: string,
  correlationId: string,
): DomainEvent {
  return createDomainEvent({
    eventType: PAYMENT_EVENT_TYPES.DEAL_STATUS_CHANGED,
    aggregateId: dealId,
    correlationId,
    payload: safePayload({ userId, dealId }),
  });
}

export function paymentOperationRecordedEvent(
  operationKey: string,
  dealId: string,
  userId: string,
  correlationId: string,
): DomainEvent {
  return createDomainEvent({
    eventType: PAYMENT_EVENT_TYPES.OPERATION_RECORDED,
    aggregateId: operationKey,
    correlationId,
    payload: safePayload({ userId, dealId, operationKey }),
  });
}
