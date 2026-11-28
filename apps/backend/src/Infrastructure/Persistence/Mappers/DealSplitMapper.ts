import type { DealSplit } from '../../../Core/Domain/PaymentDeal/Entities/DealSplit.js';
import type { DealSplitOrmRow } from '../Entities/Payment/DealSplitSchema.js';

export function dealSplitToRow(split: DealSplit): DealSplitOrmRow {
  return {
    id: split.id,
    dealId: split.dealId,
    beneficiaryId: split.beneficiaryId,
    amountMinor: split.amountMinor,
    status: split.status,
  };
}

export function dealSplitFromRow(row: DealSplitOrmRow): DealSplit {
  return {
    id: row.id,
    dealId: row.dealId,
    beneficiaryId: row.beneficiaryId,
    amountMinor: row.amountMinor,
    status: row.status,
  };
}
