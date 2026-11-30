export interface RejectTaskResponseCommand {
  readonly responseId: string;
  readonly ownerId: string;
  readonly correlationId: string;
}
