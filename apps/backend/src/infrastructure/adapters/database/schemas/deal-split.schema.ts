import { DEAL_SPLIT_COLUMNS, DEAL_SPLIT_TABLE } from './deal-split.schema.constants.js';
import type { DealSplitOrmRow } from './deal-split.schema.types.js';

export type { DealSplitOrmRow } from './deal-split.schema.types.js';
export { DEAL_SPLIT_TABLE, DEAL_SPLIT_COLUMNS } from './deal-split.schema.constants.js';

export class DealSplitSchema {
  static readonly tableName = DEAL_SPLIT_TABLE;
  static readonly columns = DEAL_SPLIT_COLUMNS;
  static readonly indexes = ['idx_deal_splits_deal_id'];

  readonly row: DealSplitOrmRow;

  constructor(row: DealSplitOrmRow) {
    this.row = row;
  }
}
