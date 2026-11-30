import type { TaskResponseStatus } from '@shared/constants/index.js';

export interface TaskResponseOrmRow {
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
}
