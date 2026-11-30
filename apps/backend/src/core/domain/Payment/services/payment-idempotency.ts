import type { UnitOfWorkContext } from '../../../ports/unit-of-work.port.types.js';
import type { IPaymentRepositoryPort } from '../../../ports/payment-repository.port.js';
import type { GatewayOperationResult } from '../entities/payment-operation.entity.types.js';
import type { IdempotencyExecution } from './payment-idempotency.types.js';
import { paymentOperationRecordedEvent } from '../events/payment-events.js';
import { PaymentApplicationError } from '../exceptions/payment-application.error.js';
import { PaymentOperationEntityService } from '../entities/payment-operation.entity.service.js';

export type { IdempotencyExecution } from './payment-idempotency.types.js';
export { PaymentIdempotencyCrypto } from './payment-idempotency.crypto.js';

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
    const operation = PaymentOperationEntityService.createPaymentOperation({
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
