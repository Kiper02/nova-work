export interface CloseTaskCommand {
  readonly taskId: string;
  readonly ownerId: string;
  readonly correlationId: string;
}
