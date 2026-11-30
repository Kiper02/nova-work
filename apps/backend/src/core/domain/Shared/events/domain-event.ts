import type { JsonValue } from '../exceptions/error-code.js';

export interface DomainEvent {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly occurredAt: string;
  readonly correlationId: string;
  readonly payload: Readonly<Record<string, JsonValue>>;
}

export interface DomainEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly payload?: Readonly<Record<string, JsonValue>>;
  readonly occurredAt?: string;
}

export function createDomainEvent(input: DomainEventInput): DomainEvent {
  return {
    eventType: input.eventType,
    aggregateId: input.aggregateId,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    correlationId: input.correlationId,
    payload: input.payload ?? {},
  };
}

export function isDomainEvent(value: unknown): value is DomainEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'eventType') === 'string' &&
    typeof Reflect.get(value, 'aggregateId') === 'string' &&
    typeof Reflect.get(value, 'occurredAt') === 'string' &&
    typeof Reflect.get(value, 'correlationId') === 'string' &&
    typeof Reflect.get(value, 'payload') === 'object'
  );
}
