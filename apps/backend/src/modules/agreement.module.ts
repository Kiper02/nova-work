import { Module } from '@nestjs/common';
import { AcceptCompletionUseCase } from '../core/use-cases/agreement/accept-completion.use-case.js';
import { CancelAgreementUseCase } from '../core/use-cases/agreement/cancel-agreement.use-case.js';
import { ConfirmAgreementUseCase } from '../core/use-cases/agreement/confirm-agreement.use-case.js';
import { CreateAgreementFromResponseUseCase } from '../core/use-cases/agreement/create-agreement-from-response.use-case.js';
import { GetAgreementDetailUseCase } from '../core/use-cases/agreement/get-agreement-detail.use-case.js';
import { ListMyAgreementsUseCase } from '../core/use-cases/agreement/list-my-agreements.use-case.js';
import { RejectAgreementUseCase } from '../core/use-cases/agreement/reject-agreement.use-case.js';
import { SubmitCompletionUseCase } from '../core/use-cases/agreement/submit-completion.use-case.js';
import { AgreementController } from '../presentation/http/controllers/agreement.controller.js';
import {
  AGREEMENT_REPOSITORY,
  TASK_REPOSITORY,
  TASK_RESPONSE_REPOSITORY,
  UNIT_OF_WORK,
  USERS,
} from './tokens.js';

@Module({
  controllers: [AgreementController],
  providers: [
    {
      provide: CreateAgreementFromResponseUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY, AGREEMENT_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof CreateAgreementFromResponseUseCase>[0],
        taskRepository: ConstructorParameters<typeof CreateAgreementFromResponseUseCase>[1],
        taskResponseRepository: ConstructorParameters<typeof CreateAgreementFromResponseUseCase>[2],
        agreementRepository: ConstructorParameters<typeof CreateAgreementFromResponseUseCase>[3],
      ) =>
        new CreateAgreementFromResponseUseCase(
          unitOfWork,
          taskRepository,
          taskResponseRepository,
          agreementRepository,
        ),
    },
    {
      provide: GetAgreementDetailUseCase,
      inject: [AGREEMENT_REPOSITORY],
      useFactory: (
        agreementRepository: ConstructorParameters<typeof GetAgreementDetailUseCase>[0],
      ) => new GetAgreementDetailUseCase(agreementRepository),
    },
    {
      provide: ListMyAgreementsUseCase,
      inject: [AGREEMENT_REPOSITORY, USERS],
      useFactory: (
        agreementRepository: ConstructorParameters<typeof ListMyAgreementsUseCase>[0],
        users: ConstructorParameters<typeof ListMyAgreementsUseCase>[1],
      ) => new ListMyAgreementsUseCase(agreementRepository, users),
    },
    {
      provide: ConfirmAgreementUseCase,
      inject: [UNIT_OF_WORK, AGREEMENT_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof ConfirmAgreementUseCase>[0],
        agreementRepository: ConstructorParameters<typeof ConfirmAgreementUseCase>[1],
      ) => new ConfirmAgreementUseCase(unitOfWork, agreementRepository),
    },
    {
      provide: RejectAgreementUseCase,
      inject: [UNIT_OF_WORK, AGREEMENT_REPOSITORY, TASK_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof RejectAgreementUseCase>[0],
        agreementRepository: ConstructorParameters<typeof RejectAgreementUseCase>[1],
        taskRepository: ConstructorParameters<typeof RejectAgreementUseCase>[2],
      ) => new RejectAgreementUseCase(unitOfWork, agreementRepository, taskRepository),
    },
    {
      provide: CancelAgreementUseCase,
      inject: [UNIT_OF_WORK, AGREEMENT_REPOSITORY, TASK_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof CancelAgreementUseCase>[0],
        agreementRepository: ConstructorParameters<typeof CancelAgreementUseCase>[1],
        taskRepository: ConstructorParameters<typeof CancelAgreementUseCase>[2],
      ) => new CancelAgreementUseCase(unitOfWork, agreementRepository, taskRepository),
    },
    {
      provide: SubmitCompletionUseCase,
      inject: [UNIT_OF_WORK, AGREEMENT_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof SubmitCompletionUseCase>[0],
        agreementRepository: ConstructorParameters<typeof SubmitCompletionUseCase>[1],
      ) => new SubmitCompletionUseCase(unitOfWork, agreementRepository),
    },
    {
      provide: AcceptCompletionUseCase,
      inject: [UNIT_OF_WORK, AGREEMENT_REPOSITORY, TASK_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof AcceptCompletionUseCase>[0],
        agreementRepository: ConstructorParameters<typeof AcceptCompletionUseCase>[1],
        taskRepository: ConstructorParameters<typeof AcceptCompletionUseCase>[2],
      ) => new AcceptCompletionUseCase(unitOfWork, agreementRepository, taskRepository),
    },
  ],
  exports: [
    CreateAgreementFromResponseUseCase,
    GetAgreementDetailUseCase,
    ListMyAgreementsUseCase,
    ConfirmAgreementUseCase,
    RejectAgreementUseCase,
    CancelAgreementUseCase,
    SubmitCompletionUseCase,
    AcceptCompletionUseCase,
  ],
})
export class AgreementModule {}
