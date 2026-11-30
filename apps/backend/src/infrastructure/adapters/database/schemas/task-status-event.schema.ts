import {
  TASK_STATUS_EVENT_COLUMNS,
  TASK_STATUS_EVENT_COLUMN_NAMES,
  TASK_STATUS_EVENT_INDEXES,
  TASK_STATUS_EVENT_TABLE,
} from './task-status-event.schema.constants.js';
import type { TaskStatusEventOrmRow } from './task-status-event.schema.types.js';

export type { TaskStatusEventOrmRow } from './task-status-event.schema.types.js';
export {
  TASK_STATUS_EVENT_TABLE,
  TASK_STATUS_EVENT_COLUMNS,
  TASK_STATUS_EVENT_COLUMN_NAMES,
  TASK_STATUS_EVENT_INDEXES,
} from './task-status-event.schema.constants.js';

export class TaskStatusEventSchema {
  static readonly tableName = TASK_STATUS_EVENT_TABLE;
  static readonly columns = TASK_STATUS_EVENT_COLUMNS;
  static readonly columnNames = TASK_STATUS_EVENT_COLUMN_NAMES;
  static readonly indexes = TASK_STATUS_EVENT_INDEXES;
  static readonly uniqueConstraints: readonly string[] = [];

  readonly row: TaskStatusEventOrmRow;

  constructor(row: TaskStatusEventOrmRow) {
    this.row = row;
  }
}
