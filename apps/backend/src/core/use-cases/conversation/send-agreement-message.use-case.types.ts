import type { PostMessageRequestDto } from '@shared/dto/conversation.js';

export interface SendAgreementMessageCommand {
  readonly agreementId: string;
  readonly authorId: string;
  readonly input: PostMessageRequestDto;
  readonly correlationId: string;
}
