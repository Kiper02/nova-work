import type { ListMessagesQueryDto } from '@shared/dto/conversation.js';

export interface ListAgreementMessagesCommand {
  readonly agreementId: string;
  readonly userId: string;
  readonly query: ListMessagesQueryDto;
}
