import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { ConversationMessageEntityService } from '../../domain/Conversation/entities/conversation-message.entity.service.js';
import { ConversationTargetTypes } from '../../domain/Conversation/enums/conversation-target.constants.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { IConversationMessageRepositoryPort } from '../../ports/conversation-message-repository.port.js';
import type { ConversationMessageRecord } from '../../ports/conversation-message-repository.port.types.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { AgreementQueryService } from '../agreement/agreement-query.service.js';
import { ConversationQueryPolicy } from './conversation-query.policy.js';
import type { SendAgreementMessageCommand } from './send-agreement-message.use-case.types.js';

export type { SendAgreementMessageCommand } from './send-agreement-message.use-case.types.js';

export class SendAgreementMessageUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly agreementRepository: IAgreementRepositoryPort,
    private readonly conversationMessageRepository: IConversationMessageRepositoryPort,
  ) {}

  async execute(command: SendAgreementMessageCommand): Promise<ConversationMessageRecord> {
    if (command.authorId.trim().length === 0) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const agreement = await AgreementQueryService.getAgreementOrThrow(this.agreementRepository, command.agreementId);
      ConversationQueryPolicy.assertAgreementConversationAccess(agreement, command.authorId);
      ConversationQueryPolicy.assertAgreementConversationWritable(agreement);
      const message = ConversationMessageEntityService.createConversationMessage({
        id: randomUUID(),
        targetType: ConversationTargetTypes.AGREEMENT,
        targetId: agreement.id,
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
