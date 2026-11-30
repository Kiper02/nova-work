import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import { ConversationTargetTypes } from '../../domain/Conversation/enums/conversation-target.constants.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { IConversationMessageRepositoryPort } from '../../ports/conversation-message-repository.port.js';
import type { ConversationMessageRecord } from '../../ports/conversation-message-repository.port.types.js';
import { AgreementQueryService } from '../agreement/agreement-query.service.js';
import { ConversationQueryPolicy } from './conversation-query.policy.js';
import type { ListAgreementMessagesCommand } from './list-agreement-messages.use-case.types.js';

export type { ListAgreementMessagesCommand } from './list-agreement-messages.use-case.types.js';

export class ListAgreementMessagesUseCase {
  constructor(
    private readonly agreementRepository: IAgreementRepositoryPort,
    private readonly conversationMessageRepository: IConversationMessageRepositoryPort,
  ) {}

  async execute(
    command: ListAgreementMessagesCommand,
  ): Promise<PaginatedResult<ConversationMessageRecord>> {
    if (command.userId.trim().length === 0) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    const agreement = await AgreementQueryService.getAgreementOrThrow(this.agreementRepository, command.agreementId);
    ConversationQueryPolicy.assertAgreementConversationAccess(agreement, command.userId);
    const params = new PaginationParams(command.query.page, command.query.limit);
    const target = {
      targetType: ConversationTargetTypes.AGREEMENT,
      targetId: agreement.id,
    } as const;
    const query = { page: params.page, limit: params.limit };
    const [data, total] = await Promise.all([
      this.conversationMessageRepository.listMessagesByTarget(target, query),
      this.conversationMessageRepository.countMessagesByTarget(target),
    ]);
    return new PaginatedResult([...data], total, params);
  }
}
