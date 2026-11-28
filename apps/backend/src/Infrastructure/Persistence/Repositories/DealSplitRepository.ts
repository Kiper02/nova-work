import type { UnitOfWorkContext } from '../../../Core/Ports/UnitOfWorkPort.js';
import type { DealSplit } from '../../../Core/Domain/PaymentDeal/Entities/DealSplit.js';
import { dealSplitFromRow, dealSplitToRow } from '../Mappers/DealSplitMapper.js';
import type { DealSplitOrmRow } from '../Entities/Payment/DealSplitSchema.js';
import { stageMapWrite } from '../UnitOfWork/StagedWrite.js';

export class TypeOrmLikeDealSplitRepository {
  private readonly rows = new Map<string, DealSplitOrmRow>();

  constructor(rows: readonly DealSplitOrmRow[] = []) {
    for (const row of rows) {
      this.rows.set(row.id, row);
    }
  }

  async saveSplit(context: UnitOfWorkContext, split: DealSplit): Promise<DealSplit> {
    stageMapWrite(context, this.rows, split.id, dealSplitToRow(split));
    return split;
  }

  async listSplitsByDeal(dealId: string): Promise<readonly DealSplit[]> {
    return [...this.rows.values()].filter((row) => row.dealId === dealId).map(dealSplitFromRow);
  }
}
