export interface CancelTaskCommand {
  readonly taskId: string;
  readonly ownerId: string;
  readonly correlationId: string;
}
