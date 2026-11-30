import {
  CONVERSATION_MESSAGE_COLUMNS,
  CONVERSATION_MESSAGE_COLUMN_NAMES,
  CONVERSATION_MESSAGE_INDEXES,
  CONVERSATION_MESSAGE_TABLE,
} from './conversation-message.schema.constants.js';
import type { ConversationMessageOrmRow } from './conversation-message.schema.types.js';

export type { ConversationMessageOrmRow } from './conversation-message.schema.types.js';
export {
  CONVERSATION_MESSAGE_TABLE,
  CONVERSATION_MESSAGE_COLUMNS,
  CONVERSATION_MESSAGE_COLUMN_NAMES,
  CONVERSATION_MESSAGE_INDEXES,
} from './conversation-message.schema.constants.js';

export class ConversationMessageSchema {
  static readonly tableName = CONVERSATION_MESSAGE_TABLE;
  static readonly columns = CONVERSATION_MESSAGE_COLUMNS;
  static readonly columnNames = CONVERSATION_MESSAGE_COLUMN_NAMES;
  static readonly indexes = CONVERSATION_MESSAGE_INDEXES;
  static readonly uniqueConstraints: readonly string[] = [];

  readonly row: ConversationMessageOrmRow;

  constructor(row: ConversationMessageOrmRow) {
    this.row = row;
  }
}
