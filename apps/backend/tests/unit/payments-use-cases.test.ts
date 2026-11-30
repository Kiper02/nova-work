import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type { DomainEvent } from '../../src/core/domain/Shared/events/domain-event.js';
import { PostCommitDispatcher } from '../../src/infrastructure/adapters/database/dispatchers/post-commit-dispatcher.js';
import type { LogEvent } from '../../src/core/domain/Shared/events/log-event.js';
import { LoggerService } from '../../src/infrastructure/adapters/logging/logger.service.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/infrastructure/adapters/database/unit-of-work/type-orm-like-unit-of-work.adapter.js';
import type { BeneficiarySubjectType } from '../../src/core/domain/Payment/enums/payment-status.js';
import { BeneficiaryEntityService } from '../../src/core/domain/Payment/entities/beneficiary.entity.service.js';
import type { Beneficiary } from '../../src/core/domain/Payment/entities/beneficiary.entity.js';
import { BeneficiaryVerificationStatuses } from '../../src/core/domain/Payment/enums/payment-status.js';
import { TypeOrmLikeBeneficiaryRepository } from '../../src/infrastructure/adapters/database/repositories/beneficiary.repository.js';
import { InMemoryPaymentRepository } from '../../src/infrastructure/adapters/database/repositories/in-memory-payment.repository.js';
import { MockPaymentGatewayAdapter } from '../../src/infrastructure/adapters/payment/payment-gateway.adapter.js';
import { PaymentIdempotencyService } from '../../src/core/domain/Payment/services/payment-idempotency.js';
import { RegisterBeneficiaryUseCase } from '../../src/core/use-cases/payment/register-beneficiary.use-case.js';
import { CreateDealUseCase } from '../../src/core/use-cases/payment/create-deal.use-case.js';
import { HoldDealUseCase } from '../../src/core/use-cases/payment/hold-deal.use-case.js';
import { SplitDealUseCase } from '../../src/core/use-cases/payment/split-deal.use-case.js';
import { PayoutDealUseCase } from '../../src/core/use-cases/payment/payout-deal.use-case.js';
import { GetDealStatusUseCase } from '../../src/core/use-cases/payment/get-deal.use-case.js';

const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const FIXED_TIME = '2026-11-28T12:00:00.000Z';

function requisitesFor(subjectType: BeneficiarySubjectType): Record<string, string> {
  const common = {
    taxId: '1234567890',
    accountNumber: '12345678901234567890',
    bankName: 'Mock Bank',
  };
  if (subjectType === 'INDIVIDUAL') {
    return { ...common, fullName: 'Individual One' };
  }
  if (subjectType === 'SELF_EMPLOYED') {
    return { ...common, fullName: 'Self Employed One', registrationNumber: 'SE-1' };
  }
  return { ...common, legalName: 'Legal One', registrationNumber: 'LE-1' };
}

function createHarness() {
  const events: DomainEvent[] = [];
  const dispatcher = new PostCommitDispatcher();
  dispatcher.subscribe((event) => events.push(event));
  const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
  const logs: LogEvent[] = [];
  const logger = new LoggerService();
  logger.subscribe({ name: 'test', onLog: (event) => logs.push(event) });

  const registry = new TypeOrmLikeBeneficiaryRepository();
  const repository = new InMemoryPaymentRepository();
  const gateway = new MockPaymentGatewayAdapter(logger, () => FIXED_TIME);
  const idempotency = new PaymentIdempotencyService(repository);

  return {
    events,
    logs,
    unitOfWork,
    registry,
    repository,
    gateway,
    register: new RegisterBeneficiaryUseCase(unitOfWork, registry, gateway),
    createDeal: new CreateDealUseCase(unitOfWork, registry, repository),
    hold: new HoldDealUseCase(unitOfWork, repository, gateway, idempotency),
    split: new SplitDealUseCase(unitOfWork, registry, repository, gateway, idempotency),
    payout: new PayoutDealUseCase(unitOfWork, repository, gateway, idempotency),
    status: new GetDealStatusUseCase(repository),
  };
}

