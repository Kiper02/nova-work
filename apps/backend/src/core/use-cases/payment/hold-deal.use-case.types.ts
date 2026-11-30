import type { JsonValue } from '../../domain/Shared/exceptions/error-code.js';

export interface HoldDealInput {
  readonly userId: string;
  readonly dealId: string;
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly payload: JsonValue;
}
