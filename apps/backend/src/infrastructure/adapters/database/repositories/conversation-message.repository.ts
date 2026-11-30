import type { IConversationMessageRepositoryPort } from '../../../../core/ports/conversation-message-repository.port.js';
import type {
  ConversationMessageRecord,
  ConversationTarget,
  ListMessagesQuery,
} from '../../../../core/ports/conversation-message-repository.port.types.js';
import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { IUnitOfWork } from '../../../../core/ports/unit-of-work.port.js';
import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import { ConversationMessageRowMapper } from '../mappers/conversation-message.mapper.js';
import type { ConversationMessageOrmRow } from '../schemas/conversation-message.schema.types.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';

function paginate<T>(
  rows: readonly T[],
  query: { readonly page: number; readonly limit: number },
): readonly T[] {
  const start = (query.page - 1) * query.limit;
  return rows.slice(start, start + query.limit);
}

export class TypeOrmLikeConversationMessageRepository implements IConversationMessageRepositoryPort {
  private readonly messages = new Map<string, ConversationMessageOrmRow>();

  constructor(
    rows: readonly ConversationMessageOrmRow[] = [],
    readonly unitOfWork?: IUnitOfWork,
    readonly dispatcher?: EventDispatcherPort,
  ) {
    for (const row of rows) {
      this.messages.set(row.id, row);
    }
  }

  async saveMessage(
    context: UnitOfWorkContext,
    message: ConversationMessageRecord,
  ): Promise<ConversationMessageRecord> {
    const row = ConversationMessageRowMapper.conversationMessageToRow(message);
    stageMapWrite(context, this.messages, row.id, row);
    return message;
  }

  async findMessageById(id: string): Promise<ConversationMessageRecord | null> {
    const row = this.messages.get(id);
    return row === undefined ? null : ConversationMessageRowMapper.conversationMessageFromRow(row);
  }

  async listMessagesByTarget(
    target: ConversationTarget,
    query: ListMessagesQuery,
  ): Promise<readonly ConversationMessageRecord[]> {
    const rows = [...this.messages.values()]
      .filter((row) => row.targetType === target.targetType && row.targetId === target.targetId)
      .sort(
        (left, right) =>
          left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id),
      )
      .map(ConversationMessageRowMapper.conversationMessageFromRow);
    return paginate(rows, query);
  }

  async countMessagesByTarget(target: ConversationTarget): Promise<number> {
    return [...this.messages.values()].filter(
      (row) => row.targetType === target.targetType && row.targetId === target.targetId,
    ).length;
  }
}
