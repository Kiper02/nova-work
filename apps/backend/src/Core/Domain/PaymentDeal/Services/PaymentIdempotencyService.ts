import { createHash } from 'node:crypto';
import type { JsonValue } from '../../Shared/Enums/ErrorCode.js';
import type { UnitOfWorkContext } from '../../../Ports/UnitOfWorkPort.js';
import { paymentOperationRecordedEvent } from '../Events/PaymentEvents.js';
import { PaymentApplicationError } from '../Exceptions/PaymentError.js';
import { createPaymentOperation } from '../Entities/PaymentOperation.js';
import type { PaymentOperationType } from '../Enums/PaymentStatus.js';
import type { IPaymentRepositoryPort } from '../../../Ports/PaymentRepositoryPort.js';
import type { GatewayOperationResult } from '../../../Ports/PaymentGatewayPort.js';

function canonicalize(value: JsonValue): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(',')}]`;
  }
  const record = value as Readonly<Record<string, JsonValue>>;
  const keys = Object.keys(record).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(record[key] as JsonValue)}`).join(',')}}`;
}

export function createPayloadHash(payload: JsonValue): string {
  return createHash('sha256').update(canonicalize(payload)).digest('hex');
}

export interface IdempotencyExecution {
  readonly dealId: string;
  readonly userId: string;
  readonly operationKey: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly correlationId: string;
  readonly execute: () => Promise<GatewayOperationResult>;
}

export class PaymentIdempotencyService {
  constructor(private readonly repository: IPaymentRepositoryPort) {}

  async execute(
    context: UnitOfWorkContext,
    execution: IdempotencyExecution,
  ): Promise<GatewayOperationResult> {
    const existing = await this.repository.findOperation(execution.dealId, execution.operationKey);
    if (existing !== null) {
      if (
        existing.payloadHash !== execution.payloadHash ||
        existing.type !== execution.type ||
        existing.dealId !== execution.dealId
      ) {
        throw new PaymentApplicationError('PAYMENTS.IDEMPOTENCY_CONFLICT', {
          field: 'Idempotency-Key',
          dealId: execution.dealId,
        });
      }
      return existing.result;
    }

    const result = await execution.execute();
    const operation = createPaymentOperation({
      operationKey: execution.operationKey,
      dealId: execution.dealId,
      type: execution.type,
      payloadHash: execution.payloadHash,
      result,
      createdAt: result.occurredAt,
    });
    await this.repository.saveOperation(context, operation);
    context.addEvent(
      paymentOperationRecordedEvent(
        operation.operationKey,
        operation.dealId,
        execution.userId,
        execution.correlationId,
      ),
    );
    return result;
  }
}
