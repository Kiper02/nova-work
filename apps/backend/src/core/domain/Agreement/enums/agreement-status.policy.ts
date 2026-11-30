import type { AgreementStatus } from '@shared/constants/index.js';
import {
  AGREEMENT_CANCELLABLE_STATUSES,
  AGREEMENT_TERMINAL_STATUSES,
} from './agreement-status.constants.js';

export class AgreementStatusPolicy {
  static isTerminal(status: AgreementStatus): boolean {
    return AGREEMENT_TERMINAL_STATUSES.includes(status);
  }

  static canBeCancelled(status: AgreementStatus): boolean {
    return AGREEMENT_CANCELLABLE_STATUSES.includes(status);
  }
}
