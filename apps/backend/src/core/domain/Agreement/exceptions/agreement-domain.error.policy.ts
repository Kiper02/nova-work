import { AGREEMENT_ERROR_CODES } from './agreement-domain.error.constants.js';
import type { AgreementErrorCode } from './agreement-domain.error.types.js';

export class AgreementDomainErrorPolicy {
  static isAgreementErrorCode(value: string): value is AgreementErrorCode {
    return AGREEMENT_ERROR_CODES.some((candidate) => candidate === value);
  }
}
