import type { ErrorContext } from '../../Shared/Enums/ErrorCode.js';
import { PaymentDomainError } from '../Exceptions/PaymentError.js';
import { createMoney, type MoneyValue } from '../ValueObjects/Money.js';
import { canTransitionDealStatus, DealStatuses, type DealStatus } from '../Enums/PaymentStatus.js';

export interface PaymentDeal {
  readonly id: string;
  readonly userId: string;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly netPayoutMinor: number;
  readonly status: DealStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreatePaymentDealInput {
  readonly id: string;
  readonly userId: string;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly createdAt?: string;
}

export function createPaymentDeal(input: CreatePaymentDealInput): PaymentDeal {
  const money: MoneyValue = createMoney({
    amountMinor: input.amountMinor,
    currency: input.currency,
    platformFeeMinor: input.platformFeeMinor,
  });
  const createdAt = input.createdAt ?? new Date().toISOString();
  return {
    id: input.id,
    userId: input.userId,
    nominalAccountId: input.nominalAccountId,
    ...money,
    status: DealStatuses.CREATED,
    createdAt,
    updatedAt: createdAt,
  };
}

export function transitionDeal(
  deal: PaymentDeal,
  to: DealStatus,
  updatedAt: string = new Date().toISOString(),
): PaymentDeal {
  if (!canTransitionDealStatus(deal.status, to)) {
    const context: ErrorContext = {
      field: 'status',
      dealId: deal.id,
      from: deal.status,
      to,
    };
    throw new PaymentDomainError('PAYMENTS.INVALID_DEAL_STATE', context);
  }
  return { ...deal, status: to, updatedAt };
}

export function assertDealOwner(deal: PaymentDeal, userId: string): void {
  if (deal.userId !== userId) {
    const context: ErrorContext = { field: 'userId', dealId: deal.id };
    throw new PaymentDomainError('PAYMENTS.INVALID_DEAL_STATE', context);
  }
}