async function seedVerifiedBeneficiary(
  harness: ReturnType<typeof createHarness>,
  providerExternalId: string,
): Promise<Beneficiary> {
  const beneficiary = await harness.register.execute({
    userId: USER_ID,
    subjectType: 'INDIVIDUAL',
    requisites: requisitesFor('INDIVIDUAL'),
    providerExternalId,
    correlationId: 'correlation-1',
  });
  const verified = BeneficiaryEntityService.transitionBeneficiary(beneficiary, BeneficiaryVerificationStatuses.VERIFIED);
  await harness.unitOfWork.run((context) => harness.registry.save(context, verified));
  return verified;
}

describe('payment use cases', () => {
  it('runs the full mock lifecycle with deterministic replay', async () => {
    const harness = createHarness();
    const subjectTypes: readonly BeneficiarySubjectType[] = [
      'INDIVIDUAL',
      'SELF_EMPLOYED',
      'SOLE_PROPRIETOR',
      'LEGAL_ENTITY',
    ];
    for (const [index, subjectType] of subjectTypes.entries()) {
      const beneficiary = await harness.register.execute({
        userId: USER_ID,
        subjectType,
        requisites: requisitesFor(subjectType),
        providerExternalId: `provider-ref-${index}`,
        correlationId: 'correlation-1',
      });
      expect(beneficiary.subjectType).toBe(subjectType);
      expect(beneficiary.verificationStatus).toBe('PENDING');
    }
    const verified = await seedVerifiedBeneficiary(harness, 'provider-ref-verified');

    const deal = await harness.createDeal.execute({
      userId: USER_ID,
      beneficiaryId: verified.id,
      amountMinor: 10_000,
      currency: 'USD',
      platformFeeMinor: 500,
      correlationId: 'correlation-1',
    });
    expect(deal.status).toBe('CREATED');
    expect(deal.netPayoutMinor).toBe(9_500);

    const held = await harness.hold.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'hold-key-0001',
      correlationId: 'correlation-1',
      payload: { body: null },
    });
    expect(held.status).toBe('HELD');
    const logCountAfterHold = harness.logs.length;
    const replayed = await harness.hold.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'hold-key-0001',
      correlationId: 'correlation-1',
      payload: { body: null },
    });
    expect(replayed.status).toBe('HELD');
    expect(harness.logs).toHaveLength(logCountAfterHold);
    expect(await harness.repository.listOperationsByDeal(deal.id)).toHaveLength(1);

    const gatewayReplay = await harness.gateway.hold(held, 'hold-key-0001', 'correlation-1');
    expect(gatewayReplay.reference).toBe(
      (await harness.repository.findOperation(deal.id, 'hold-key-0001'))?.result.reference,
    );
    expect(harness.logs).toHaveLength(logCountAfterHold + 1);

    const splits = await harness.split.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'split-key-0001',
      correlationId: 'correlation-1',
      splits: [{ beneficiaryId: verified.id, amountMinor: 9_500 }],
      payload: { body: { splits: [{ amountMinor: 9_500 }] } },
    });
    expect(splits).toHaveLength(1);
    expect(splits[0]?.amountMinor).toBe(9_500);

    const paid = await harness.payout.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'payout-key-0001',
      correlationId: 'correlation-1',
      payload: { body: null },
    });
    expect(paid.status).toBe('PAID');
    const finalView = await harness.status.execute({ userId: USER_ID, dealId: deal.id });
    expect(finalView.deal.status).toBe('PAID');
    expect(finalView.splits[0]?.status).toBe('PAID');

    expect(harness.logs.length).toBeGreaterThan(0);
    for (const log of harness.logs) {
      expect(log.eventType).toBe('payment.gateway.operation');
      expect(JSON.stringify(log.payload)).not.toContain('requisites');
      expect(JSON.stringify(log.payload)).not.toContain('sessionId');
      expect(JSON.stringify(log.payload)).not.toContain('12345678901234567890');
    }
    expect(harness.events.some((event) => event.eventType === 'payment.deal.created')).toBe(true);
    expect(harness.events.some((event) => event.eventType === 'payment.operation.recorded')).toBe(
      true,
    );
  });

  it('rejects a reused key with a different payload', async () => {
    const harness = createHarness();
    const beneficiary = await seedVerifiedBeneficiary(harness, 'provider-ref-2');
    const deal = await harness.createDeal.execute({
      userId: USER_ID,
      beneficiaryId: beneficiary.id,
      amountMinor: 2_000,
      currency: 'EUR',
      platformFeeMinor: 0,
      correlationId: 'correlation-2',
    });
    await harness.hold.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'hold-key-0002',
      correlationId: 'correlation-2',
      payload: { body: { version: 1 } },
    });
    await expect(
      harness.hold.execute({
        userId: USER_ID,
        dealId: deal.id,
        idempotencyKey: 'hold-key-0002',
        correlationId: 'correlation-2',
        payload: { body: { version: 2 } },
      }),
    ).rejects.toMatchObject({ code: 'PAYMENTS.IDEMPOTENCY_CONFLICT' });
  });

  it('rejects invalid requisites, duplicate external ids and invalid money', async () => {
    const harness = createHarness();
    await expect(
      harness.register.execute({
        userId: USER_ID,
        subjectType: 'INDIVIDUAL',
        requisites: { fullName: 'No account' },
        correlationId: 'correlation-3',
      }),
    ).rejects.toMatchObject({ code: 'PAYMENTS.INVALID_REQUISITES' });

    await harness.register.execute({
      userId: USER_ID,
      subjectType: 'INDIVIDUAL',
      requisites: requisitesFor('INDIVIDUAL'),
      providerExternalId: 'duplicate-ref',
      correlationId: 'correlation-3',
    });
    await expect(
      harness.register.execute({
        userId: USER_ID,
        subjectType: 'INDIVIDUAL',
        requisites: requisitesFor('INDIVIDUAL'),
        providerExternalId: 'duplicate-ref',
        correlationId: 'correlation-3',
      }),
    ).rejects.toMatchObject({ code: 'PAYMENTS.DUPLICATE_EXTERNAL_ID' });

    const beneficiary = await harness.registry.findById(randomUUID());
    expect(beneficiary).toBeNull();
    await expect(
      harness.createDeal.execute({
        userId: USER_ID,
        beneficiaryId: 'missing-beneficiary',
        amountMinor: 1_000,
        currency: 'USD',
        platformFeeMinor: 2_000,
        correlationId: 'correlation-3',
      }),
    ).rejects.toMatchObject({ code: 'PAYMENTS.INVALID_DEAL_STATE' });
  });

  it('requires verified beneficiaries and matching split totals', async () => {
    const harness = createHarness();
    const unverified = await harness.register.execute({
      userId: USER_ID,
      subjectType: 'INDIVIDUAL',
      requisites: requisitesFor('INDIVIDUAL'),
      providerExternalId: 'provider-ref-4',
      correlationId: 'correlation-4',
    });
    const deal = await harness.createDeal.execute({
      userId: USER_ID,
      beneficiaryId: unverified.id,
      amountMinor: 1_000,
      currency: 'USD',
      platformFeeMinor: 100,
      correlationId: 'correlation-4',
    });
    await harness.hold.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'hold-key-0004',
      correlationId: 'correlation-4',
      payload: {},
    });
    await expect(
      harness.split.execute({
        userId: USER_ID,
        dealId: deal.id,
        idempotencyKey: 'split-key-0004',
        correlationId: 'correlation-4',
        splits: [{ beneficiaryId: unverified.id, amountMinor: 900 }],
        payload: {},
      }),
    ).rejects.toMatchObject({ code: 'PAYMENTS.BENEFICIARY_NOT_VERIFIED' });

    const verified = await seedVerifiedBeneficiary(harness, 'provider-ref-5');
    await expect(
      harness.split.execute({
        userId: USER_ID,
        dealId: deal.id,
        idempotencyKey: 'split-key-0005',
        correlationId: 'correlation-4',
        splits: [{ beneficiaryId: verified.id, amountMinor: 100 }],
        payload: {},
      }),
    ).rejects.toMatchObject({ code: 'PAYMENTS.INVALID_AMOUNT' });
  });
});
