import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { ITaskResponseRepositoryPort } from '../../../../core/ports/task-response-repository.port.js';
import type {
  ListMyResponsesQuery,
  ListTaskResponsesQuery,
  ResponseStatusFilter,
  TaskResponseRecord,
} from '../../../../core/ports/task-response-repository.port.types.js';
import type { IUnitOfWork } from '../../../../core/ports/unit-of-work.port.js';
import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import { TaskResponseRowMapper } from '../mappers/task-response.mapper.js';
import type { TaskResponseOrmRow } from '../schemas/task-response.schema.types.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';

function paginate<T>(
  rows: readonly T[],
  query: { readonly page: number; readonly limit: number },
): readonly T[] {
  const start = (query.page - 1) * query.limit;
  return rows.slice(start, start + query.limit);
}

function matchesStatus(row: TaskResponseOrmRow, status: ResponseStatusFilter): boolean {
  return status === undefined || row.status === status;
}

export class TypeOrmLikeTaskResponseRepository implements ITaskResponseRepositoryPort {
  private readonly responses = new Map<string, TaskResponseOrmRow>();

  constructor(
    rows: readonly TaskResponseOrmRow[] = [],
    readonly unitOfWork?: IUnitOfWork,
    readonly dispatcher?: EventDispatcherPort,
  ) {
    for (const row of rows) {
      this.responses.set(row.id, row);
    }
  }

  async saveResponse(
    context: UnitOfWorkContext,
    response: TaskResponseRecord,
  ): Promise<TaskResponseRecord> {
    const row = TaskResponseRowMapper.taskResponseToRow(response);
    stageMapWrite(context, this.responses, row.id, row);
    return response;
  }

  async findResponseById(id: string): Promise<TaskResponseRecord | null> {
    const row = this.responses.get(id);
    return row === undefined ? null : TaskResponseRowMapper.taskResponseFromRow(row);
  }

  async findResponseByTaskAndPerformer(
    taskId: string,
    performerId: string,
  ): Promise<TaskResponseRecord | null> {
    for (const row of this.responses.values()) {
      if (row.taskId === taskId && row.performerId === performerId) {
        return TaskResponseRowMapper.taskResponseFromRow(row);
      }
    }
    return null;
  }

  async listResponsesByTask(
    taskId: string,
    query: ListTaskResponsesQuery,
  ): Promise<readonly TaskResponseRecord[]> {
    const rows = [...this.responses.values()]
      .filter((row) => row.taskId === taskId && matchesStatus(row, query.status))
      .sort(
        (left, right) =>
          right.submittedAt.localeCompare(left.submittedAt) || left.id.localeCompare(right.id),
      )
      .map(TaskResponseRowMapper.taskResponseFromRow);
    return paginate(rows, query);
  }

  async countResponsesByTask(taskId: string, status?: ResponseStatusFilter): Promise<number> {
    return [...this.responses.values()].filter(
      (row) => row.taskId === taskId && matchesStatus(row, status),
    ).length;
  }

  async listResponsesByPerformer(
    performerId: string,
    query: ListMyResponsesQuery,
  ): Promise<readonly TaskResponseRecord[]> {
    const rows = [...this.responses.values()]
      .filter((row) => row.performerId === performerId && matchesStatus(row, query.status))
      .sort(
        (left, right) =>
          right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
      )
      .map(TaskResponseRowMapper.taskResponseFromRow);
    return paginate(rows, query);
  }

  async countResponsesByPerformer(
    performerId: string,
    status?: ResponseStatusFilter,
  ): Promise<number> {
    return [...this.responses.values()].filter(
      (row) => row.performerId === performerId && matchesStatus(row, status),
    ).length;
  }
}
