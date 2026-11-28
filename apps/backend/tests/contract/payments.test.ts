import { describe, expect, it } from 'vitest';
import type { AppContext } from '../../src/Modules/AppContext.js';
import { CacheKeyRegistry } from '../../src/Core/Domain/Shared/Services/CacheKeyRegistry.js';
import { RedisLikeCacheAdapter } from '../../src/Infrastructure/Cache/RedisCacheAdapter.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import { GlobalExceptionFilter } from '../../src/Presentation/Http/Filters/GlobalExceptionFilter.js';
import { LocalizationService } from '../../src/Presentation/Http/Filters/LocalizationService.js';
import { PostCommitDispatcher } from '../../src/Infrastructure/Persistence/PostCommitDispatcher.js';
import type { HttpRequestLike, RouteResult } from '../../src/Presentation/Http/RouteRegistry.js';
import { RouteRegistry } from '../../src/Presentation/Http/RouteRegistry.js';
import { LoggerService } from '../../src/Infrastructure/Logging/LoggerService.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../../src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import { RedisLikeSessionStore } from '../../src/Infrastructure/Session/RedisSessionStore.js';
import { BeneficiaryVerificationStatuses } from '../../src/Core/Domain/PaymentDeal/Enums/PaymentStatus.js';
import { transitionBeneficiary } from '../../src/Core/Domain/Beneficiary/Entities/Beneficiary.js';
import {
  registerPaymentsModule,
  type PaymentsModuleRegistration,
} from '../../src/Modules/PaymentsModule.js';

const USER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function request(
  method: string,
  url: string,
  body: unknown = undefined,
  headers: Readonly<Record<string, string>> = {},
): HttpRequestLike {
  return { method, url, body, headers, cookies: {} };
}

function createHarness(): {
  context: AppContext;
  registration: PaymentsModuleRegistration;
  filter: GlobalExceptionFilter;
} {
  const config = loadConfiguration({});
  const routes = new RouteRegistry();
  const localization = new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE });
  const dispatcher = new PostCommitDispatcher();
  const logger = new LoggerService();
  const context: AppContext = {
    config,
    routes,
    logger,
    localization,
    dispatcher,
    unitOfWork: new TypeOrmLikeUnitOfWorkAdapter(dispatcher),
    sessionStore: new RedisLikeSessionStore(),
  };
  const registration = registerPaymentsModule(context, {
    cache: new RedisLikeCacheAdapter(new CacheKeyRegistry()),
    sessionResolver: async () => ({
      sessionId: 'raw-session-must-not-leak',
      userId: USER_ID,
      expiresAt: '2099-01-01T00:00:00.000Z',
      createdAt: '2026-11-28T00:00:00.000Z',
      lastActivityAt: '2026-11-28T00:00:00.000Z',
      ip: '127.0.0.1',
      userAgent: 'test',
      clientType: 'WEB',
      locale: 'EN',
    }),
  });
  return { context, registration, filter: new GlobalExceptionFilter(localization, 'EN') };
}

async function invoke(
  context: AppContext,
  method: string,
  path: string,
  req: HttpRequestLike,
): Promise<RouteResult> {
  const handler = context.routes.match(method, path);
  if (handler === null) {
    throw new Error(`No handler for ${method} ${path}`);
  }
  return handler(req);
}

function failure(filter: GlobalExceptionFilter, error: unknown) {
  return filter.handle(error, { headers: {}, correlationId: 'contract-correlation' });
}

