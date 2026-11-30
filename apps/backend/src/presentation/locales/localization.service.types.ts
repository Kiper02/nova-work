import type { ErrorCode } from '../../core/domain/Shared/exceptions/error-code.js';
import type { LoggerPort } from '../../core/ports/logger-port.port.js';
import type { Locale } from '../../core/domain/Shared/value-objects/locale.js';

export type { Locale } from '../../core/domain/Shared/value-objects/locale.js';

export interface LocalizedMessage {
  readonly code: ErrorCode;
  readonly locale: Locale;
  readonly message: string;
  readonly version: number;
}

export type Dictionary = Readonly<Record<ErrorCode, LocalizedMessage>>;

export type LocalizationWarningReason =
  'MISSING_DICTIONARY' | 'MISSING_PARAMETER' | 'INTERPOLATION_FAILED' | 'UNSUPPORTED_LOCALE';

export interface LocalizationWarning {
  readonly code: string;
  readonly reason: LocalizationWarningReason;
  readonly locale?: string;
  readonly parameter?: string;
}

export type WarningSink = (warning: LocalizationWarning) => void;

export interface LocalizationServiceOptions {
  readonly defaultLocale?: Locale | undefined;
  readonly onWarning?: WarningSink | undefined;
  readonly logger?: LoggerPort | undefined;
  readonly dictionaries?: Partial<Record<Locale, Partial<Dictionary>>> | undefined;
}
