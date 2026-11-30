import type { ErrorCode } from '../../Shared/exceptions/error-code.js';

export type TaskResponseErrorCode = Extract<ErrorCode, `RESPONSES.${string}`>;
