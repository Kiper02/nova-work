import { beforeEach, describe, expect, it } from 'vitest';
import type { CachePort } from '../../src/core/ports/cache.port.js';
import type { CacheEntry } from '../../src/core/ports/cache.port.types.js';
import { CacheKeyRegistry } from '../../src/core/domain/Shared/services/cache-key-registry.js';
import type { JsonValue } from '../../src/core/domain/Shared/exceptions/error-code.js';
import type { DomainEvent } from '../../src/core/domain/Shared/events/domain-event.js';
import { PostCommitDispatcher } from '../../src/infrastructure/adapters/database/dispatchers/post-commit-dispatcher.js';
import type { LogEvent } from '../../src/core/domain/Shared/events/log-event.js';
import { LoggerService } from '../../src/infrastructure/adapters/logging/logger.service.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/infrastructure/adapters/database/unit-of-work/type-orm-like-unit-of-work.adapter.js';
import { PaymentCacheInvalidationSubscriber } from '../../src/core/domain/Payment/services/payment-cache-invalidation.js';
import { PaymentIdempotencyService } from '../../src/core/domain/Payment/services/payment-idempotency.js';
import { CreateDealUseCase } from '../../src/core/use-cases/payment/create-deal.use-case.js';
import { HoldDealUseCase } from '../../src/core/use-cases/payment/hold-deal.use-case.js';
import { SplitDealUseCase } from '../../src/core/use-cases/payment/split-deal.use-case.js';
import { PayoutDealUseCase } from '../../src/core/use-cases/payment/payout-deal.use-case.js';
import type { GatewayOperationResult } from '../../src/core/domain/Payment/entities/payment-operation.entity.types.js';
import { BeneficiaryVerificationStatuses } from '../../src/core/domain/Payment/enums/payment-status.js';
import { Beneficiary } from '../../src/core/domain/Payment/entities/beneficiary.entity.js';
import { TypeOrmLikeBeneficiaryRepository } from '../../src/infrastructure/adapters/database/repositories/beneficiary.repository.js';
import { InMemoryPaymentRepository } from '../../src/infrastructure/adapters/database/repositories/in-memory-payment.repository.js';
import { MockPaymentGatewayAdapter } from '../../src/infrastructure/adapters/payment/payment-gateway.adapter.js';
import { createTestApp } from '../support/test-app.factory.js';

const USER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

class RecordingCache implements CachePort {
  readonly sets: CacheEntry[] = [];
  readonly deletes: string[] = [];
  private readonly values = new Map<string, JsonValue>();

  async get(key: string): Promise<JsonValue | null> {
    return this.values.get(key) ?? null;
  }

  async set(entry: CacheEntry): Promise<void> {
    this.sets.push(entry);
    this.values.set(entry.key, entry.value);
  }

  async delete(key: string): Promise<boolean> {
    this.deletes.push(key);
    return this.values.delete(key);
  }
}

class FailingGateway extends MockPaymentGatewayAdapter {
  override async hold(): Promise<GatewayOperationResult> {
    throw new Error('gateway-unavailable');
  }
}

function createHarness(gateway = 'mock') {
  const dispatched: DomainEvent[] = [];
  const dispatcher = new PostCommitDispatcher();
  dispatcher.subscribe((event) => dispatched.push(event));
  const unitOfWork = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
  const logs: LogEvent[] = [];
  const logger = new LoggerService();
  logger.subscribe({ name: 'test', onLog: (event) => logs.push(event) });
  const registry = new TypeOrmLikeBeneficiaryRepository();
  const repository = new InMemoryPaymentRepository();
  const cache = new RecordingCache();
  const cacheRegistry = new CacheKeyRegistry();
  const cacheInvalidation = new PaymentCacheInvalidationSubscriber(cache, cacheRegistry);
  dispatcher.subscribe((event) => {
    cacheInvalidation.onEvent(event);
  });
  const gatewayAdapter =
    gateway === 'failing' ? new FailingGateway(logger) : new MockPaymentGatewayAdapter(logger);
  const idempotency = new PaymentIdempotencyService(repository);
  return {
    dispatched,
    logs,
    unitOfWork,
    registry,
    repository,
    cache,
    cacheRegistry,
    createDeal: new CreateDealUseCase(unitOfWork, registry, repository),
    hold: new HoldDealUseCase(unitOfWork, repository, gatewayAdapter, idempotency),
    split: new SplitDealUseCase(unitOfWork, registry, repository, gatewayAdapter, idempotency),
    payout: new PayoutDealUseCase(unitOfWork, repository, gatewayAdapter, idempotency),
  };
}

async function seedVerified(harness: ReturnType<typeof createHarness>): Promise<string> {
  const beneficiary = new Beneficiary({
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    userId: USER_ID,
    subjectType: 'INDIVIDUAL',
    verificationStatus: BeneficiaryVerificationStatuses.VERIFIED,
    requisites: { fullName: 'Integration User', accountNumber: '1234', bankName: 'Mock Bank' },
    providerExternalId: 'integration-provider-ref',
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  });
  await harness.unitOfWork.run((context) => harness.registry.save(context, beneficiary));
  return beneficiary.id;
}

