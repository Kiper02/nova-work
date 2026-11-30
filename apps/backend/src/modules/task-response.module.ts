import { Module } from '@nestjs/common';
import { ListMyResponsesUseCase } from '../core/use-cases/task-response/list-my-responses.use-case.js';
import { ListTaskResponsesUseCase } from '../core/use-cases/task-response/list-task-responses.use-case.js';
import { RejectTaskResponseUseCase } from '../core/use-cases/task-response/reject-task-response.use-case.js';
import { SubmitTaskResponseUseCase } from '../core/use-cases/task-response/submit-task-response.use-case.js';
import { UpdateTaskResponseUseCase } from '../core/use-cases/task-response/update-task-response.use-case.js';
import { WithdrawTaskResponseUseCase } from '../core/use-cases/task-response/withdraw-task-response.use-case.js';
import { TaskResponseController } from '../presentation/http/controllers/task-response.controller.js';
import { AgreementModule } from './agreement.module.js';
import { TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY, UNIT_OF_WORK } from './tokens.js';

@Module({
  imports: [AgreementModule],
  controllers: [TaskResponseController],
  providers: [
    {
      provide: SubmitTaskResponseUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof SubmitTaskResponseUseCase>[0],
        taskRepository: ConstructorParameters<typeof SubmitTaskResponseUseCase>[1],
        taskResponseRepository: ConstructorParameters<typeof SubmitTaskResponseUseCase>[2],
      ) => new SubmitTaskResponseUseCase(unitOfWork, taskRepository, taskResponseRepository),
    },
    {
      provide: ListTaskResponsesUseCase,
      inject: [TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        taskRepository: ConstructorParameters<typeof ListTaskResponsesUseCase>[0],
        taskResponseRepository: ConstructorParameters<typeof ListTaskResponsesUseCase>[1],
      ) => new ListTaskResponsesUseCase(taskRepository, taskResponseRepository),
    },
    {
      provide: ListMyResponsesUseCase,
      inject: [TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        taskRepository: ConstructorParameters<typeof ListMyResponsesUseCase>[0],
        taskResponseRepository: ConstructorParameters<typeof ListMyResponsesUseCase>[1],
      ) => new ListMyResponsesUseCase(taskRepository, taskResponseRepository),
    },
    {
      provide: UpdateTaskResponseUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof UpdateTaskResponseUseCase>[0],
        taskRepository: ConstructorParameters<typeof UpdateTaskResponseUseCase>[1],
        taskResponseRepository: ConstructorParameters<typeof UpdateTaskResponseUseCase>[2],
      ) => new UpdateTaskResponseUseCase(unitOfWork, taskRepository, taskResponseRepository),
    },
    {
      provide: WithdrawTaskResponseUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof WithdrawTaskResponseUseCase>[0],
        taskRepository: ConstructorParameters<typeof WithdrawTaskResponseUseCase>[1],
        taskResponseRepository: ConstructorParameters<typeof WithdrawTaskResponseUseCase>[2],
      ) => new WithdrawTaskResponseUseCase(unitOfWork, taskRepository, taskResponseRepository),
    },
    {
      provide: RejectTaskResponseUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof RejectTaskResponseUseCase>[0],
        taskRepository: ConstructorParameters<typeof RejectTaskResponseUseCase>[1],
        taskResponseRepository: ConstructorParameters<typeof RejectTaskResponseUseCase>[2],
      ) => new RejectTaskResponseUseCase(unitOfWork, taskRepository, taskResponseRepository),
    },
  ],
  exports: [
    SubmitTaskResponseUseCase,
    ListTaskResponsesUseCase,
    ListMyResponsesUseCase,
    UpdateTaskResponseUseCase,
    WithdrawTaskResponseUseCase,
    RejectTaskResponseUseCase,
  ],
})
export class TaskResponseModule {}
