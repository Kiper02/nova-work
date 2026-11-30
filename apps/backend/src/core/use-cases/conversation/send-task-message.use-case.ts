import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { ConversationMessageEntityService } from '../../domain/Conversation/entities/conversation-message.entity.service.js';
import { ConversationTargetTypes } from '../../domain/Conversation/enums/conversation-target.constants.js';
import type { IConversationMessageRepositoryPort } from '../../ports/conversation-message-repository.port.js';
import type { ConversationMessageRecord } from '../../ports/conversation-message-repository.port.types.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { TaskQueryService } from '../task/task-query.service.js';
import { ConversationQueryPolicy } from './conversation-query.policy.js';
import type { SendTaskMessageCommand } from './send-task-message.use-case.types.js';

export type { SendTaskMessageCommand } from './send-task-message.use-case.types.js';

export class SendTaskMessageUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
    private readonly conversationMessageRepository: IConversationMessageRepositoryPort,
  ) {}

  async execute(command: SendTaskMessageCommand): Promise<ConversationMessageRecord> {
    if (command.authorId.trim().length === 0) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const task = await TaskQueryService.getTaskOrThrow(this.taskRepository, command.taskId);
      await ConversationQueryPolicy.assertTaskConversationAccess(task, command.authorId, this.taskResponseRepository);
      const message = ConversationMessageEntityService.createConversationMessage({
        id: randomUUID(),
        targetType: ConversationTargetTypes.TASK,
        targetId: task.id,
        authorId: command.authorId,
        body: command.input.message,
        now,
      });
      const saved = await this.conversationMessageRepository.saveMessage(
        context,
        message.toRecord(),
      );
      context.addEvent(
        ConversationMessageEntityService.conversationMessagePostedEvent(
          saved.id,
          saved.targetType,
          saved.targetId,
          saved.authorId,
          command.correlationId,
          saved.createdAt,
        ),
      );
      return saved;
    });
  }
}
