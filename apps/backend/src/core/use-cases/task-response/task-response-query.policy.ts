import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { TaskStatuses } from '../../domain/Task/enums/task-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { TaskRecord } from '../../ports/task-repository.port.types.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { TaskResponseRecord } from '../../ports/task-response-repository.port.types.js';
import { TaskQueryService } from '../task/task-query.service.js';

export class TaskResponseQueryPolicy {
  static async getResponseOrThrow(

    repository: ITaskResponseRepositoryPort,
    responseId: string,
  ): Promise<TaskResponseRecord> {
    const response = await repository.findResponseById(responseId);
    if (response === null) {
      throw new ApplicationError('RESPONSES.NOT_FOUND', { field: 'responseId' });
    }
    return response;
  }

  static async getTaskForResponseOrThrow(

    repository: ITaskRepositoryPort,
    taskId: string,
  ): Promise<TaskRecord> {
    return TaskQueryService.getTaskOrThrow(repository, taskId);
  }

  static assertTaskIsOpen(task: TaskRecord): void {
    if (task.status !== TaskStatuses.OPEN) {
      throw new ApplicationError('RESPONSES.INVALID_STATE', {
        field: 'status',
        status: task.status,
        taskId: task.id,
      });
    }
  }

  static assertTaskOpenAndUnexpired(task: TaskRecord, now: string): void {
    TaskResponseQueryPolicy.assertTaskIsOpen(task);
    const deadlineAt = Date.parse(task.deadlineAt);
    const nowAt = Date.parse(now);
    if (!Number.isFinite(deadlineAt) || !Number.isFinite(nowAt) || deadlineAt <= nowAt) {
      throw new ApplicationError('RESPONSES.INVALID_STATE', {
        field: 'deadlineAt',
        reason: 'task-expired',
        taskId: task.id,
      });
    }
  }

  static assertTaskAcceptsResponses(

    task: TaskRecord,
    performerId: string,
    now: string,
  ): void {
    TaskResponseQueryPolicy.assertTaskOpenAndUnexpired(task, now);
    if (task.ownerId === performerId) {
      throw new ApplicationError('RESPONSES.FORBIDDEN', {
        field: 'taskId',
        reason: 'own-task',
        taskId: task.id,
      });
    }
  }

  static assertTaskOwnedBy(task: TaskRecord, ownerId: string): void {
    if (task.ownerId !== ownerId) {
      throw new ApplicationError('RESPONSES.FORBIDDEN', {
        field: 'ownerId',
        taskId: task.id,
      });
    }
  }
}
