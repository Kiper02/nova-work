export interface CreateDealInput {
  readonly userId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly correlationId: string;
}
