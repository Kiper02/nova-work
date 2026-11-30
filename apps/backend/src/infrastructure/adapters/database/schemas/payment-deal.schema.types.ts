import type { DealStatus } from '../../../../core/domain/Payment/enums/payment-status.js';

export interface PaymentDealOrmRow {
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
}
