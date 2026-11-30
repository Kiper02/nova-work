import type { TaskCategory, TaskCurrency, TaskStatus } from '@shared/constants/index.js';
import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import { TaskStatuses } from '../enums/task-status.constants.js';
import { TaskStatusPolicy } from '../enums/task-status.policy.js';
import type { TaskInput } from './task.entity.types.js';

export type { CreateTaskInput, TaskInput, UpdateTaskInput } from './task.entity.types.js';

export class Task {
  readonly id: string;
  readonly ownerId: string;
  readonly title: string;
  readonly description: string;
  readonly category: TaskCategory;
  readonly budgetMinor: number;
  readonly currency: TaskCurrency;
  readonly deadlineAt: string;
  readonly status: TaskStatus;
  readonly publishedAt: string | null;
  readonly reviewSubmittedAt: string | null;
  readonly completedAt: string | null;
  readonly cancelledAt: string | null;
  readonly selectedProposalId: string | null;
  readonly selectedPerformerId: string | null;
  readonly escrowDealId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(input: TaskInput) {
    this.id = input.id;
    this.ownerId = input.ownerId;
    this.title = input.title;
    this.description = input.description;
    this.category = input.category;
    this.budgetMinor = input.budgetMinor;
    this.currency = input.currency;
    this.deadlineAt = input.deadlineAt;
    this.status = input.status;
    this.publishedAt = input.publishedAt;
    this.reviewSubmittedAt = input.reviewSubmittedAt ?? null;
    this.completedAt = input.completedAt ?? null;
    this.cancelledAt = input.cancelledAt ?? null;
    this.selectedProposalId = input.selectedProposalId ?? null;
    this.selectedPerformerId = input.selectedPerformerId ?? null;
    this.escrowDealId = input.escrowDealId ?? null;
    this.createdAt = input.createdAt;
    this.updatedAt = input.updatedAt;
  }

  assertOwnedBy(userId: string): void {
    if (this.ownerId !== userId) {
      throw new ApplicationError('TASKS.FORBIDDEN', { field: 'ownerId', taskId: this.id });
    }
  }

  isVisibleTo(userId: string): boolean {
    return this.status !== TaskStatuses.DRAFT || this.ownerId === userId;
  }

  publish(now: string): Task {
    this.assertNotTerminal();
    if (this.status !== TaskStatuses.DRAFT) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
    return new Task({
      ...this.toRecord(),
      status: TaskStatuses.OPEN,
      publishedAt: now,
      updatedAt: now,
    });
  }

  close(now: string): Task {
    if (this.status !== TaskStatuses.OPEN) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
    return new Task({ ...this.toRecord(), status: TaskStatuses.CLOSED, updatedAt: now });
  }

  cancel(now: string): Task {
    if (this.status !== TaskStatuses.DRAFT && this.status !== TaskStatuses.OPEN) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
    return new Task({
      ...this.toRecord(),
      status: TaskStatuses.CANCELLED,
      cancelledAt: now,
      updatedAt: now,
    });
  }

  startWork(
    selectedProposalId: string,
    selectedPerformerId: string,
    escrowDealId: string,
    now: string,
  ): Task {
    if (this.status !== TaskStatuses.OPEN) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
    return new Task({
      ...this.toRecord(),
      status: TaskStatuses.IN_PROGRESS,
      selectedProposalId,
      selectedPerformerId,
      escrowDealId,
      updatedAt: now,
    });
  }

  submitForReview(performerId: string, now: string): Task {
    if (this.status !== TaskStatuses.IN_PROGRESS) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
    if (this.selectedPerformerId !== performerId) {
      throw new ApplicationError('TASKS.FORBIDDEN', { field: 'selectedPerformerId', taskId: this.id });
    }
    return new Task({
      ...this.toRecord(),
      status: TaskStatuses.REVIEW,
      reviewSubmittedAt: now,
      updatedAt: now,
    });
  }

  complete(now: string): Task {
    if (this.status !== TaskStatuses.REVIEW) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
    return new Task({
      ...this.toRecord(),
      status: TaskStatuses.COMPLETED,
      completedAt: now,
      updatedAt: now,
    });
  }

  assertCanBeEdited(): void {
    if (!TaskStatusPolicy.canBeEdited(this.status) || TaskStatusPolicy.isTerminal(this.status)) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
  }

  assertNotTerminal(): void {
    if (TaskStatusPolicy.isTerminal(this.status)) {
      throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: this.status });
    }
  }

  toRecord(): TaskInput {
    return {
      id: this.id,
      ownerId: this.ownerId,
      title: this.title,
      description: this.description,
      category: this.category,
      budgetMinor: this.budgetMinor,
      currency: this.currency,
      deadlineAt: this.deadlineAt,
      status: this.status,
      publishedAt: this.publishedAt,
      reviewSubmittedAt: this.reviewSubmittedAt,
      completedAt: this.completedAt,
      cancelledAt: this.cancelledAt,
      selectedProposalId: this.selectedProposalId,
      selectedPerformerId: this.selectedPerformerId,
      escrowDealId: this.escrowDealId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
