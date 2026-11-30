import { Module } from '@nestjs/common';
import { ListAgreementMessagesUseCase } from '../core/use-cases/conversation/list-agreement-messages.use-case.js';
import { ListTaskMessagesUseCase } from '../core/use-cases/conversation/list-task-messages.use-case.js';
import { SendAgreementMessageUseCase } from '../core/use-cases/conversation/send-agreement-message.use-case.js';
import { SendTaskMessageUseCase } from '../core/use-cases/conversation/send-task-message.use-case.js';
import { ConversationController } from '../presentation/http/controllers/conversation.controller.js';
import {
  AGREEMENT_REPOSITORY,
  CONVERSATION_MESSAGE_REPOSITORY,
  TASK_REPOSITORY,
  TASK_RESPONSE_REPOSITORY,
  UNIT_OF_WORK,
} from './tokens.js';

@Module({
  controllers: [ConversationController],
  providers: [
    {
      provide: SendTaskMessageUseCase,
      inject: [
        UNIT_OF_WORK,
        TASK_REPOSITORY,
        TASK_RESPONSE_REPOSITORY,
        CONVERSATION_MESSAGE_REPOSITORY,
      ],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof SendTaskMessageUseCase>[0],
        taskRepository: ConstructorParameters<typeof SendTaskMessageUseCase>[1],
        taskResponseRepository: ConstructorParameters<typeof SendTaskMessageUseCase>[2],
        conversationMessageRepository: ConstructorParameters<typeof SendTaskMessageUseCase>[3],
      ) =>
        new SendTaskMessageUseCase(
          unitOfWork,
          taskRepository,
          taskResponseRepository,
          conversationMessageRepository,
        ),
    },
    {
      provide: ListTaskMessagesUseCase,
      inject: [TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY, CONVERSATION_MESSAGE_REPOSITORY],
      useFactory: (
        taskRepository: ConstructorParameters<typeof ListTaskMessagesUseCase>[0],
        taskResponseRepository: ConstructorParameters<typeof ListTaskMessagesUseCase>[1],
        conversationMessageRepository: ConstructorParameters<typeof ListTaskMessagesUseCase>[2],
      ) =>
        new ListTaskMessagesUseCase(
          taskRepository,
          taskResponseRepository,
          conversationMessageRepository,
        ),
    },
    {
      provide: SendAgreementMessageUseCase,
      inject: [UNIT_OF_WORK, AGREEMENT_REPOSITORY, CONVERSATION_MESSAGE_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof SendAgreementMessageUseCase>[0],
        agreementRepository: ConstructorParameters<typeof SendAgreementMessageUseCase>[1],
        conversationMessageRepository: ConstructorParameters<typeof SendAgreementMessageUseCase>[2],
      ) =>
        new SendAgreementMessageUseCase(
          unitOfWork,
          agreementRepository,
          conversationMessageRepository,
        ),
    },
    {
      provide: ListAgreementMessagesUseCase,
      inject: [AGREEMENT_REPOSITORY, CONVERSATION_MESSAGE_REPOSITORY],
      useFactory: (
        agreementRepository: ConstructorParameters<typeof ListAgreementMessagesUseCase>[0],
        conversationMessageRepository: ConstructorParameters<
          typeof ListAgreementMessagesUseCase
        >[1],
      ) => new ListAgreementMessagesUseCase(agreementRepository, conversationMessageRepository),
    },
  ],
  exports: [
    SendTaskMessageUseCase,
    ListTaskMessagesUseCase,
    SendAgreementMessageUseCase,
    ListAgreementMessagesUseCase,
  ],
})
export class ConversationModule {}
