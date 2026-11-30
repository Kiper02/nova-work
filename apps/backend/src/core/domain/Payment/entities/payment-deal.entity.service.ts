import type { CreatePaymentDealInput } from './payment-deal.entity.types.js';
import type { DealStatus } from '../enums/payment-status.js';
import { createMoney } from '../value-objects/money.js';
import { PaymentDeal } from './payment-deal.entity.js';

export class PaymentDealEntityService {
  static createPaymentDeal(input: CreatePaymentDealInput): PaymentDeal {
    const money = createMoney({
      amountMinor: input.amountMinor,
      currency: input.currency,
      platformFeeMinor: input.platformFeeMinor,
    });
    return new PaymentDeal({
      id: input.id,
      userId: input.userId,
      nominalAccountId: input.nominalAccountId,
      ...money,
      taskId: input.taskId ?? null,
      proposalId: input.proposalId ?? null,
      customerId: input.customerId ?? input.userId,
      performerId: input.performerId ?? null,
      beneficiaryId: input.beneficiaryId ?? null,
      heldAt: input.heldAt ?? null,
      releasedAt: input.releasedAt ?? null,
      failureReason: input.failureReason ?? null,
      ...(input.createdAt === undefined ? {} : { createdAt: input.createdAt }),
    });
  }

  static transitionDeal(

    deal: PaymentDeal,
    to: DealStatus,
    updatedAt: string = new Date().toISOString(),
  ): PaymentDeal {
    return deal.transition(to, updatedAt);
  }

  static assertDealOwner(deal: PaymentDeal, userId: string): void {
    deal.assertOwnedBy(userId);
  }
}
