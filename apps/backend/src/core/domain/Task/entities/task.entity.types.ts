import type { TaskCategory, TaskCurrency, TaskStatus } from '@shared/constants/index.js';

export interface TaskInput {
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
  readonly reviewSubmittedAt?: string | null | undefined;
  readonly completedAt?: string | null | undefined;
  readonly cancelledAt?: string | null | undefined;
  readonly selectedProposalId?: string | null | undefined;
  readonly selectedPerformerId?: string | null | undefined;
  readonly escrowDealId?: string | null | undefined;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateTaskInput {
  readonly id: string;
  readonly ownerId: string;
  readonly title: string;
  readonly description: string;
  readonly category: TaskCategory;
  readonly budgetMinor: number;
  readonly deadlineAt: string;
  readonly now: string;
}

export interface UpdateTaskInput {
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  readonly category?: TaskCategory | undefined;
  readonly budgetMinor?: number | undefined;
  readonly deadlineAt?: string | undefined;
  readonly now: string;
}
