import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, runtimeOf, type TestApp } from '../support/test-app.factory.js';
import { BeneficiaryVerificationStatuses } from '../../src/core/domain/Payment/enums/payment-status.js';
import { BeneficiaryEntityService } from '../../src/core/domain/Payment/entities/beneficiary.entity.service.js';

interface PaginationMetaView {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface BeneficiaryEnvelope {
  data: Array<{ id: string }>;
  meta: PaginationMetaView;
}

function objectOf(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('expected object response');
  }
  return value as Record<string, unknown>;
}

function beneficiaryEnvelopeOf(value: unknown): BeneficiaryEnvelope {
  const body = objectOf(value);
  if (!Array.isArray(body.data)) {
    throw new Error('expected paginated beneficiary response');
  }
  return body as unknown as BeneficiaryEnvelope;
}

async function mobileSession(app: TestApp, email: string): Promise<string> {
  const registered = await app.request('/api/v1/auth/register', {
    method: 'POST',
    body: { email, password: 'correct-horse-battery' },
  });
  expect(registered.status).toBe(201);
  const login = await app.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password: 'correct-horse-battery', clientType: 'MOBILE' },
  });
  expect(login.status).toBe(200);
  return String(objectOf(objectOf(login.body).session).id);
}

async function createBeneficiary(
  app: TestApp,
  sessionId: string,
  externalId: string,
  accountNumber = '9999888877776666',
): Promise<string> {
  const response = await app.request('/api/v1/payments/beneficiaries', {
    method: 'POST',
    headers: { 'x-session-id': sessionId, 'x-correlation-id': 'contract-correlation' },
    body: {
      subjectType: 'INDIVIDUAL',
      requisites: {
        fullName: 'Contract User',
        taxId: '1234567890',
        accountNumber,
        bankName: 'Mock Bank',
      },
      providerExternalId: externalId,
    },
  });
  expect(response.status).toBe(201);
  return String(objectOf(response.body).id);
}

async function listBeneficiaries(
  app: TestApp,
  sessionId: string,
  query = '',
): Promise<BeneficiaryEnvelope> {
  const response = await app.request(`/api/v1/payments/beneficiaries${query}`, {
    headers: { 'x-session-id': sessionId },
  });
  expect(response.status).toBe(200);
  return beneficiaryEnvelopeOf(response.body);
}

async function verifyBeneficiary(app: TestApp, beneficiaryId: string): Promise<void> {
  const runtime = runtimeOf(app.app);
  const beneficiary = await runtime.payments!.registry.findById(beneficiaryId);
  if (beneficiary === null) {
    throw new Error('beneficiary missing');
  }
  const verified = BeneficiaryEntityService.transitionBeneficiary(beneficiary, BeneficiaryVerificationStatuses.VERIFIED);
  await runtime.unitOfWork!.run((unit) => runtime.payments!.registry.save(unit, verified));
}

async function createDeal(
  app: TestApp,
  sessionId: string,
  beneficiaryId: string,
  amountMinor = 10_000,
): Promise<string> {
  const response = await app.request('/api/v1/payments/deals', {
    method: 'POST',
    headers: { 'x-session-id': sessionId, 'x-correlation-id': 'contract-correlation' },
    body: {
      beneficiaryId,
      amountMinor,
      currency: 'USD',
      platformFeeMinor: 500,
    },
  });
  expect(response.status).toBe(201);
  return String(objectOf(response.body).id);
}

