import type { PaymentDealStatusEventInput } from './payment-deal-status-event.entity.types.js';

export class PaymentDealStatusEvent {
  readonly id: string;
  readonly dealId: string;
  readonly actorId: string | null;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly reason: string | null;
  readonly occurredAt: string;
  constructor(input: PaymentDealStatusEventInput) {
    this.id = input.id;
    this.dealId = input.dealId;
    this.actorId = input.actorId;
    this.fromStatus = input.fromStatus;
    this.toStatus = input.toStatus;
    this.reason = input.reason;
    this.occurredAt = input.occurredAt;
  }
}
