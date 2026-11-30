import {
  AGREEMENT_REASON_MAX_LENGTH,
  AGREEMENT_REASON_MIN_LENGTH,
  AGREEMENT_RESPONSE_MESSAGE_MAX_LENGTH,
  AGREEMENT_RESPONSE_MESSAGE_MIN_LENGTH,
  AGREEMENT_SCOPE_MAX_LENGTH,
  AGREEMENT_SCOPE_MIN_LENGTH,
  TASK_CURRENCY,
  type AgreementStatus,
} from '@shared/constants/index.js';
import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import { StatusEventFactory } from '../../Shared/events/status-event.factory.js';
import { Agreement } from './agreement.entity.js';
import type {
  AgreementInput,
  AgreementPartyRole,
  CreateAgreementInput,
  UpdateAgreementFinalTermsInput,
} from './agreement.entity.types.js';
import { AgreementStatuses } from '../enums/agreement-status.constants.js';
import { AgreementStatusPolicy } from '../enums/agreement-status.policy.js';

export class AgreementEntityService {
  private static invalidField(field: string, reason: string): ApplicationError {
  return new ApplicationError('AGREEMENTS.INVALID_FIELD', { field, reason });
  }

  static normalizeAgreementScope(value: unknown): string {
  if (typeof value !== 'string') {
    throw AgreementEntityService.invalidField('scope', 'must-be-string');
  }
  const scope = value.trim();
  if (scope.length < AGREEMENT_SCOPE_MIN_LENGTH || scope.length > AGREEMENT_SCOPE_MAX_LENGTH) {
    throw AgreementEntityService.invalidField('scope', 'invalid-length');
  }
  return scope;
  }

  static normalizeAgreementReason(value: unknown): string {
  if (typeof value !== 'string') {
    throw AgreementEntityService.invalidField('cancellationReason', 'must-be-string');
  }
  const reason = value.trim();
  if (reason.length < AGREEMENT_REASON_MIN_LENGTH || reason.length > AGREEMENT_REASON_MAX_LENGTH) {
    throw AgreementEntityService.invalidField('cancellationReason', 'invalid-length');
  }
  return reason;
  }

