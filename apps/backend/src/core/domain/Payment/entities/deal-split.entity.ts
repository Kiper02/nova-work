import { DealSplitStatuses, type DealSplitStatus } from '../enums/payment-status.js';

export type { CreateDealSplitInput } from './deal-split.entity.types.js';
export { DealSplitEntityService } from './deal-split.entity.service.js';

export class DealSplit {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly status: DealSplitStatus;

  constructor(input: {
    readonly id: string;
    readonly dealId: string;
    readonly beneficiaryId: string;
    readonly amountMinor: number;
    readonly status?: DealSplitStatus;
  }) {
    this.id = input.id;
    this.dealId = input.dealId;
    this.beneficiaryId = input.beneficiaryId;
    this.amountMinor = input.amountMinor;
    this.status = input.status ?? DealSplitStatuses.PENDING;
  }

  withStatus(status: DealSplitStatus): DealSplit {
    return new DealSplit({ ...this, status });
  }
}
