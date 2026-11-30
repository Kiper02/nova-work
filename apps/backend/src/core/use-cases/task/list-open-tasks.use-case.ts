import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ListOpenTasksCommand } from './list-open-tasks.use-case.types.js';

export type { ListOpenTasksCommand } from './list-open-tasks.use-case.types.js';

export class ListOpenTasksUseCase {
  constructor(private readonly taskRepository: ITaskRepositoryPort) {}

  async execute(command: ListOpenTasksCommand) {
    const params = new PaginationParams(command.query.page, command.query.limit);
    const query = { ...command.query, page: params.page, limit: params.limit };
    const [data, total] = await Promise.all([
      this.taskRepository.listOpenTasks(query),
      this.taskRepository.countOpenTasks(query),
    ]);
    return new PaginatedResult([...data], total, params);
  }
}
