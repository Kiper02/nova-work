export interface AcceptCompletionCommand {
  readonly agreementId: string;
  readonly userId: string;
  readonly correlationId: string;
}