describe('payments transaction and cache boundaries', () => {
  beforeEach(() => {
    expect(new CacheKeyRegistry().isAllowed('cache:reference:beneficiaries:user-1')).toBe(true);
  });

  it('rolls back staged writes and dispatches no event after a gateway failure', async () => {
    const harness = createHarness('failing');
    const beneficiaryId = await seedVerified(harness);
    const deal = await harness.createDeal.execute({
      userId: USER_ID,
      beneficiaryId,
      amountMinor: 1_000,
      currency: 'USD',
      platformFeeMinor: 100,
      correlationId: 'integration-1',
    });

    harness.dispatched.length = 0;
    harness.cache.deletes.length = 0;
    await expect(
      harness.hold.execute({
        userId: USER_ID,
        dealId: deal.id,
        idempotencyKey: 'integration-hold-key',
        correlationId: 'integration-1',
        payload: {},
      }),
    ).rejects.toThrow('gateway-unavailable');

    expect((await harness.repository.findDealById(deal.id))?.status).toBe('CREATED');
    expect(await harness.repository.listOperationsByDeal(deal.id)).toEqual([]);
    expect(harness.dispatched).toEqual([]);
    expect(harness.cache.deletes).toEqual([]);
    expect(await harness.cache.get('cache:deal:status')).toBeNull();
  });

  it('dispatches committed events and writes no payment cache entries', async () => {
    const harness = createHarness();
    const beneficiaryId = await seedVerified(harness);
    const deal = await harness.createDeal.execute({
      userId: USER_ID,
      beneficiaryId,
      amountMinor: 1_000,
      currency: 'USD',
      platformFeeMinor: 100,
      correlationId: 'integration-2',
    });
    harness.dispatched.length = 0;
    harness.cache.deletes.length = 0;

    await harness.hold.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'integration-hold-key-2',
      correlationId: 'integration-2',
      payload: {},
    });
    expect(
      harness.dispatched.some((event) => event.eventType === 'payment.operation.recorded'),
    ).toBe(true);
    expect(harness.cache.deletes.length).toBeGreaterThan(0);
    for (const key of harness.cache.deletes) {
      expect(harness.cacheRegistry.isAllowed(key)).toBe(true);
    }

    await harness.split.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'integration-split-key-2',
      correlationId: 'integration-2',
      splits: [{ beneficiaryId, amountMinor: 900 }],
      payload: {},
    });
    await harness.payout.execute({
      userId: USER_ID,
      dealId: deal.id,
      idempotencyKey: 'integration-payout-key-2',
      correlationId: 'integration-2',
      payload: {},
    });

    expect((await harness.repository.findDealById(deal.id))?.status).toBe('PAID');
    expect(harness.cache.sets).toEqual([]);
    for (const key of harness.cache.deletes) {
      expect(key).not.toContain('deal');
      expect(key).not.toContain('status');
      expect(key).not.toContain('money');
      expect(key).not.toContain('split');
    }
  });

  it('exposes beneficiary and deal status through the HTTP app', async () => {
    const app = await createTestApp();
    try {
      const registered = await app.request('/api/v1/auth/register', {
        method: 'POST',
        body: { email: 'tx@example.com', password: 'correct-horse-battery' },
      });
      expect(registered.status).toBe(201);
      const login = await app.request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'tx@example.com', password: 'correct-horse-battery', clientType: 'MOBILE' },
      });
      expect(login.status).toBe(200);
      const sessionId = String((login.body as { session: { id: string } }).session.id);
      const beneficiary = await app.request('/api/v1/payments/beneficiaries', {
        method: 'POST',
        headers: { 'x-session-id': sessionId },
        body: {
          subjectType: 'INDIVIDUAL',
          requisites: {
            fullName: 'Transaction User',
            taxId: '1234567890',
            accountNumber: '1111222233334444',
            bankName: 'Mock Bank',
          },
        },
      });
      expect(beneficiary.status).toBe(201);
      const beneficiaryId = (beneficiary.body as { id: string }).id;
      const deal = await app.request('/api/v1/payments/deals', {
        method: 'POST',
        headers: { 'x-session-id': sessionId },
        body: { beneficiaryId, amountMinor: 2_000, currency: 'USD', platformFeeMinor: 200 },
      });
      expect(deal.status).toBe(201);
      const dealId = (deal.body as { id: string }).id;
      const status = await app.request(`/api/v1/payments/deals/${dealId}`, {
        headers: { 'x-session-id': sessionId },
      });
      expect(status.status).toBe(200);
      expect(status.body).toMatchObject({ status: 'CREATED', netPayoutMinor: 1_800 });
    } finally {
      await app.close();
    }
  });
});
