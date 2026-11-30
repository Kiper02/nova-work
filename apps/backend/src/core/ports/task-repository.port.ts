import type { UnitOfWorkContext } from './unit-of-work.port.types.js';
import type {
  ListMyTasksQuery,
  ListOpenTasksQuery,
  TaskRecord,
  TaskStatusEventRecord,
} from './task-repository.port.types.js';

export abstract class ITaskRepositoryPort {
  abstract saveTask(context: UnitOfWorkContext, task: TaskRecord): Promise<TaskRecord>;
  abstract findTaskById(id: string): Promise<TaskRecord | null>;
  abstract listOpenTasks(query: ListOpenTasksQuery): Promise<readonly TaskRecord[]>;
  abstract countOpenTasks(query: ListOpenTasksQuery): Promise<number>;
  abstract listTasksByOwner(
    ownerId: string,
    query: ListMyTasksQuery,
  ): Promise<readonly TaskRecord[]>;
  abstract countTasksByOwner(ownerId: string, query: ListMyTasksQuery): Promise<number>;
  abstract saveStatusEvent(
    context: UnitOfWorkContext,
    event: TaskStatusEventRecord,
  ): Promise<TaskStatusEventRecord>;
  abstract listStatusEvents(taskId: string): Promise<readonly TaskStatusEventRecord[]>;
}
