import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type {
  ListMyResponsesCommand,
  MyTaskResponseListItem,
} from './list-my-responses.use-case.types.js';

export type {
  ListMyResponsesCommand,
  MyTaskResponseListItem,
} from './list-my-responses.use-case.types.js';

export class ListMyResponsesUseCase {
  constructor(
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: ListMyResponsesCommand): Promise<PaginatedResult<MyTaskResponseListItem>> {
    const params = new PaginationParams(command.query.page, command.query.limit);
    const query = { ...command.query, page: params.page, limit: params.limit };
    const [responses, total] = await Promise.all([
      this.taskResponseRepository.listResponsesByPerformer(command.performerId, query),
      this.taskResponseRepository.countResponsesByPerformer(command.performerId, query.status),
    ]);
    const ownedResponses = responses.filter(
      (response) =>
        response.performerId === command.performerId &&
        (query.status === undefined || response.status === query.status),
    );
    const data = await Promise.all(
      ownedResponses.map(async (response) => {
        const task = await this.taskRepository.findTaskById(response.taskId);
        return { ...response, taskTitle: task?.title ?? '' };
      }),
    );
    return new PaginatedResult(data, total, params);
  }
}
