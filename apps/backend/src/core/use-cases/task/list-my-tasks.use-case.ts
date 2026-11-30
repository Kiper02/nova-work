import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { ListMyTasksCommand, MyTaskListItem } from './list-my-tasks.use-case.types.js';

export type { ListMyTasksCommand, MyTaskListItem } from './list-my-tasks.use-case.types.js';

export class ListMyTasksUseCase {
  constructor(
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: ListMyTasksCommand): Promise<PaginatedResult<MyTaskListItem>> {
    const params = new PaginationParams(command.query.page, command.query.limit);
    const query = { ...command.query, page: params.page, limit: params.limit };
    const [tasks, total] = await Promise.all([
      this.taskRepository.listTasksByOwner(command.ownerId, query),
      this.taskRepository.countTasksByOwner(command.ownerId, query),
    ]);
    const ownedTasks = tasks.filter(
      (task) =>
        task.ownerId === command.ownerId &&
        (query.status === undefined || task.status === query.status),
    );
    const data = await Promise.all(
      ownedTasks.map(async (task) => ({
        ...task,
        responseCount: await this.taskResponseRepository.countResponsesByTask(task.id),
      })),
    );
    return new PaginatedResult(data, total, params);
  }
}
