export interface CreatePaymentDealInput {
  readonly id: string;
  readonly userId: string;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly taskId?: string | null;
  readonly proposalId?: string | null;
  readonly customerId?: string | null;
  readonly performerId?: string | null;
  readonly beneficiaryId?: string | null;
  readonly heldAt?: string | null;
  readonly releasedAt?: string | null;
  readonly failureReason?: string | null;
  readonly createdAt?: string;
}