describe('payments HTTP contract', () => {
  it('registers all payment routes including dynamic deal paths', () => {
    const { context, registration } = createHarness();
    expect(context.routes.has('POST', '/api/v1/payments/beneficiaries')).toBe(true);
    expect(context.routes.has('GET', '/api/v1/payments/beneficiaries')).toBe(true);
    expect(context.routes.has('POST', '/api/v1/payments/deals')).toBe(true);
    expect(
      context.routes.match(
        'POST',
        '/api/v1/payments/deals/11111111-1111-4111-8111-111111111111/hold',
      ),
    ).not.toBeNull();
    expect(
      context.routes.match('GET', '/api/v1/payments/deals/11111111-1111-4111-8111-111111111111'),
    ).not.toBeNull();
    registration.dispose();
  });

  it('runs the lifecycle and never exposes provider or session details', async () => {
    const { context, registration, filter } = createHarness();
    const rawRequisites = {
      fullName: 'Contract User',
      taxId: '1234567890',
      accountNumber: '9999888877776666',
      bankName: 'Mock Bank',
    };
    const createdBeneficiary = await invoke(
      context,
      'POST',
      '/api/v1/payments/beneficiaries',
      request(
        'POST',
        '/api/v1/payments/beneficiaries',
        {
          subjectType: 'INDIVIDUAL',
          requisites: rawRequisites,
          providerExternalId: 'contract-provider-ref',
        },
        { 'x-correlation-id': 'contract-correlation' },
      ),
    );
    expect(createdBeneficiary.status).toBe(201);
    expect(JSON.stringify(createdBeneficiary.body)).not.toContain(rawRequisites.accountNumber);
    expect(JSON.stringify(createdBeneficiary.body)).toContain('****6666');

    const beneficiary = await registration.registry.findById(
      (createdBeneficiary.body as { readonly id: string }).id,
    );
    expect(beneficiary).not.toBeNull();
    const verified = transitionBeneficiary(
      beneficiary as NonNullable<typeof beneficiary>,
      BeneficiaryVerificationStatuses.VERIFIED,
    );
    await context.unitOfWork.run((unit) => registration.registry.save(unit, verified));

    const beneficiaryList = await invoke(
      context,
      'GET',
      '/api/v1/payments/beneficiaries',
      request('GET', '/api/v1/payments/beneficiaries'),
    );
    expect(beneficiaryList.status).toBe(200);

    const dealResult = await invoke(
      context,
      'POST',
      '/api/v1/payments/deals',
      request('POST', '/api/v1/payments/deals', {
        beneficiaryId: verified.id,
        amountMinor: 10_000,
        currency: 'USD',
        platformFeeMinor: 500,
      }),
    );
    expect(dealResult.status).toBe(201);
    const dealId = (dealResult.body as { readonly id: string }).id;
    expect(dealResult.body).toMatchObject({ status: 'CREATED', netPayoutMinor: 9_500 });

    const missingKey = request('POST', `/api/v1/payments/deals/${dealId}/hold`, {});
    try {
      await invoke(context, 'POST', `/api/v1/payments/deals/${dealId}/hold`, missingKey);
      throw new Error('Expected idempotency failure');
    } catch (error) {
      const response = failure(filter, error);
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('SYSTEM.VALIDATION_FAILED');
      expect(response.body.message.length).toBeGreaterThan(0);
    }

    const holdPath = `/api/v1/payments/deals/${dealId}/hold`;
    const holdRequest = () =>
      request('POST', holdPath, { note: 'contract' }, { 'Idempotency-Key': 'contract-hold-01' });
    const held = await invoke(context, 'POST', holdPath, holdRequest());
    expect(held.body).toMatchObject({ status: 'HELD' });
    const replay = await invoke(context, 'POST', holdPath, holdRequest());
    expect(replay.body).toEqual(held.body);

    const splitPath = `/api/v1/payments/deals/${dealId}/split`;
    const split = await invoke(
      context,
      'POST',
      splitPath,
      request(
        'POST',
        splitPath,
        { splits: [{ beneficiaryId: verified.id, amountMinor: 9_500 }] },
        { 'idempotency-key': 'contract-split-01' },
      ),
    );
    expect(split.body).toMatchObject({ status: 'SPLIT' });

    const payoutPath = `/api/v1/payments/deals/${dealId}/payout`;
    const payout = await invoke(
      context,
      'POST',
      payoutPath,
      request('POST', payoutPath, {}, { 'idempotency-key': 'contract-payout-01' }),
    );
    expect(payout.body).toMatchObject({ status: 'PAID' });

    const statusPath = `/api/v1/payments/deals/${dealId}`;
    const status = await invoke(context, 'GET', statusPath, request('GET', statusPath));
    expect(status.body).toMatchObject({ status: 'PAID' });
    expect(JSON.stringify(status.body)).not.toContain('raw-session-must-not-leak');
    registration.dispose();
  });

  it('returns the localized envelope with only the server message', async () => {
    const { context, registration, filter } = createHarness();
    const path = '/api/v1/payments/beneficiaries';
    try {
      await invoke(
        context,
        'POST',
        path,
        request(
          'POST',
          path,
          { subjectType: 'INDIVIDUAL', requisites: {} },
          {
            'accept-language': 'ru',
          },
        ),
      );
      throw new Error('Expected validation failure');
    } catch (error) {
      const response = failure(filter, error);
      expect(response.body.code).toBe('PAYMENTS.INVALID_REQUISITES');
      expect(response.body.correlationId).toBe('contract-correlation');
      expect(response.body.message).not.toContain('accountNumber');
      expect(response.body.context).toEqual({ field: 'requisites' });
    }
    registration.dispose();
  });

  it('maps idempotency conflicts to a 409 response', async () => {
    const { context, registration, filter } = createHarness();
    const beneficiary = await invoke(
      context,
      'POST',
      '/api/v1/payments/beneficiaries',
      request('POST', '/api/v1/payments/beneficiaries', {
        subjectType: 'INDIVIDUAL',
        requisites: {
          fullName: 'Conflict User',
          taxId: '1234567890',
          accountNumber: '1111222233334444',
          bankName: 'Mock Bank',
        },
        providerExternalId: 'conflict-provider-ref',
      }),
    );
    const beneficiaryId = (beneficiary.body as { readonly id: string }).id;
    const deal = await invoke(
      context,
      'POST',
      '/api/v1/payments/deals',
      request('POST', '/api/v1/payments/deals', {
        beneficiaryId,
        amountMinor: 5_000,
        currency: 'USD',
        platformFeeMinor: 0,
      }),
    );
    const dealId = (deal.body as { readonly id: string }).id;
    const path = `/api/v1/payments/deals/${dealId}/hold`;
    await invoke(
      context,
      'POST',
      path,
      request('POST', path, { version: 1 }, { 'idempotency-key': 'conflict-hold-key' }),
    );
    try {
      await invoke(
        context,
        'POST',
        path,
        request('POST', path, { version: 2 }, { 'idempotency-key': 'conflict-hold-key' }),
      );
      throw new Error('Expected conflict');
    } catch (error) {
      const response = failure(filter, error);
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('PAYMENTS.IDEMPOTENCY_CONFLICT');
    }
    registration.dispose();
  });
});
