import { describe, expect, it } from 'vitest';
import {
  beneficiaryFromRow,
  beneficiaryToRow,
} from '../../src/Infrastructure/Persistence/Mappers/BeneficiaryMapper.js';
import type { BeneficiaryOrmRow } from '../../src/Infrastructure/Persistence/Entities/Payment/BeneficiarySchema.js';
import {
  paymentDealFromRow,
  paymentDealToRow,
} from '../../src/Infrastructure/Persistence/Mappers/PaymentDealMapper.js';
import type { PaymentDealOrmRow } from '../../src/Infrastructure/Persistence/Entities/Payment/PaymentDealSchema.js';
import {
  dealSplitFromRow,
  dealSplitToRow,
} from '../../src/Infrastructure/Persistence/Mappers/DealSplitMapper.js';
import type { DealSplitOrmRow } from '../../src/Infrastructure/Persistence/Entities/Payment/DealSplitSchema.js';
import {
  paymentOperationFromRow,
  paymentOperationToRow,
} from '../../src/Infrastructure/Persistence/Mappers/PaymentOperationMapper.js';
import type { PaymentOperationOrmRow } from '../../src/Infrastructure/Persistence/Entities/Payment/PaymentOperationSchema.js';

const beneficiaryRow: BeneficiaryOrmRow = {
  id: '11111111-1111-4111-8111-111111111111',
  userId: '22222222-2222-4222-8222-222222222222',
  subjectType: 'LEGAL_ENTITY',
  verificationStatus: 'VERIFIED',
  requisitesJson: JSON.stringify({
    legalName: 'Nova LLC',
    taxId: '1234567890',
    registrationNumber: 'REG-1',
    accountNumber: '1234567890',
    bankName: 'Mock Bank',
  }),
  providerExternalId: 'mock-ext-1',
  createdAt: '2026-11-28T00:00:00.000Z',
  updatedAt: '2026-11-28T01:00:00.000Z',
};

const dealRow: PaymentDealOrmRow = {
  id: '33333333-3333-4333-8333-333333333333',
  userId: beneficiaryRow.userId,
  nominalAccountId: 'nominal:user-1',
  amountMinor: 10_000,
  currency: 'USD',
  platformFeeMinor: 500,
  netPayoutMinor: 9_500,
  status: 'HELD',
  createdAt: '2026-11-28T00:00:00.000Z',
  updatedAt: '2026-11-28T01:00:00.000Z',
};

const splitRow: DealSplitOrmRow = {
  id: '44444444-4444-4444-8444-444444444444',
  dealId: dealRow.id,
  beneficiaryId: beneficiaryRow.id,
  amountMinor: 9_500,
  status: 'PENDING',
};

const operationRow: PaymentOperationOrmRow = {
  operationKey: 'hold-key-1',
  dealId: dealRow.id,
  type: 'HOLD',
  payloadHash: 'hash-1',
  resultJson: JSON.stringify({
    reference: 'mock-hold-1',
    status: 'HELD',
    occurredAt: '2026-11-28T00:00:00.000Z',
  }),
  createdAt: '2026-11-28T00:00:00.000Z',
};

describe('payment TypeORM-like mappers', () => {
  it('round-trips every beneficiary field', () => {
    expect(beneficiaryToRow(beneficiaryFromRow(beneficiaryRow))).toEqual(beneficiaryRow);
    expect(beneficiaryFromRow(beneficiaryToRow(beneficiaryFromRow(beneficiaryRow)))).toEqual(
      beneficiaryFromRow(beneficiaryRow),
    );
  });

  it('round-trips every deal field without deriving values', () => {
    expect(paymentDealToRow(paymentDealFromRow(dealRow))).toEqual(dealRow);
  });

  it('round-trips every split field', () => {
    expect(dealSplitToRow(dealSplitFromRow(splitRow))).toEqual(splitRow);
  });

  it('round-trips every operation field including the replay result', () => {
    expect(paymentOperationToRow(paymentOperationFromRow(operationRow))).toEqual(operationRow);
    expect(paymentOperationFromRow(operationRow).result.reference).toBe('mock-hold-1');
  });
});
