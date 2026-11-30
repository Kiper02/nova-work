import { Module } from '@nestjs/common';
import { CancelTaskUseCase } from '../core/use-cases/task/cancel-task.use-case.js';
import { CloseTaskUseCase } from '../core/use-cases/task/close-task.use-case.js';
import { CreateTaskUseCase } from '../core/use-cases/task/create-task.use-case.js';
import { GetTaskDetailUseCase } from '../core/use-cases/task/get-task-detail.use-case.js';
import { ListMyTasksUseCase } from '../core/use-cases/task/list-my-tasks.use-case.js';
import { ListOpenTasksUseCase } from '../core/use-cases/task/list-open-tasks.use-case.js';
import { PublishTaskUseCase } from '../core/use-cases/task/publish-task.use-case.js';
import { UpdateTaskUseCase } from '../core/use-cases/task/update-task.use-case.js';
import { TaskController } from '../presentation/http/controllers/task.controller.js';
import {
  AGREEMENT_REPOSITORY,
  TASK_REPOSITORY,
  TASK_RESPONSE_REPOSITORY,
  UNIT_OF_WORK,
} from './tokens.js';

@Module({
  controllers: [TaskController],
  providers: [
    {
      provide: CreateTaskUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof CreateTaskUseCase>[0],
        taskRepository: ConstructorParameters<typeof CreateTaskUseCase>[1],
      ) => new CreateTaskUseCase(unitOfWork, taskRepository),
    },
    {
      provide: PublishTaskUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof PublishTaskUseCase>[0],
        taskRepository: ConstructorParameters<typeof PublishTaskUseCase>[1],
      ) => new PublishTaskUseCase(unitOfWork, taskRepository),
    },
    {
      provide: UpdateTaskUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof UpdateTaskUseCase>[0],
        taskRepository: ConstructorParameters<typeof UpdateTaskUseCase>[1],
      ) => new UpdateTaskUseCase(unitOfWork, taskRepository),
    },
    {
      provide: CloseTaskUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, AGREEMENT_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof CloseTaskUseCase>[0],
        taskRepository: ConstructorParameters<typeof CloseTaskUseCase>[1],
        agreementRepository: ConstructorParameters<typeof CloseTaskUseCase>[2],
      ) => new CloseTaskUseCase(unitOfWork, taskRepository, agreementRepository),
    },
    {
      provide: CancelTaskUseCase,
      inject: [UNIT_OF_WORK, TASK_REPOSITORY, AGREEMENT_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof CancelTaskUseCase>[0],
        taskRepository: ConstructorParameters<typeof CancelTaskUseCase>[1],
        agreementRepository: ConstructorParameters<typeof CancelTaskUseCase>[2],
      ) => new CancelTaskUseCase(unitOfWork, taskRepository, agreementRepository),
    },
    {
      provide: ListOpenTasksUseCase,
      inject: [TASK_REPOSITORY],
      useFactory: (taskRepository: ConstructorParameters<typeof ListOpenTasksUseCase>[0]) =>
        new ListOpenTasksUseCase(taskRepository),
    },
    {
      provide: GetTaskDetailUseCase,
      inject: [TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        taskRepository: ConstructorParameters<typeof GetTaskDetailUseCase>[0],
        taskResponseRepository: ConstructorParameters<typeof GetTaskDetailUseCase>[1],
      ) => new GetTaskDetailUseCase(taskRepository, taskResponseRepository),
    },
    {
      provide: ListMyTasksUseCase,
      inject: [TASK_REPOSITORY, TASK_RESPONSE_REPOSITORY],
      useFactory: (
        taskRepository: ConstructorParameters<typeof ListMyTasksUseCase>[0],
        taskResponseRepository: ConstructorParameters<typeof ListMyTasksUseCase>[1],
      ) => new ListMyTasksUseCase(taskRepository, taskResponseRepository),
    },
  ],
  exports: [
    CreateTaskUseCase,
    PublishTaskUseCase,
    UpdateTaskUseCase,
    CloseTaskUseCase,
    CancelTaskUseCase,
    ListOpenTasksUseCase,
    GetTaskDetailUseCase,
    ListMyTasksUseCase,
  ],
})
export class TaskModule {}
