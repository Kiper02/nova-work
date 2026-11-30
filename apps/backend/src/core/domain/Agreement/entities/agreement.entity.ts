import type { AgreementStatus, TaskCurrency } from '@shared/constants/index.js';
import type { StatusEventDto } from '@shared/dto/agreement.js';
import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import type { AgreementRecord } from '../../../ports/agreement-repository.port.types.js';
import { AgreementStatusPolicy } from '../enums/agreement-status.policy.js';
import type { AgreementInput } from './agreement.entity.types.js';

export type {
  AgreementInput,
  CreateAgreementInput,
  UpdateAgreementFinalTermsInput,
} from './agreement.entity.types.js';

export class Agreement {
  readonly id: string;
  readonly reference: string;
  readonly taskId: string;
  readonly responseId: string;
  readonly customerId: string;
  readonly performerId: string;
  readonly scope: string;
  readonly responsePriceMinor: number;
  readonly responseCompletionAt: string;
  readonly responseMessage: string;
  readonly amountMinor: number;
  readonly currency: TaskCurrency;
  readonly completionTargetAt: string;
  readonly status: AgreementStatus;
  readonly customerConfirmedAt: string | null;
  readonly performerConfirmedAt: string | null;
  readonly completionSubmittedAt: string | null;
  readonly completedAt: string | null;
  readonly cancelledAt: string | null;
  readonly cancellationReason: string | null;
  readonly paymentDealId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly statusEvents: readonly StatusEventDto[];

  constructor(input: AgreementInput) {
    this.id = input.id;
    this.reference = input.reference;
    this.taskId = input.taskId;
    this.responseId = input.responseId;
    this.customerId = input.customerId;
    this.performerId = input.performerId;
    this.scope = input.scope;
    this.responsePriceMinor = input.responsePriceMinor;
    this.responseCompletionAt = input.responseCompletionAt;
    this.responseMessage = input.responseMessage;
    this.amountMinor = input.amountMinor;
    this.currency = input.currency;
    this.completionTargetAt = input.completionTargetAt;
    this.status = input.status;
    this.customerConfirmedAt = input.customerConfirmedAt;
    this.performerConfirmedAt = input.performerConfirmedAt;
    this.completionSubmittedAt = input.completionSubmittedAt;
    this.completedAt = input.completedAt;
    this.cancelledAt = input.cancelledAt;
    this.cancellationReason = input.cancellationReason;
    this.paymentDealId = input.paymentDealId;
    this.createdAt = input.createdAt;
    this.updatedAt = input.updatedAt;
    this.statusEvents = input.statusEvents ?? [];
  }

  assertParty(userId: string): void {
    if (userId !== this.customerId && userId !== this.performerId) {
      throw new ApplicationError('AGREEMENTS.FORBIDDEN', {
        field: 'userId',
        agreementId: this.id,
      });
    }
  }

  assertCustomer(userId: string): void {
    if (userId !== this.customerId) {
      throw new ApplicationError('AGREEMENTS.FORBIDDEN', {
        field: 'customerId',
        agreementId: this.id,
      });
    }
  }

  assertPerformer(userId: string): void {
    if (userId !== this.performerId) {
      throw new ApplicationError('AGREEMENTS.FORBIDDEN', {
        field: 'performerId',
        agreementId: this.id,
      });
    }
  }

  isPendingConfirmation(): boolean {
    return this.status === 'PENDING_CONFIRMATION';
  }

  assertNotTerminal(): void {
    if (AgreementStatusPolicy.isTerminal(this.status)) {
      throw new ApplicationError('AGREEMENTS.INVALID_STATUS', {
        field: 'status',
        status: this.status,
        agreementId: this.id,
      });
    }
  }

  toRecord(): AgreementRecord {
    return {
      id: this.id,
      reference: this.reference,
      taskId: this.taskId,
      responseId: this.responseId,
      customerId: this.customerId,
      performerId: this.performerId,
      scope: this.scope,
      responsePriceMinor: this.responsePriceMinor,
      responseCompletionAt: this.responseCompletionAt,
      responseMessage: this.responseMessage,
      amountMinor: this.amountMinor,
      currency: this.currency,
      completionTargetAt: this.completionTargetAt,
      status: this.status,
      customerConfirmedAt: this.customerConfirmedAt,
      performerConfirmedAt: this.performerConfirmedAt,
      completionSubmittedAt: this.completionSubmittedAt,
      completedAt: this.completedAt,
      cancelledAt: this.cancelledAt,
      cancellationReason: this.cancellationReason,
      paymentDealId: this.paymentDealId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      statusEvents: [...this.statusEvents],
    };
  }
}
