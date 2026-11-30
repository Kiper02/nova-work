export interface TaskStatusEventOrmRow {
  readonly id: string;
  readonly taskId: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly actorId: string;
  readonly reason: string | null;
  readonly occurredAt: string;
}
