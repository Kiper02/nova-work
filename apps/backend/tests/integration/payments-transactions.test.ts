import { beforeEach, describe, expect, it } from 'vitest';
import type { CacheEntry, CachePort } from '../../src/Core/Ports/CachePort.js';
import { CacheKeyRegistry } from '../../src/Core/Domain/Shared/Services/CacheKeyRegistry.js';
import type { JsonValue } from '../../src/Core/Domain/Shared/Enums/ErrorCode.js';
import type { DomainEvent } from '../../src/Core/Domain/Shared/Events/DomainEvent.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import type { LogEvent } from '../../src/Core/Domain/Shared/Events/LogEvent.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { PaymentCacheInvalidationSubscriber } from '../../src/Core/Domain/PaymentDeal/Observers/PaymentCacheInvalidationSubscriber.js';
import { PaymentIdempotencyService } from '../../src/Core/Domain/PaymentDeal/Services/PaymentIdempotencyService.js';
import { CreateDealUseCase } from '../../src/Core/UseCases/PaymentDeal/CreateDealUseCase.js';
import { HoldDealUseCase } from '../../src/Core/UseCases/PaymentDeal/HoldDealUseCase.js';
import { SplitDealUseCase } from '../../src/Core/UseCases/PaymentDeal/SplitDealUseCase.js';
import { PayoutDealUseCase } from '../../src/Core/UseCases/PaymentDeal/PayoutDealUseCase.js';
import type { GatewayOperationResult } from '../../src/Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import { BeneficiaryVerificationStatuses } from '../../src/Core/Domain/PaymentDeal/Enums/PaymentStatus.js';
import { TypeOrmLikeBeneficiaryRepository } from '../../src/Infrastructure/Persistence/Repositories/BeneficiaryRepository.js';
import { InMemoryPaymentRepository } from '../../src/Infrastructure/Persistence/Repositories/InMemoryPaymentRepository.js';
import { MockPaymentGatewayAdapter } from '../../src/Infrastructure/Gateways/MockPaymentGatewayAdapter.js';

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
  const beneficiary = {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    userId: USER_ID,
    subjectType: 'INDIVIDUAL' as const,
    verificationStatus: BeneficiaryVerificationStatuses.VERIFIED,
    requisites: { fullName: 'Integration User', accountNumber: '1234', bankName: 'Mock Bank' },
    providerExternalId: 'integration-provider-ref',
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };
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
});