describe('payments HTTP contract', () => {
  let app: TestApp;
  let sessionId: string;

  beforeEach(async () => {
    app = await createTestApp();
    sessionId = await mobileSession(app, 'payments@example.com');
  });

  afterEach(async () => {
    await app.close();
  });

  it('runs the lifecycle and never exposes provider or session details', async () => {
    const accountNumber = '9999888877776666';
    const beneficiaryId = await createBeneficiary(
      app,
      sessionId,
      'contract-provider-ref',
      accountNumber,
    );
    const created = await app.request('/api/v1/payments/beneficiaries', {
      headers: { 'x-session-id': sessionId },
    });
    expect(created.status).toBe(200);
    const createdEnvelope = beneficiaryEnvelopeOf(created.body);
    expect(createdEnvelope.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    });
    expect(createdEnvelope.data).toHaveLength(1);
    expect(JSON.stringify(created.body)).not.toContain(accountNumber);
    expect(JSON.stringify(created.body)).toContain('****6666');

    await verifyBeneficiary(app, beneficiaryId);
    const dealId = await createDeal(app, sessionId, beneficiaryId);
    const createdDeal = await app.request(`/api/v1/payments/deals/${dealId}`, {
      headers: { 'x-session-id': sessionId },
    });
    expect(objectOf(createdDeal.body)).toMatchObject({ status: 'CREATED', netPayoutMinor: 9_500 });

    const missingKey = await app.request(`/api/v1/payments/deals/${dealId}/hold`, {
      method: 'POST',
      headers: { 'x-session-id': sessionId },
      body: {},
    });
    expect(missingKey.status).toBe(422);
    expect(objectOf(missingKey.body).code).toBe('SYSTEM.VALIDATION_FAILED');

    const holdPath = `/api/v1/payments/deals/${dealId}/hold`;
    const holdOptions = {
      method: 'POST',
      headers: { 'x-session-id': sessionId, 'idempotency-key': 'contract-hold-01' },
      body: { note: 'contract' },
    };
    const held = await app.request(holdPath, holdOptions);
    expect(objectOf(held.body).status).toBe('HELD');
    const replay = await app.request(holdPath, holdOptions);
    expect(replay.body).toEqual(held.body);

    const split = await app.request(`/api/v1/payments/deals/${dealId}/split`, {
      method: 'POST',
      headers: { 'x-session-id': sessionId, 'idempotency-key': 'contract-split-01' },
      body: { splits: [{ beneficiaryId, amountMinor: 9_500 }] },
    });
    expect(objectOf(split.body).status).toBe('SPLIT');

    const payout = await app.request(`/api/v1/payments/deals/${dealId}/payout`, {
      method: 'POST',
      headers: { 'x-session-id': sessionId, 'idempotency-key': 'contract-payout-01' },
      body: {},
    });
    expect(objectOf(payout.body).status).toBe('PAID');

    const status = await app.request(`/api/v1/payments/deals/${dealId}`, {
      headers: { 'x-session-id': sessionId },
    });
    expect(objectOf(status.body).status).toBe('PAID');
    expect(status.text).not.toContain(sessionId);
  });

  it('returns the default pagination envelope for beneficiaries', async () => {
    const firstId = await createBeneficiary(app, sessionId, 'default-ref-1', '1111000011110000');
    const secondId = await createBeneficiary(app, sessionId, 'default-ref-2', '2222000022220000');
    const envelope = await listBeneficiaries(app, sessionId);
    expect(envelope.meta).toEqual({
      page: 1,
      limit: 20,
      total: 2,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    });
    expect(envelope.data.map((beneficiary) => beneficiary.id)).toEqual(
      expect.arrayContaining([firstId, secondId]),
    );
  });

  it('slices owned beneficiaries by page and limit', async () => {
    await createBeneficiary(app, sessionId, 'page-ref-1', '1111000011110000');
    await createBeneficiary(app, sessionId, 'page-ref-2', '2222000022220000');
    const foreignSessionId = await mobileSession(app, 'foreign-owner@example.com');
    const foreignId = await createBeneficiary(
      app,
      foreignSessionId,
      'foreign-ref',
      '3333000033330000',
    );

    const all = await listBeneficiaries(app, sessionId);
    const first = await listBeneficiaries(app, sessionId, '?page=1&limit=1');
    const second = await listBeneficiaries(app, sessionId, '?page=2&limit=1');
    expect(first.meta).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
      hasNext: true,
      hasPrev: false,
    });
    expect(second.meta).toEqual({
      page: 2,
      limit: 1,
      total: 2,
      totalPages: 2,
      hasNext: false,
      hasPrev: true,
    });
    expect(second.data).toEqual([all.data[1]]);
    expect(second.data[0]?.id).not.toBe(first.data[0]?.id);
    expect(all.data.map((beneficiary) => beneficiary.id)).not.toContain(foreignId);
  });

  it('rejects invalid beneficiary pagination parameters', async () => {
    for (const query of ['?page=0', '?page=1.5', '?limit=0', '?limit=101', '?limit=abc']) {
      const response = await app.request(`/api/v1/payments/beneficiaries${query}`, {
        headers: { 'x-session-id': sessionId },
      });
      expect(response.status).toBe(422);
      expect(objectOf(response.body).code).toBe('SYSTEM.VALIDATION_FAILED');
    }
  });

  it('returns the localized envelope with only the server message', async () => {
    const response = await app.request('/api/v1/payments/beneficiaries', {
      method: 'POST',
      headers: {
        'x-session-id': sessionId,
        'accept-language': 'ru',
        'x-correlation-id': 'contract-correlation',
      },
      body: { subjectType: 'INDIVIDUAL', requisites: {} },
    });
    expect(response.status).toBe(422);
    const body = objectOf(response.body);
    expect(body.code).toBe('PAYMENTS.INVALID_REQUISITES');
    expect(body.correlationId).toBe('contract-correlation');
    expect(String(body.message)).not.toContain('accountNumber');
    expect(body.context).toEqual({ field: 'requisites' });
  });

  it('maps idempotency conflicts to a 409 response', async () => {
    const beneficiaryId = await createBeneficiary(app, sessionId, 'conflict-provider-ref');
    const dealId = await createDeal(app, sessionId, beneficiaryId, 5_000);
    const path = `/api/v1/payments/deals/${dealId}/hold`;
    const first = await app.request(path, {
      method: 'POST',
      headers: { 'x-session-id': sessionId, 'idempotency-key': 'conflict-hold-key' },
      body: { version: 1 },
    });
    expect(first.status).toBe(200);
    const conflict = await app.request(path, {
      method: 'POST',
      headers: { 'x-session-id': sessionId, 'idempotency-key': 'conflict-hold-key' },
      body: { version: 2 },
    });
    expect(conflict.status).toBe(409);
    expect(objectOf(conflict.body).code).toBe('PAYMENTS.IDEMPOTENCY_CONFLICT');
  });
});
