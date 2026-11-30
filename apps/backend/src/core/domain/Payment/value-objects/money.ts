import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import { PaymentDomainError } from '../exceptions/payment-domain.error.js';

export interface MoneyInput {
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
}

export interface MoneyValue {
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly netPayoutMinor: number;
}

const ISO_4217 = /^[A-Z]{3}$/;

function invalid(field: string, reason: string): PaymentDomainError {
  const context: ErrorContext = { field, reason };
  return new PaymentDomainError('PAYMENTS.INVALID_AMOUNT', context);
}

export function assertMinorAmount(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw invalid(field, 'must-be-positive-integer');
  }
}

export function assertCurrency(currency: string): void {
  if (!ISO_4217.test(currency)) {
    throw invalid('currency', 'must-be-iso-4217');
  }
}

export function calculateNetPayout(amountMinor: number, platformFeeMinor: number): number {
  assertMinorAmount(amountMinor, 'amountMinor');
  if (!Number.isSafeInteger(platformFeeMinor) || platformFeeMinor < 0) {
    throw invalid('platformFeeMinor', 'must-be-non-negative-integer');
  }
  if (platformFeeMinor >= amountMinor) {
    throw invalid('platformFeeMinor', 'must-be-less-than-amount');
  }
  return amountMinor - platformFeeMinor;
}

export function createMoney(input: MoneyInput): MoneyValue {
  assertMinorAmount(input.amountMinor, 'amountMinor');
  assertCurrency(input.currency);
  return {
    amountMinor: input.amountMinor,
    currency: input.currency,
    platformFeeMinor: input.platformFeeMinor,
    netPayoutMinor: calculateNetPayout(input.amountMinor, input.platformFeeMinor),
  };
}

export function addMinorAmounts(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
