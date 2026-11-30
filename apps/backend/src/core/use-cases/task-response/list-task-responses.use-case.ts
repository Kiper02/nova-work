import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import { TaskResponseQueryPolicy } from './task-response-query.policy.js';
import type { ListTaskResponsesCommand } from './list-task-responses.use-case.types.js';

export type { ListTaskResponsesCommand } from './list-task-responses.use-case.types.js';

export class ListTaskResponsesUseCase {
  constructor(
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: ListTaskResponsesCommand) {
    const task = await TaskResponseQueryPolicy.getTaskForResponseOrThrow(this.taskRepository, command.taskId);
    TaskResponseQueryPolicy.assertTaskOwnedBy(task, command.ownerId);
    const params = new PaginationParams(command.query.page, command.query.limit);
    const query = { ...command.query, page: params.page, limit: params.limit };
    const [data, total] = await Promise.all([
      this.taskResponseRepository.listResponsesByTask(task.id, query),
      this.taskResponseRepository.countResponsesByTask(task.id, query.status),
    ]);
    const items = data.map((response) => ({
      ...response,
      performerDisplayName: response.performerDisplayName ?? response.performerId,
    }));
    return new PaginatedResult(items, total, params);
  }
}
