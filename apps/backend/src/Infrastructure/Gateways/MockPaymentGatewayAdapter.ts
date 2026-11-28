import { createHash } from 'node:crypto';
import type { LoggerPort } from '../../Core/Ports/LoggerPort.js';
import { createLogEvent } from '../../Core/Domain/Shared/Events/LogEvent.js';
import type { JsonValue } from '../../Core/Domain/Shared/Enums/ErrorCode.js';
import type { Beneficiary } from '../../Core/Domain/Beneficiary/Entities/Beneficiary.js';
import type { DealSplit } from '../../Core/Domain/PaymentDeal/Entities/DealSplit.js';
import type { PaymentDeal } from '../../Core/Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { GatewayOperationResult } from '../../Core/Domain/PaymentDeal/Entities/PaymentOperation.js';
import {
  DealStatuses,
  type BeneficiaryVerificationStatus,
  type DealStatus,
} from '../../Core/Domain/PaymentDeal/Enums/PaymentStatus.js';
import { PaymentApplicationError } from '../../Core/Domain/PaymentDeal/Exceptions/PaymentError.js';
import type {
  IPaymentGatewayPort,
  ProviderBeneficiaryRef,
} from '../../Core/Ports/PaymentGatewayPort.js';

interface RecordedOperation {
  readonly payloadHash: string;
  readonly result: GatewayOperationResult;
}

function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function stablePayload(value: JsonValue): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stablePayload).join(',')}]`;
  }
  const record = value as Readonly<Record<string, JsonValue>>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stablePayload(record[key] as JsonValue)}`)
    .join(',')}}`;
}

export class MockPaymentGatewayAdapter implements IPaymentGatewayPort {
  private readonly logger: LoggerPort;
  private readonly now: () => string;
  private readonly operations = new Map<string, RecordedOperation>();
  private readonly statuses = new Map<string, DealStatus>();

  constructor(logger: LoggerPort, now: () => string = () => new Date().toISOString()) {
    this.logger = logger;
    this.now = now;
  }

  async registerBeneficiary(
    beneficiary: Beneficiary,
    correlationId = 'mock-gateway',
  ): Promise<ProviderBeneficiaryRef> {
    const providerExternalId = `mock-ext-${digest(beneficiary.id).slice(0, 16)}`;
    this.emit('REGISTER_BENEFICIARY', correlationId, {
      beneficiaryId: beneficiary.id,
      userId: beneficiary.userId,
      subjectType: beneficiary.subjectType,
      providerExternalId,
    });
    return { providerExternalId };
  }

  async getVerificationStatus(
    reference: ProviderBeneficiaryRef,
    correlationId = 'mock-gateway',
  ): Promise<BeneficiaryVerificationStatus> {
    this.emit('VERIFICATION_STATUS', correlationId, {
      providerExternalId: reference.providerExternalId,
    });
    return 'VERIFIED';
  }

  async hold(
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId = 'mock-gateway',
  ): Promise<GatewayOperationResult> {
    return this.record('HOLD', deal, idempotencyKey, correlationId, {
      amountMinor: deal.amountMinor,
      currency: deal.currency,
    });
  }

  async split(
    deal: PaymentDeal,
    splits: readonly DealSplit[],
    idempotencyKey: string,
    correlationId = 'mock-gateway',
  ): Promise<GatewayOperationResult> {
    return this.record('SPLIT', deal, idempotencyKey, correlationId, {
      beneficiaryIds: splits.map((split) => split.beneficiaryId),
      amountMinor: deal.netPayoutMinor,
    });
  }

  async payout(
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId = 'mock-gateway',
  ): Promise<GatewayOperationResult> {
    return this.record('PAYOUT', deal, idempotencyKey, correlationId, {
      amountMinor: deal.netPayoutMinor,
      currency: deal.currency,
    });
  }

  async getDealStatus(dealId: string, correlationId = 'mock-gateway'): Promise<DealStatus> {
    const status = this.statuses.get(dealId) ?? DealStatuses.CREATED;
    this.emit('STATUS', correlationId, { dealId, status });
    return status;
  }

  private record(
    type: 'HOLD' | 'SPLIT' | 'PAYOUT',
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId: string,
    details: Readonly<Record<string, JsonValue>>,
  ): GatewayOperationResult {
    const key = `${deal.id}:${type}:${idempotencyKey}`;
    const payloadHash = digest(
      stablePayload({ dealId: deal.id, type, idempotencyKey, ...details }),
    );
    const existing = this.operations.get(key);
    if (existing !== undefined) {
      if (existing.payloadHash !== payloadHash) {
        throw new PaymentApplicationError('PAYMENTS.IDEMPOTENCY_CONFLICT', {
          field: 'Idempotency-Key',
          dealId: deal.id,
        });
      }
      this.emit(type, correlationId, {
        dealId: deal.id,
        outcome: 'REPLAY',
        reference: existing.result.reference,
        ...details,
      });
      return existing.result;
    }

    const result: GatewayOperationResult = {
      reference: `mock-${type.toLowerCase()}-${digest(key).slice(0, 16)}`,
      status: type,
      occurredAt: this.now(),
    };
    this.operations.set(key, { payloadHash, result });
    const nextStatus =
      type === 'HOLD'
        ? DealStatuses.HELD
        : type === 'SPLIT'
          ? DealStatuses.SPLIT
          : DealStatuses.PAID;
    this.statuses.set(deal.id, nextStatus);
    this.emit(type, correlationId, {
      dealId: deal.id,
      transition: nextStatus,
      outcome: 'SUCCESS',
      reference: result.reference,
      durationMs: Number.parseInt(digest(key).slice(0, 2), 16) % 5,
      ...details,
    });
    return result;
  }

  private emit(
    operationType: string,
    correlationId: string,
    details: Readonly<Record<string, JsonValue>>,
  ): void {
    const payload: Record<string, JsonValue> = { operationType, ...details };
    this.logger.log(
      createLogEvent({
        level: 'INFO',
        eventType: 'payment.gateway.operation',
        correlationId,
        payload,
      }),
    );
  }
}
