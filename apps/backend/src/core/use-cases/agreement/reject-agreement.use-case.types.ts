export interface RejectAgreementCommand {
  readonly agreementId: string;
  readonly userId: string;
  readonly reason: string;
  readonly correlationId: string;
}
