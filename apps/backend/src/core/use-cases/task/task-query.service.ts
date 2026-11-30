import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { TaskRecord } from '../../ports/task-repository.port.types.js';

export class TaskQueryService {
  static async getTaskOrThrow(

    repository: ITaskRepositoryPort,
    taskId: string,
  ): Promise<TaskRecord> {
    const task = await repository.findTaskById(taskId);
    if (task === null) {
      throw new ApplicationError('TASKS.NOT_FOUND', { field: 'taskId' });
    }
    return task;
  }
}
