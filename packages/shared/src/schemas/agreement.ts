import { z } from 'zod';
import {
  AGREEMENT_REASON_MAX_LENGTH,
  AGREEMENT_REASON_MIN_LENGTH,
  AGREEMENT_SCOPE_MAX_LENGTH,
  AGREEMENT_SCOPE_MIN_LENGTH,
  AGREEMENT_STATUSES,
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
  TASK_CURRENCY,
} from '../constants/index';
import { paginationQuerySchema } from './pagination';

const identifier = z.string().uuid();
const dateTime = z.string().datetime({ offset: false, precision: 0 });
const minorAmount = z.number().int().positive().safe();
const scope = z.string().trim().min(AGREEMENT_SCOPE_MIN_LENGTH).max(AGREEMENT_SCOPE_MAX_LENGTH);
const reason = z.string().trim().min(AGREEMENT_REASON_MIN_LENGTH).max(AGREEMENT_REASON_MAX_LENGTH);
const responseMessage = z.string().trim().min(MESSAGE_MIN_LENGTH).max(MESSAGE_MAX_LENGTH);

export const agreementIdSchema = identifier;
export const agreementStatusSchema = z.enum(AGREEMENT_STATUSES);
export const agreementReferenceSchema = z.string().regex(/^AGR-\d{4}-[0-9A-F]{8}$/);
export const agreementScopeSchema = scope;
export const agreementReasonSchema = reason;
export const agreementCurrencySchema = z.literal(TASK_CURRENCY);

export const StatusEventDtoSchema = z
  .object({
    fromStatus: z.string().nullable(),
    toStatus: z.string().min(1),
    actorId: identifier,
    reason: reason.nullable(),
    occurredAt: dateTime,
  })
  .strict();

export const statusEventDtoSchema = StatusEventDtoSchema;

export const rejectAgreementSchema = z
  .object({
    reason,
  })
  .strict();

export const cancelAgreementSchema = rejectAgreementSchema;

export const listMyAgreementsQuerySchema = paginationQuerySchema
  .extend({
    status: agreementStatusSchema.optional(),
  })
  .strict();

export const AgreementDtoSchema = z
  .object({
    id: identifier,
    reference: agreementReferenceSchema,
    taskId: identifier,
    responseId: identifier,
    customerId: identifier,
    performerId: identifier,
    scope,
    responsePriceMinor: minorAmount,
    responseCompletionAt: dateTime,
    responseMessage,
    amountMinor: minorAmount,
    currency: agreementCurrencySchema,
    completionTargetAt: dateTime,
    status: agreementStatusSchema,
    customerConfirmedAt: dateTime.nullable(),
    performerConfirmedAt: dateTime.nullable(),
    completionSubmittedAt: dateTime.nullable(),
    completedAt: dateTime.nullable(),
    cancelledAt: dateTime.nullable(),
    cancellationReason: reason.nullable(),
    paymentDealId: identifier.nullable().default(null),
    createdAt: dateTime,
    updatedAt: dateTime,
    statusEvents: z.array(StatusEventDtoSchema).default([]),
  })
  .strict();

export const AgreementListDtoSchema = z.array(AgreementDtoSchema);
