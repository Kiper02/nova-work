import {
  AGREEMENT_STATUS_EVENT_COLUMNS,
  AGREEMENT_STATUS_EVENT_COLUMN_NAMES,
  AGREEMENT_STATUS_EVENT_INDEXES,
  AGREEMENT_STATUS_EVENT_TABLE,
} from './agreement-status-event.schema.constants.js';
import type { AgreementStatusEventOrmRow } from './agreement-status-event.schema.types.js';

export type { AgreementStatusEventOrmRow } from './agreement-status-event.schema.types.js';
export {
  AGREEMENT_STATUS_EVENT_TABLE,
  AGREEMENT_STATUS_EVENT_COLUMNS,
  AGREEMENT_STATUS_EVENT_COLUMN_NAMES,
  AGREEMENT_STATUS_EVENT_INDEXES,
} from './agreement-status-event.schema.constants.js';

export class AgreementStatusEventSchema {
  static readonly tableName = AGREEMENT_STATUS_EVENT_TABLE;
  static readonly columns = AGREEMENT_STATUS_EVENT_COLUMNS;
  static readonly columnNames = AGREEMENT_STATUS_EVENT_COLUMN_NAMES;
  static readonly indexes = AGREEMENT_STATUS_EVENT_INDEXES;
  static readonly uniqueConstraints: readonly string[] = [];

  readonly row: AgreementStatusEventOrmRow;

  constructor(row: AgreementStatusEventOrmRow) {
    this.row = row;
  }
}
