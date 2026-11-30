import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { TaskStatuses } from '../../domain/Task/enums/task-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { GetTaskDetailCommand } from './get-task-detail.use-case.types.js';
import { TaskQueryService } from './task-query.service.js';

export type { GetTaskDetailCommand } from './get-task-detail.use-case.types.js';

export class GetTaskDetailUseCase {
  constructor(
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: GetTaskDetailCommand) {
    const task = await TaskQueryService.getTaskOrThrow(this.taskRepository, command.taskId);
    const isOwner = task.ownerId === command.userId;
    if (task.status === TaskStatuses.DRAFT && !isOwner) {
      throw new ApplicationError('TASKS.FORBIDDEN', { field: 'taskId' });
    }
    if (!isOwner) {
      return task;
    }
    const responseCount = await this.taskResponseRepository.countResponsesByTask(task.id);
    return { ...task, responseCount };
  }
}
