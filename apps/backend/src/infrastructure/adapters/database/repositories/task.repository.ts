import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { ITaskRepositoryPort } from '../../../../core/ports/task-repository.port.js';
import type {
  ListMyTasksQuery,
  ListOpenTasksQuery,
  TaskRecord,
  TaskStatusEventRecord,
} from '../../../../core/ports/task-repository.port.types.js';
import type { IUnitOfWork } from '../../../../core/ports/unit-of-work.port.js';
import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import { TaskStatusEventRowMapper } from '../mappers/task-status-event.mapper.js';
import { TaskRowMapper } from '../mappers/task.mapper.js';
import type { TaskStatusEventOrmRow } from '../schemas/task-status-event.schema.types.js';
import type { TaskOrmRow } from '../schemas/task.schema.types.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';

function nowUtc(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function statusEventKey(row: Pick<TaskStatusEventOrmRow, 'taskId' | 'id'>): string {
  return `${row.taskId}:${row.id}`;
}

function paginate<T>(
  rows: readonly T[],
  query: { readonly page: number; readonly limit: number },
): readonly T[] {
  const start = (query.page - 1) * query.limit;
  return rows.slice(start, start + query.limit);
}

function matchesOpenTaskQuery(row: TaskOrmRow, query: ListOpenTasksQuery, now: string): boolean {
  if (row.status !== 'OPEN' || row.deadlineAt <= now) {
    return false;
  }
  if (query.keyword !== undefined) {
    const keyword = query.keyword.toLowerCase();
    if (
      !row.title.toLowerCase().includes(keyword) &&
      !row.description.toLowerCase().includes(keyword)
    ) {
      return false;
    }
  }
  if (query.category !== undefined && row.category !== query.category) {
    return false;
  }
  if (query.minBudgetMinor !== undefined && row.budgetMinor < query.minBudgetMinor) {
    return false;
  }
  if (query.maxBudgetMinor !== undefined && row.budgetMinor > query.maxBudgetMinor) {
    return false;
  }
  if (query.deadlineBefore !== undefined && row.deadlineAt > query.deadlineBefore) {
    return false;
  }
  return true;
}

function matchesOwnerQuery(row: TaskOrmRow, ownerId: string, query: ListMyTasksQuery): boolean {
  return row.ownerId === ownerId && (query.status === undefined || row.status === query.status);
}

export class TypeOrmLikeTaskRepository implements ITaskRepositoryPort {
  private readonly tasks = new Map<string, TaskOrmRow>();
  private readonly statusEvents = new Map<string, TaskStatusEventOrmRow>();

  constructor(
    rows: readonly TaskOrmRow[] = [],
    statusEventRows: readonly TaskStatusEventOrmRow[] = [],
    readonly unitOfWork?: IUnitOfWork,
    readonly dispatcher?: EventDispatcherPort,
  ) {
    for (const row of rows) {
      this.tasks.set(row.id, row);
    }
    for (const row of statusEventRows) {
      this.statusEvents.set(statusEventKey(row), row);
    }
  }

  async saveTask(context: UnitOfWorkContext, task: TaskRecord): Promise<TaskRecord> {
    const row = TaskRowMapper.taskToRow(task);
    stageMapWrite(context, this.tasks, row.id, row);
    return task;
  }

  async findTaskById(id: string): Promise<TaskRecord | null> {
    const row = this.tasks.get(id);
    return row === undefined ? null : TaskRowMapper.taskFromRow(row);
  }

  async listOpenTasks(query: ListOpenTasksQuery): Promise<readonly TaskRecord[]> {
    const now = nowUtc();
    const rows = [...this.tasks.values()]
      .filter((row) => matchesOpenTaskQuery(row, query, now))
      .sort(
        (left, right) =>
          left.deadlineAt.localeCompare(right.deadlineAt) || left.id.localeCompare(right.id),
      )
      .map((row) => TaskRowMapper.taskFromRow(row));
    return paginate(rows, query);
  }

  async countOpenTasks(query: ListOpenTasksQuery): Promise<number> {
    const now = nowUtc();
    return [...this.tasks.values()].filter((row) => matchesOpenTaskQuery(row, query, now)).length;
  }

  async listTasksByOwner(ownerId: string, query: ListMyTasksQuery): Promise<readonly TaskRecord[]> {
    const rows = [...this.tasks.values()]
      .filter((row) => matchesOwnerQuery(row, ownerId, query))
      .sort(
        (left, right) =>
          right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
      )
      .map((row) => TaskRowMapper.taskFromRow(row));
    return paginate(rows, query);
  }

  async countTasksByOwner(ownerId: string, query: ListMyTasksQuery): Promise<number> {
    return [...this.tasks.values()].filter((row) => matchesOwnerQuery(row, ownerId, query)).length;
  }

  async saveStatusEvent(
    context: UnitOfWorkContext,
    event: TaskStatusEventRecord,
  ): Promise<TaskStatusEventRecord> {
    const row = TaskStatusEventRowMapper.taskStatusEventToRow(event);
    stageMapWrite(context, this.statusEvents, statusEventKey(row), row);
    return event;
  }

  async listStatusEvents(taskId: string): Promise<readonly TaskStatusEventRecord[]> {
    return [...this.statusEvents.values()]
      .filter((row) => row.taskId === taskId)
      .sort(
        (left, right) =>
          left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id),
      )
      .map(TaskStatusEventRowMapper.taskStatusEventFromRow);
  }
}
