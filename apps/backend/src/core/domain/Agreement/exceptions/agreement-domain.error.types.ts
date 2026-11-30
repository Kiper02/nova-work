import type { ErrorCode } from '../../Shared/exceptions/error-code.js';

export type AgreementErrorCode = Extract<ErrorCode, `AGREEMENTS.${string}`>;
