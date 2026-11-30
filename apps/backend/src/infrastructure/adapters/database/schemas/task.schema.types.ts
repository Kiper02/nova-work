import type { TaskCategory, TaskCurrency, TaskStatus } from '@shared/constants/index.js';

export interface TaskOrmRow {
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
}
