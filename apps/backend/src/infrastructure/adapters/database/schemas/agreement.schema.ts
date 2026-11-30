import {
  AGREEMENT_COLUMNS,
  AGREEMENT_COLUMN_NAMES,
  AGREEMENT_INDEXES,
  AGREEMENT_TABLE,
  AGREEMENT_UNIQUE_CONSTRAINTS,
} from './agreement.schema.constants.js';
import type { AgreementOrmRow } from './agreement.schema.types.js';

export type { AgreementOrmRow } from './agreement.schema.types.js';
export {
  AGREEMENT_TABLE,
  AGREEMENT_COLUMNS,
  AGREEMENT_COLUMN_NAMES,
  AGREEMENT_INDEXES,
  AGREEMENT_UNIQUE_CONSTRAINTS,
} from './agreement.schema.constants.js';

export class AgreementSchema {
  static readonly tableName = AGREEMENT_TABLE;
  static readonly columns = AGREEMENT_COLUMNS;
  static readonly columnNames = AGREEMENT_COLUMN_NAMES;
  static readonly indexes = AGREEMENT_INDEXES;
  static readonly uniqueConstraints = AGREEMENT_UNIQUE_CONSTRAINTS;

  readonly row: AgreementOrmRow;

  constructor(row: AgreementOrmRow) {
    this.row = row;
  }
}
