export interface PublishTaskCommand {
  readonly taskId: string;
  readonly ownerId: string;
  readonly correlationId: string;
}
