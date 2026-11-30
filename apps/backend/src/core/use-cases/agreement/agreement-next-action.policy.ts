import type { AgreementStatus } from '@shared/constants/index.js';
import type { AgreementPartyRole } from '../../domain/Agreement/entities/agreement.entity.types.js';
import type { AgreementNextAction } from './list-my-agreements.use-case.types.js';

export interface AgreementProgress {
  readonly status: AgreementStatus;
  readonly customerConfirmedAt: string | null;
  readonly performerConfirmedAt: string | null;
  readonly completionSubmittedAt: string | null;
}

export class AgreementNextActionPolicy {
  static resolveAgreementNextAction(

    agreement: AgreementProgress,
    role: AgreementPartyRole,
  ): AgreementNextAction {
    if (agreement.status === 'PENDING_CONFIRMATION') {
      const confirmed =
        role === 'CUSTOMER' ? agreement.customerConfirmedAt : agreement.performerConfirmedAt;
      return confirmed === null ? 'CONFIRM_TERMS' : 'WAIT_FOR_COUNTERPARTY';
    }
    if (agreement.status === 'ACTIVE') {
      if (agreement.completionSubmittedAt === null) {
        return role === 'PERFORMER' ? 'SUBMIT_COMPLETION' : 'WAIT_FOR_COMPLETION';
      }
      return role === 'CUSTOMER' ? 'ACCEPT_COMPLETION' : 'WAIT_FOR_COMPLETION';
    }
    return 'NONE';
  }
}
