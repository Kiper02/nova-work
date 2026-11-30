import type { DealSplitStatus } from '../../../../core/domain/Payment/enums/payment-status.js';

export interface DealSplitOrmRow {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly status: DealSplitStatus;
}
