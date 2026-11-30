import { DealSplit } from '../../../../core/domain/Payment/entities/deal-split.entity.js';
import type { DealSplitOrmRow } from '../schemas/deal-split.schema.types.js';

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
  return new DealSplit({
    id: row.id,
    dealId: row.dealId,
    beneficiaryId: row.beneficiaryId,
    amountMinor: row.amountMinor,
    status: row.status,
  });
}
