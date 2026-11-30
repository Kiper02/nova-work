import {
  TASK_COLUMNS,
  TASK_COLUMN_NAMES,
  TASK_INDEXES,
  TASK_TABLE,
} from './task.schema.constants.js';
import type { TaskOrmRow } from './task.schema.types.js';

export type { TaskOrmRow } from './task.schema.types.js';
export {
  TASK_TABLE,
  TASK_COLUMNS,
  TASK_COLUMN_NAMES,
  TASK_INDEXES,
} from './task.schema.constants.js';

export class TaskSchema {
  static readonly tableName = TASK_TABLE;
  static readonly columns = TASK_COLUMNS;
  static readonly columnNames = TASK_COLUMN_NAMES;
  static readonly indexes = TASK_INDEXES;
  static readonly uniqueConstraints: readonly string[] = [];

  readonly row: TaskOrmRow;

  constructor(row: TaskOrmRow) {
    this.row = row;
  }
}
