import {
  TASK_RESPONSE_COLUMNS,
  TASK_RESPONSE_COLUMN_NAMES,
  TASK_RESPONSE_INDEXES,
  TASK_RESPONSE_TABLE
} from './task-response.schema.constants.js';
import type { TaskResponseOrmRow } from './task-response.schema.types.js';

export type { TaskResponseOrmRow } from './task-response.schema.types.js';
export {
  TASK_RESPONSE_TABLE,
  TASK_RESPONSE_COLUMNS,
  TASK_RESPONSE_COLUMN_NAMES,
  TASK_RESPONSE_INDEXES,
} from './task-response.schema.constants.js';

export class TaskResponseSchema {
  static readonly tableName = TASK_RESPONSE_TABLE;
  static readonly columns = TASK_RESPONSE_COLUMNS;
  static readonly columnNames = TASK_RESPONSE_COLUMN_NAMES;
  static readonly indexes = TASK_RESPONSE_INDEXES;

  readonly row: TaskResponseOrmRow;

  constructor(row: TaskResponseOrmRow) {
    this.row = row;
  }
}
