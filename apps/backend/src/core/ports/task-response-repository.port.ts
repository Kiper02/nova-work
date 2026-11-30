import type { UnitOfWorkContext } from './unit-of-work.port.types.js';
import type {
  ListMyResponsesQuery,
  ListTaskResponsesQuery,
  ResponseStatusFilter,
  TaskResponseRecord,
} from './task-response-repository.port.types.js';

export abstract class ITaskResponseRepositoryPort {
  abstract saveResponse(
    context: UnitOfWorkContext,
    response: TaskResponseRecord,
  ): Promise<TaskResponseRecord>;
  abstract findResponseById(id: string): Promise<TaskResponseRecord | null>;
  abstract findResponseByTaskAndPerformer(
    taskId: string,
    performerId: string,
  ): Promise<TaskResponseRecord | null>;
  abstract listResponsesByTask(
    taskId: string,
    query: ListTaskResponsesQuery,
  ): Promise<readonly TaskResponseRecord[]>;
  abstract countResponsesByTask(taskId: string, status?: ResponseStatusFilter): Promise<number>;
  abstract listResponsesByPerformer(
    performerId: string,
    query: ListMyResponsesQuery,
  ): Promise<readonly TaskResponseRecord[]>;
  abstract countResponsesByPerformer(
    performerId: string,
    status?: ResponseStatusFilter,
  ): Promise<number>;
}
