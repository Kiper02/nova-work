import type { PaymentDeal } from '../../../Core/Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { PaymentDealOrmRow } from '../Entities/Payment/PaymentDealSchema.js';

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
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}

export function paymentDealFromRow(row: PaymentDealOrmRow): PaymentDeal {
  return {
    id: row.id,
    userId: row.userId,
    nominalAccountId: row.nominalAccountId,
    amountMinor: row.amountMinor,
    currency: row.currency,
    platformFeeMinor: row.platformFeeMinor,
    netPayoutMinor: row.netPayoutMinor,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
