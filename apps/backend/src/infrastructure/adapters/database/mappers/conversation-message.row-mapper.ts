import type { ConversationMessageRecord } from '../../../../core/ports/conversation-message-repository.port.types.js';
import type { ConversationMessageOrmRow } from '../schemas/conversation-message.schema.types.js';

export class ConversationMessageRowMapper {
  static conversationMessageToRow(

    message: ConversationMessageRecord,
  ): ConversationMessageOrmRow {
    return {
      id: message.id,
      targetType: message.targetType,
      targetId: message.targetId,
      authorId: message.authorId,
      body: message.body,
      createdAt: message.createdAt,
    };
  }

  static conversationMessageFromRow(

    row: ConversationMessageOrmRow,
  ): ConversationMessageRecord {
    return {
      id: row.id,
      targetType: row.targetType,
      targetId: row.targetId,
      authorId: row.authorId,
      body: row.body,
      message: row.body,
      createdAt: row.createdAt,
    };
  }
}
