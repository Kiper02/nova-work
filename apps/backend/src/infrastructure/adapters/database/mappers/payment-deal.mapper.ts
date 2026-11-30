import { PaymentDeal } from '../../../../core/domain/Payment/entities/payment-deal.entity.js';
import type { PaymentDealOrmRow } from '../schemas/payment-deal.schema.types.js';

export function paymentDealToRow(deal: PaymentDeal): PaymentDealOrmRow {
  return {
    id: deal.id,
    userId: deal.userId,
    nominalAccountId: deal.nominalAccountId,
    amountMinor: deal.amountMinor,
    currency: deal.currency,
    platformFeeMinor: deal.platformFeeMinor,
    netPayoutMinor: deal.netPayoutMinor,
    status: deal.status,
    taskId: deal.taskId,
    proposalId: deal.proposalId,
    customerId: deal.customerId,
    performerId: deal.performerId,
    beneficiaryId: deal.beneficiaryId,
    heldAt: deal.heldAt,
    releasedAt: deal.releasedAt,
    failureReason: deal.failureReason,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}

export function paymentDealFromRow(row: PaymentDealOrmRow): PaymentDeal {
  return new PaymentDeal({
    id: row.id,
    userId: row.userId,
    nominalAccountId: row.nominalAccountId,
    amountMinor: row.amountMinor,
    currency: row.currency,
    platformFeeMinor: row.platformFeeMinor,
    netPayoutMinor: row.netPayoutMinor,
    status: row.status,
    taskId: row.taskId,
    proposalId: row.proposalId,
    customerId: row.customerId,
    performerId: row.performerId,
    beneficiaryId: row.beneficiaryId,
    heldAt: row.heldAt,
    releasedAt: row.releasedAt,
    failureReason: row.failureReason,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
