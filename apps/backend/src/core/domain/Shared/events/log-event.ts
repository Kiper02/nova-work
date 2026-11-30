import { randomUUID } from 'node:crypto';
import type { JsonValue } from '../exceptions/error-code.js';
import { redactPayload } from '../value-objects/redact.js';

export const LOG_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export type LogPayload = Readonly<Record<string, JsonValue>>;

export interface LogEvent {
  readonly id: string;
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly eventType: string;
  readonly correlationId: string;
  readonly payload: LogPayload;
}

export interface LogEventInput {
  readonly level: LogLevel;
  readonly eventType: string;
  readonly correlationId: string;
  readonly payload?: LogPayload;
  readonly id?: string;
  readonly timestamp?: string;
}

function assertNonEmpty(value: string, field: keyof LogEvent): void {
  if (value.trim().length === 0) {
    throw new Error(`LogEvent.${field} must not be empty`);
  }
}

export function createLogEvent(input: LogEventInput): LogEvent {
  assertNonEmpty(input.eventType, 'eventType');
  assertNonEmpty(input.correlationId, 'correlationId');
  const timestamp = input.timestamp ?? new Date().toISOString();
  assertNonEmpty(timestamp, 'timestamp');
  const id = input.id ?? randomUUID();
  assertNonEmpty(id, 'id');
  return {
    id,
    timestamp,
    level: input.level,
    eventType: input.eventType,
    correlationId: input.correlationId,
    payload: redactPayload(input.payload ?? {}),
  };
}

export function isLogEvent(value: unknown): value is LogEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.timestamp === 'string' &&
    typeof record.level === 'string' &&
    LOG_LEVELS.includes(record.level as LogLevel) &&
    typeof record.eventType === 'string' &&
    typeof record.correlationId === 'string' &&
    typeof record.payload === 'object' &&
    record.payload !== null &&
    !Array.isArray(record.payload)
  );
}
