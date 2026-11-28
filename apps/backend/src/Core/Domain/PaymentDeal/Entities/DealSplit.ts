import { addMinorAmounts } from '../ValueObjects/Money.js';
import { DealSplitStatuses, type DealSplitStatus } from '../Enums/PaymentStatus.js';

export interface DealSplit {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly status: DealSplitStatus;
}

export interface CreateDealSplitInput {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
}

export function createDealSplit(input: CreateDealSplitInput): DealSplit {
  return {
    id: input.id,
    dealId: input.dealId,
    beneficiaryId: input.beneficiaryId,
    amountMinor: input.amountMinor,
    status: DealSplitStatuses.PENDING,
  };
}

export function sumSplitAmounts(splits: readonly DealSplit[]): number {
  return addMinorAmounts(splits.map((split) => split.amountMinor));
}

export function withSplitStatus(split: DealSplit, status: DealSplitStatus): DealSplit {
  return { ...split, status };
}
