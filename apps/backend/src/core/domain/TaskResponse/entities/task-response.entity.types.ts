import type { TaskResponseStatus } from '@shared/constants/index.js';

export interface TaskResponseInput {
  readonly id: string;
  readonly taskId: string;
  readonly performerId: string;
  readonly proposedPriceMinor: number;
  readonly proposedCompletionAt: string;
  readonly message: string;
  readonly status: TaskResponseStatus;
  readonly submittedAt: string;
  readonly updatedAt: string;
  readonly decidedAt?: string | null | undefined;
}

export interface CreateTaskResponseInput {
  readonly id: string;
  readonly taskId: string;
  readonly performerId: string;
  readonly proposedPriceMinor: number;
  readonly proposedCompletionAt: string;
  readonly message: string;
  readonly now: string;
}

export interface UpdateTaskResponseInput {
  readonly proposedPriceMinor?: number | undefined;
  readonly proposedCompletionAt?: string | undefined;
  readonly message?: string | undefined;
  readonly now: string;
}