  static normalizeResponsePriceMinor(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw AgreementEntityService.invalidField('responsePriceMinor', 'must-be-positive-integer');
  }
  return value;
  }

  static normalizeResponseMessage(value: unknown): string {
  if (typeof value !== 'string') {
    throw AgreementEntityService.invalidField('responseMessage', 'must-be-string');
  }
  const message = value.trim();
  if (
    message.length < AGREEMENT_RESPONSE_MESSAGE_MIN_LENGTH ||
    message.length > AGREEMENT_RESPONSE_MESSAGE_MAX_LENGTH
  ) {
    throw AgreementEntityService.invalidField('responseMessage', 'invalid-length');
  }
  return message;
  }

  static normalizeAmountMinor(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw AgreementEntityService.invalidField('amountMinor', 'must-be-positive-integer');
  }
  return value;
  }

  static normalizeResponseCompletionAt(value: unknown): string {
  if (typeof value !== 'string') {
    throw AgreementEntityService.invalidField('responseCompletionAt', 'must-be-string');
  }
  if (!Number.isFinite(Date.parse(value))) {
    throw AgreementEntityService.invalidField('responseCompletionAt', 'invalid-date-time');
  }
  return StatusEventFactory.toUtcSecondPrecision(value);
  }

  static normalizeCompletionTargetAt(value: unknown, now: string): string {
  if (typeof value !== 'string') {
    throw AgreementEntityService.invalidField('completionTargetAt', 'must-be-string');
  }
  const completionAt = Date.parse(value);
  const nowAt = Date.parse(now);
  if (!Number.isFinite(completionAt)) {
    throw AgreementEntityService.invalidField('completionTargetAt', 'invalid-date-time');
  }
  if (!Number.isFinite(nowAt) || completionAt <= nowAt) {
    throw AgreementEntityService.invalidField('completionTargetAt', 'must-be-future');
  }
  return StatusEventFactory.toUtcSecondPrecision(value);
  }

  static createAgreementReference(id: string, now: string): string {
  const year = new Date(now).getUTCFullYear();
  if (!Number.isFinite(year) || id.trim().length === 0) {
    throw AgreementEntityService.invalidField('reference', 'invalid-input');
  }
  return `AGR-${year}-${id.slice(0, 8).toUpperCase()}`;
  }

  static createAgreement(input: CreateAgreementInput): Agreement {
  return new Agreement({
    id: input.id,
    reference: AgreementEntityService.createAgreementReference(input.id, input.now),
    taskId: input.taskId,
    responseId: input.responseId,
    customerId: input.customerId,
    performerId: input.performerId,
    scope: AgreementEntityService.normalizeAgreementScope(input.scope),
    responsePriceMinor: AgreementEntityService.normalizeResponsePriceMinor(input.responsePriceMinor),
    responseCompletionAt: AgreementEntityService.normalizeResponseCompletionAt(input.responseCompletionAt),
    responseMessage: AgreementEntityService.normalizeResponseMessage(input.responseMessage),
    amountMinor: AgreementEntityService.normalizeAmountMinor(input.amountMinor),
    currency: TASK_CURRENCY,
    completionTargetAt: AgreementEntityService.normalizeCompletionTargetAt(input.completionTargetAt, input.now),
    status: AgreementStatuses.PENDING_CONFIRMATION,
    customerConfirmedAt: null,
    performerConfirmedAt: null,
    completionSubmittedAt: null,
    completedAt: null,
    cancelledAt: null,
    cancellationReason: null,
    paymentDealId: null,
    createdAt: input.now,
    updatedAt: input.now,
    statusEvents: [],
  });
  }

  static updateAgreementFinalTerms(

  agreement: Agreement,
  input: UpdateAgreementFinalTermsInput,
  ): Agreement {
  if (!agreement.isPendingConfirmation()) {
    throw new ApplicationError('AGREEMENTS.INVALID_STATUS', {
      field: 'status',
      status: agreement.status,
      agreementId: agreement.id,
    });
  }
  const next: AgreementInput = {
    ...agreement.toRecord(),
    scope: input.scope === undefined ? agreement.scope : AgreementEntityService.normalizeAgreementScope(input.scope),
    amountMinor:
      input.amountMinor === undefined
        ? agreement.amountMinor
        : AgreementEntityService.normalizeAmountMinor(input.amountMinor),
    completionTargetAt:
      input.completionTargetAt === undefined
        ? agreement.completionTargetAt
        : AgreementEntityService.normalizeCompletionTargetAt(input.completionTargetAt, input.now),
    updatedAt: input.now,
  };
  return new Agreement(next);
  }

  private static assertAgreementStatus(agreement: Agreement, expected: AgreementStatus): void {
  if (agreement.status !== expected) {
    throw new ApplicationError('AGREEMENTS.INVALID_STATUS', {
      field: 'status',
      status: agreement.status,
      agreementId: agreement.id,
    });
  }
  }

  private static invalidTransition(agreement: Agreement, reason: string): ApplicationError {
  return new ApplicationError('AGREEMENTS.INVALID_STATUS', {
    field: 'status',
    status: agreement.status,
    agreementId: agreement.id,
    reason,
  });
  }

  static resolveAgreementPartyRole(

  agreement: Agreement,
  userId: string,
  ): AgreementPartyRole {
  agreement.assertParty(userId);
  return userId === agreement.customerId ? 'CUSTOMER' : 'PERFORMER';
  }

  static confirmAgreement(

  agreement: Agreement,
  role: AgreementPartyRole,
  now: string,
  ): Agreement {
  AgreementEntityService.assertAgreementStatus(agreement, AgreementStatuses.PENDING_CONFIRMATION);
  const alreadyConfirmed =
    role === 'CUSTOMER' ? agreement.customerConfirmedAt : agreement.performerConfirmedAt;
  if (alreadyConfirmed !== null) {
    throw AgreementEntityService.invalidTransition(agreement, 'already-confirmed');
  }
  const timestamp = StatusEventFactory.toUtcSecondPrecision(now);
  const customerConfirmedAt = role === 'CUSTOMER' ? timestamp : agreement.customerConfirmedAt;
  const performerConfirmedAt = role === 'PERFORMER' ? timestamp : agreement.performerConfirmedAt;
  const bothConfirmed = customerConfirmedAt !== null && performerConfirmedAt !== null;
  return new Agreement({
    ...agreement.toRecord(),
    customerConfirmedAt,
    performerConfirmedAt,
    status: bothConfirmed ? AgreementStatuses.ACTIVE : agreement.status,
    updatedAt: timestamp,
  });
  }

  static rejectAgreement(agreement: Agreement, reason: string, now: string): Agreement {
  AgreementEntityService.assertAgreementStatus(agreement, AgreementStatuses.PENDING_CONFIRMATION);
  return AgreementEntityService.cancelAgreement(agreement, reason, now);
  }

  static cancelAgreement(agreement: Agreement, reason: string, now: string): Agreement {
  const normalizedReason = AgreementEntityService.normalizeAgreementReason(reason);
  if (!AgreementStatusPolicy.canBeCancelled(agreement.status)) {
    throw AgreementEntityService.invalidTransition(agreement, 'terminal-status');
  }
  const timestamp = StatusEventFactory.toUtcSecondPrecision(now);
  return new Agreement({
    ...agreement.toRecord(),
    status: AgreementStatuses.CANCELLED,
    cancelledAt: timestamp,
    cancellationReason: normalizedReason,
    updatedAt: timestamp,
  });
  }

  static submitAgreementCompletion(agreement: Agreement, now: string): Agreement {
  AgreementEntityService.assertAgreementStatus(agreement, AgreementStatuses.ACTIVE);
  if (agreement.completionSubmittedAt !== null) {
    throw AgreementEntityService.invalidTransition(agreement, 'completion-already-submitted');
  }
  const timestamp = StatusEventFactory.toUtcSecondPrecision(now);
  return new Agreement({
    ...agreement.toRecord(),
    completionSubmittedAt: timestamp,
    updatedAt: timestamp,
  });
  }

  static acceptAgreementCompletion(agreement: Agreement, now: string): Agreement {
  AgreementEntityService.assertAgreementStatus(agreement, AgreementStatuses.ACTIVE);
  if (agreement.completionSubmittedAt === null) {
    throw AgreementEntityService.invalidTransition(agreement, 'completion-not-submitted');
  }
  const timestamp = StatusEventFactory.toUtcSecondPrecision(now);
  return new Agreement({
    ...agreement.toRecord(),
    status: AgreementStatuses.COMPLETED,
    completedAt: timestamp,
    updatedAt: timestamp,
  });
  }
}
