import type { JsonValue } from '../../domain/Shared/exceptions/error-code.js';

export interface SplitDealInput {
  readonly userId: string;
  readonly dealId: string;
  readonly splits: readonly { readonly beneficiaryId: string; readonly amountMinor: number }[];
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly payload: JsonValue;
}
