import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import { ConversationTargetTypes } from '../../domain/Conversation/enums/conversation-target.constants.js';
import type { ConversationMessageRecord } from '../../ports/conversation-message-repository.port.types.js';
import type { IConversationMessageRepositoryPort } from '../../ports/conversation-message-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import { TaskQueryService } from '../task/task-query.service.js';
import { ConversationQueryPolicy } from './conversation-query.policy.js';
import type { ListTaskMessagesCommand } from './list-task-messages.use-case.types.js';

export type { ListTaskMessagesCommand } from './list-task-messages.use-case.types.js';

export class ListTaskMessagesUseCase {
  constructor(
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
    private readonly conversationMessageRepository: IConversationMessageRepositoryPort,
  ) {}

  async execute(
    command: ListTaskMessagesCommand,
  ): Promise<PaginatedResult<ConversationMessageRecord>> {
    if (command.userId.trim().length === 0) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    const task = await TaskQueryService.getTaskOrThrow(this.taskRepository, command.taskId);
    await ConversationQueryPolicy.assertTaskConversationAccess(task, command.userId, this.taskResponseRepository);
    const params = new PaginationParams(command.query.page, command.query.limit);
    const target = {
      targetType: ConversationTargetTypes.TASK,
      targetId: task.id,
    } as const;
    const query = { page: params.page, limit: params.limit };
    const [data, total] = await Promise.all([
      this.conversationMessageRepository.listMessagesByTarget(target, query),
      this.conversationMessageRepository.countMessagesByTarget(target),
    ]);
    return new PaginatedResult([...data], total, params);
  }
}
