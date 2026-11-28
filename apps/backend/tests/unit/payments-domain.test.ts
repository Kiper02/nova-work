import { describe, expect, it } from 'vitest';
import { PaymentDomainError } from '../../src/Core/Domain/PaymentDeal/Exceptions/PaymentError.js';
import {
  calculateNetPayout,
  createMoney,
} from '../../src/Core/Domain/PaymentDeal/ValueObjects/Money.js';
import {
  canTransitionBeneficiaryStatus,
  canTransitionDealStatus,
  BeneficiaryVerificationStatuses,
  DealStatuses,
} from '../../src/Core/Domain/PaymentDeal/Enums/PaymentStatus.js';
import {
  createBeneficiary,
  transitionBeneficiary,
} from '../../src/Core/Domain/Beneficiary/Entities/Beneficiary.js';
import {
  assertDealOwner,
  createPaymentDeal,
  transitionDeal,
} from '../../src/Core/Domain/PaymentDeal/Entities/PaymentDeal.js';
import {
  createDealSplit,
  sumSplitAmounts,
} from '../../src/Core/Domain/PaymentDeal/Entities/DealSplit.js';
import {
  createPaymentOperation,
  type GatewayOperationResult,
} from '../../src/Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import { paymentOperationRecordedEvent } from '../../src/Core/Domain/PaymentDeal/Events/PaymentEvents.js';

const DEAL_INPUT = {
  id: '11111111-1111-4111-8111-111111111111',
  userId: '22222222-2222-4222-8222-222222222222',
  nominalAccountId: 'nominal:user-1',
  amountMinor: 10_000,
  currency: 'USD',
  platformFeeMinor: 500,
} as const;

describe('payments domain', () => {
  it('derives the net payout from integer minor units', () => {
    const money = createMoney(DEAL_INPUT);
    expect(money.netPayoutMinor).toBe(9_500);
    expect(calculateNetPayout(1_001, 1)).toBe(1_000);
  });

  it.each([
    { amountMinor: 0, currency: 'USD', platformFeeMinor: 0 },
    { amountMinor: -1, currency: 'USD', platformFeeMinor: 0 },
    { amountMinor: 10.5, currency: 'USD', platformFeeMinor: 0 },
    { amountMinor: 1_000, currency: 'usd', platformFeeMinor: 0 },
    { amountMinor: 1_000, currency: 'US', platformFeeMinor: 0 },
    { amountMinor: 1_000, currency: 'USD', platformFeeMinor: -1 },
    { amountMinor: 1_000, currency: 'USD', platformFeeMinor: 1_000 },
  ])('rejects invalid money %o', (input) => {
    expect(() => createMoney(input)).toThrowError(PaymentDomainError);
    try {
      createMoney(input);
    } catch (error) {
      expect(error).toMatchObject({ code: 'PAYMENTS.INVALID_AMOUNT', category: 'DOMAIN' });
    }
  });

  it('follows the deal lifecycle and refuses invalid transitions', () => {
    const created = createPaymentDeal(DEAL_INPUT);
    expect(created.status).toBe(DealStatuses.CREATED);
    expect(created.netPayoutMinor).toBe(9_500);

    const held = transitionDeal(created, DealStatuses.HELD);
    const split = transitionDeal(held, DealStatuses.SPLIT);
    const paid = transitionDeal(split, DealStatuses.PAID);
    expect([held.status, split.status, paid.status]).toEqual(['HELD', 'SPLIT', 'PAID']);

    expect(() => transitionDeal(created, DealStatuses.PAID)).toThrowError(PaymentDomainError);
    expect(() => transitionDeal(paid, DealStatuses.PAID)).toThrowError(PaymentDomainError);
    expect(canTransitionDealStatus(DealStatuses.CANCELLED, DealStatuses.HELD)).toBe(false);
  });

  it('enforces deal ownership', () => {
    const deal = createPaymentDeal(DEAL_INPUT);
    expect(() => assertDealOwner(deal, 'other-user')).toThrowError(PaymentDomainError);
  });

  it('follows beneficiary verification transitions', () => {
    const beneficiary = createBeneficiary({
      id: '33333333-3333-4333-8333-333333333333',
      userId: DEAL_INPUT.userId,
      subjectType: 'INDIVIDUAL',
      requisites: { fullName: 'Test User', accountNumber: '1234' },
      providerExternalId: null,
    });
    expect(beneficiary.verificationStatus).toBe(BeneficiaryVerificationStatuses.PENDING);
    const verified = transitionBeneficiary(beneficiary, BeneficiaryVerificationStatuses.VERIFIED);
    expect(() =>
      transitionBeneficiary(verified, BeneficiaryVerificationStatuses.REJECTED),
    ).toThrowError(PaymentDomainError);
    expect(
      canTransitionBeneficiaryStatus(
        BeneficiaryVerificationStatuses.REJECTED,
        BeneficiaryVerificationStatuses.PENDING,
      ),
    ).toBe(true);
  });

  it('validates split totals', () => {
    const deal = createPaymentDeal(DEAL_INPUT);
    const first = createDealSplit({
      id: '44444444-4444-4444-8444-444444444444',
      dealId: deal.id,
      beneficiaryId: '55555555-5555-4555-8555-555555555555',
      amountMinor: 4_000,
    });
    const second = createDealSplit({
      id: '66666666-6666-4666-8666-666666666666',
      dealId: deal.id,
      beneficiaryId: '77777777-7777-4777-8777-777777777777',
      amountMinor: 5_500,
    });
    expect(first.status).toBe('PENDING');
    expect(sumSplitAmounts([first, second])).toBe(deal.netPayoutMinor);
  });

  it('records operations and redacts event payloads', () => {
    const result: GatewayOperationResult = {
      reference: 'mock-hold-1',
      status: 'HELD',
      occurredAt: '2026-11-28T00:00:00.000Z',
    };
    const operation = createPaymentOperation({
      operationKey: 'hold-key-1',
      dealId: DEAL_INPUT.id,
      type: 'HOLD',
      payloadHash: 'hash',
      result,
      createdAt: result.occurredAt,
    });
    expect(operation.result).toEqual(result);

    const event = paymentOperationRecordedEvent(
      operation.operationKey,
      operation.dealId,
      DEAL_INPUT.userId,
      'correlation-1',
    );
    expect(event.eventType).toBe('payment.operation.recorded');
    expect(event.payload).toEqual({
      userId: DEAL_INPUT.userId,
      dealId: DEAL_INPUT.id,
      operationKey: 'hold-key-1',
    });
  });
});
