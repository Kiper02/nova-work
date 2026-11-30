import type { ErrorContext } from '../../Shared/exceptions/error-code.js';
import { PaymentDomainError } from '../exceptions/payment-domain.error.js';
import { canTransitionDealStatus, DealStatuses, type DealStatus } from '../enums/payment-status.js';

export type { CreatePaymentDealInput } from './payment-deal.entity.types.js';
export { PaymentDealEntityService } from './payment-deal.entity.service.js';

export class PaymentDeal {
  readonly id: string;
  readonly userId: string;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly netPayoutMinor: number;
  readonly status: DealStatus;
  readonly taskId: string | null;
  readonly proposalId: string | null;
  readonly customerId: string | null;
  readonly performerId: string | null;
  readonly beneficiaryId: string | null;
  readonly heldAt: string | null;
  readonly releasedAt: string | null;
  readonly failureReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(input: {
    readonly id: string;
    readonly userId: string;
    readonly nominalAccountId: string;
    readonly amountMinor: number;
    readonly currency: string;
    readonly platformFeeMinor: number;
    readonly netPayoutMinor: number;
    readonly status?: DealStatus;
    readonly taskId?: string | null;
    readonly proposalId?: string | null;
    readonly customerId?: string | null;
    readonly performerId?: string | null;
    readonly beneficiaryId?: string | null;
    readonly heldAt?: string | null;
    readonly releasedAt?: string | null;
    readonly failureReason?: string | null;
    readonly createdAt?: string;
    readonly updatedAt?: string;
  }) {
    const createdAt = input.createdAt ?? new Date().toISOString();
    this.id = input.id;
    this.userId = input.userId;
    this.nominalAccountId = input.nominalAccountId;
    this.amountMinor = input.amountMinor;
    this.currency = input.currency;
    this.platformFeeMinor = input.platformFeeMinor;
    this.netPayoutMinor = input.netPayoutMinor;
    this.status = input.status ?? DealStatuses.CREATED;
    this.taskId = input.taskId ?? null;
    this.proposalId = input.proposalId ?? null;
    this.customerId = input.customerId ?? input.userId;
    this.performerId = input.performerId ?? null;
    this.beneficiaryId = input.beneficiaryId ?? null;
    this.heldAt = input.heldAt ?? null;
    this.releasedAt = input.releasedAt ?? null;
    this.failureReason = input.failureReason ?? null;
    this.createdAt = createdAt;
    this.updatedAt = input.updatedAt ?? createdAt;
  }

  transition(to: DealStatus, updatedAt: string = new Date().toISOString()): PaymentDeal {
    if (!canTransitionDealStatus(this.status, to)) {
      const context: ErrorContext = {
        field: 'status',
        dealId: this.id,
        from: this.status,
        to,
      };
      throw new PaymentDomainError('PAYMENTS.INVALID_DEAL_STATE', context);
    }
    return new PaymentDeal({ ...this, status: to, updatedAt });
  }

  hold(updatedAt: string = new Date().toISOString()): PaymentDeal {
    const next = this.transition(DealStatuses.HELD, updatedAt);
    return new PaymentDeal({ ...next, heldAt: updatedAt, failureReason: null });
  }

  split(updatedAt: string = new Date().toISOString()): PaymentDeal {
    return this.transition(DealStatuses.SPLIT, updatedAt);
  }

  release(updatedAt: string = new Date().toISOString()): PaymentDeal {
    const next = this.transition(DealStatuses.PAID, updatedAt);
    return new PaymentDeal({ ...next, releasedAt: updatedAt, failureReason: null });
  }

  fail(reason: string, updatedAt: string = new Date().toISOString()): PaymentDeal {
    const next = this.transition(DealStatuses.FAILED, updatedAt);
    return new PaymentDeal({ ...next, failureReason: reason });
  }

  belongsTo(userId: string): boolean {
    return this.userId === userId;
  }

  assertOwnedBy(userId: string): void {
    if (!this.belongsTo(userId)) {
      const context: ErrorContext = { field: 'userId', dealId: this.id };
      throw new PaymentDomainError('PAYMENTS.INVALID_DEAL_STATE', context);
    }
  }
}
