export interface CreateAgreementFromResponseCommand {
  readonly responseId: string;
  readonly customerId: string;
  readonly correlationId: string;
}
