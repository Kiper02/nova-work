import type { TaskResponseStatus } from '@shared/constants/index.js';
import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import { TaskResponseStatuses } from '../enums/task-response-status.constants.js';
import { TaskResponseStatusPolicy } from '../enums/task-response-status.policy.js';
import type { TaskResponseInput, UpdateTaskResponseInput } from './task-response.entity.types.js';

export type {
  CreateTaskResponseInput,
  TaskResponseInput,
  UpdateTaskResponseInput,
} from './task-response.entity.types.js';

export class TaskResponse {
  readonly id: string;
  readonly taskId: string;
  readonly performerId: string;
  readonly proposedPriceMinor: number;
  readonly proposedCompletionAt: string;
  readonly message: string;
  readonly status: TaskResponseStatus;
  readonly submittedAt: string;
  readonly updatedAt: string;
  readonly decidedAt: string | null;

  constructor(input: TaskResponseInput) {
    this.id = input.id;
    this.taskId = input.taskId;
    this.performerId = input.performerId;
    this.proposedPriceMinor = input.proposedPriceMinor;
    this.proposedCompletionAt = input.proposedCompletionAt;
    this.message = input.message;
    this.status = input.status;
    this.submittedAt = input.submittedAt;
    this.updatedAt = input.updatedAt;
    this.decidedAt = input.decidedAt ?? null;
  }

  assertOwnedBy(userId: string): void {
    if (this.performerId !== userId) {
      throw new ApplicationError('RESPONSES.FORBIDDEN', {
        field: 'performerId',
        responseId: this.id,
      });
    }
  }

  isActive(): boolean {
    return TaskResponseStatusPolicy.isActive(this.status);
  }

  assertActive(): void {
    if (!this.isActive()) {
      throw new ApplicationError('RESPONSES.INVALID_STATE', {
        field: 'status',
        status: this.status,
        responseId: this.id,
      });
    }
  }

  applyUpdate(input: Omit<UpdateTaskResponseInput, 'now'>, now: string): TaskResponse {
    this.assertActive();
    return new TaskResponse({
      ...this.toRecord(),
      proposedPriceMinor: input.proposedPriceMinor ?? this.proposedPriceMinor,
      proposedCompletionAt: input.proposedCompletionAt ?? this.proposedCompletionAt,
      message: input.message ?? this.message,
      status: TaskResponseStatuses.UPDATED,
      updatedAt: now,
    });
  }

  withdraw(now: string): TaskResponse {
    this.assertActive();
    return new TaskResponse({
      ...this.toRecord(),
      status: TaskResponseStatuses.WITHDRAWN,
      updatedAt: now,
    });
  }

  reject(now: string): TaskResponse {
    this.assertActive();
    return new TaskResponse({
      ...this.toRecord(),
      status: TaskResponseStatuses.REJECTED,
      decidedAt: now,
      updatedAt: now,
    });
  }

  accept(now: string): TaskResponse {
    this.assertActive();
    return new TaskResponse({
      ...this.toRecord(),
      status: TaskResponseStatuses.ACCEPTED,
      decidedAt: now,
      updatedAt: now,
    });
  }

  toRecord(): TaskResponseInput {
    return {
      id: this.id,
      taskId: this.taskId,
      performerId: this.performerId,
      proposedPriceMinor: this.proposedPriceMinor,
      proposedCompletionAt: this.proposedCompletionAt,
      message: this.message,
      status: this.status,
      submittedAt: this.submittedAt,
      updatedAt: this.updatedAt,
      decidedAt: this.decidedAt,
    };
  }
}
