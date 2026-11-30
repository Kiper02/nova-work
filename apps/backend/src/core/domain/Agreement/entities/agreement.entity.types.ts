import type { AgreementStatus, TaskCurrency } from '@shared/constants/index.js';
import type { StatusEventDto } from '@shared/dto/agreement.js';

export type AgreementPartyRole = 'CUSTOMER' | 'PERFORMER';

export interface AgreementInput {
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
  readonly statusEvents?: readonly StatusEventDto[] | undefined;
}

export interface CreateAgreementInput {
  readonly id: string;
  readonly taskId: string;
  readonly responseId: string;
  readonly customerId: string;
  readonly performerId: string;
  readonly scope: string;
  readonly responsePriceMinor: number;
  readonly responseCompletionAt: string;
  readonly responseMessage: string;
  readonly amountMinor: number;
  readonly completionTargetAt: string;
  readonly now: string;
}

export interface UpdateAgreementFinalTermsInput {
  readonly scope?: string | undefined;
  readonly amountMinor?: number | undefined;
  readonly completionTargetAt?: string | undefined;
  readonly now: string;
}
