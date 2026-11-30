export interface PaymentDealStatusEventInput {
  readonly id: string;
  readonly dealId: string;
  readonly actorId: string | null;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly reason: string | null;
  readonly occurredAt: string;
}
