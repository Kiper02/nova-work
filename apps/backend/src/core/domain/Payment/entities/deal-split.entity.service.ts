import type { CreateDealSplitInput } from './deal-split.entity.types.js';
import type { DealSplitStatus } from '../enums/payment-status.js';
import { addMinorAmounts } from '../value-objects/money.js';
import { DealSplit } from './deal-split.entity.js';

export class DealSplitEntityService {
  static createDealSplit(input: CreateDealSplitInput): DealSplit {
    return new DealSplit(input);
  }

  static sumSplitAmounts(splits: readonly DealSplit[]): number {
    return addMinorAmounts(splits.map((split) => split.amountMinor));
  }

  static withSplitStatus(split: DealSplit, status: DealSplitStatus): DealSplit {
    return split.withStatus(status);
  }
}
