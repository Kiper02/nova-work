import type { ErrorCode } from '../../Shared/exceptions/error-code.js';

export type TaskErrorCode = Extract<ErrorCode, `TASKS.${string}`>;
