import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import type { DealSplit } from '../../../../core/domain/Payment/entities/deal-split.entity.js';
import { dealSplitFromRow, dealSplitToRow } from '../mappers/deal-split.mapper.js';
import type { DealSplitOrmRow } from '../schemas/deal-split.schema.types.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';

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
