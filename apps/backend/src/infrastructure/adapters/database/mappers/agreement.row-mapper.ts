import type { AgreementRecord } from '../../../../core/ports/agreement-repository.port.types.js';
import type { StatusEventDto } from '@shared/dto/agreement.js';
import type { AgreementOrmRow } from '../schemas/agreement.schema.types.js';

export class AgreementRowMapper {
  static agreementToRow(agreement: AgreementRecord): AgreementOrmRow {
    return {
      id: agreement.id,
      reference: agreement.reference,
      taskId: agreement.taskId,
      responseId: agreement.responseId,
      customerId: agreement.customerId,
      performerId: agreement.performerId,
      scope: agreement.scope,
      responsePriceMinor: agreement.responsePriceMinor,
      responseCompletionAt: agreement.responseCompletionAt,
      responseMessage: agreement.responseMessage,
      amountMinor: agreement.amountMinor,
      currency: agreement.currency,
      completionTargetAt: agreement.completionTargetAt,
      status: agreement.status,
      customerConfirmedAt: agreement.customerConfirmedAt,
      performerConfirmedAt: agreement.performerConfirmedAt,
      completionSubmittedAt: agreement.completionSubmittedAt,
      completedAt: agreement.completedAt,
      cancelledAt: agreement.cancelledAt,
      cancellationReason: agreement.cancellationReason,
      paymentDealId: agreement.paymentDealId,
      createdAt: agreement.createdAt,
      updatedAt: agreement.updatedAt,
    };
  }

  static agreementFromRow(

    row: AgreementOrmRow,
    statusEvents: readonly StatusEventDto[] = [],
  ): AgreementRecord {
    return {
      id: row.id,
      reference: row.reference,
      taskId: row.taskId,
      responseId: row.responseId,
      customerId: row.customerId,
      performerId: row.performerId,
      scope: row.scope,
      responsePriceMinor: row.responsePriceMinor,
      responseCompletionAt: row.responseCompletionAt,
      responseMessage: row.responseMessage,
      amountMinor: row.amountMinor,
      currency: row.currency,
      completionTargetAt: row.completionTargetAt,
      status: row.status,
      customerConfirmedAt: row.customerConfirmedAt,
      performerConfirmedAt: row.performerConfirmedAt,
      completionSubmittedAt: row.completionSubmittedAt,
      completedAt: row.completedAt,
      cancelledAt: row.cancelledAt,
      cancellationReason: row.cancellationReason,
      paymentDealId: row.paymentDealId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      statusEvents: [...statusEvents],
    };
  }
}
