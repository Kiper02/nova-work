import type { AgreementErrorCode } from './agreement-domain.error.types.js';

export const AGREEMENT_ERROR_CODES: readonly AgreementErrorCode[] = [
  'AGREEMENTS.INVALID_FIELD',
  'AGREEMENTS.NOT_FOUND',
  'AGREEMENTS.FORBIDDEN',
  'AGREEMENTS.INVALID_STATUS',
  'AGREEMENTS.ALREADY_EXISTS',
];
