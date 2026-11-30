import { AgreementStatusPolicy } from '../../domain/Agreement/enums/agreement-status.policy.js';
import { ConversationDomainError } from '../../domain/Conversation/exceptions/conversation-domain.error.js';
import { ConversationTargetTypes } from '../../domain/Conversation/enums/conversation-target.constants.js';
import type { AgreementRecord } from '../../ports/agreement-repository.port.types.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { TaskRecord } from '../../ports/task-repository.port.types.js';

export class ConversationQueryPolicy {
  static async assertTaskConversationAccess(

    task: TaskRecord,
    userId: string,
    taskResponseRepository: ITaskResponseRepositoryPort,
  ): Promise<void> {
    if (task.ownerId === userId) {
      return;
    }
    const response = await taskResponseRepository.findResponseByTaskAndPerformer(task.id, userId);
    if (response === null) {
      throw ConversationDomainError.forbidden(ConversationTargetTypes.TASK, task.id);
    }
  }

  static assertAgreementConversationAccess(

    agreement: AgreementRecord,
    userId: string,
  ): void {
    if (agreement.customerId !== userId && agreement.performerId !== userId) {
      throw ConversationDomainError.forbidden(ConversationTargetTypes.AGREEMENT, agreement.id);
    }
  }

  static assertAgreementConversationWritable(agreement: AgreementRecord): void {
    if (AgreementStatusPolicy.isTerminal(agreement.status)) {
      throw ConversationDomainError.conversationReadOnly(agreement.id);
    }
  }
}
