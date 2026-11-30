export interface ConfirmAgreementCommand {
  readonly agreementId: string;
  readonly userId: string;
  readonly correlationId: string;
}
