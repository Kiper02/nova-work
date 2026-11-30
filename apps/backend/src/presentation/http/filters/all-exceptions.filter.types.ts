import type {
  ErrorCategory,
  ErrorCode,
  ErrorContext,
} from '../../../core/domain/Shared/exceptions/error-code.js';
import type { LoggerPort } from '../../../core/ports/logger-port.port.js';
import type { Locale } from '../../locales/localization.service.types.js';
import type { LocalizationService } from '../../locales/localization.service.js';
import type { LocaleResolverService } from './locale.resolver.js';
import type { LocaleProfileSource, LocaleSessionSource } from './locale.resolver.types.js';

export interface ExceptionRequest {
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
  readonly locale?: string | undefined;
  readonly sessionLocale?: string | undefined;
  readonly user?: LocaleProfileSource | undefined;
  readonly session?: LocaleSessionSource | undefined;
  readonly acceptLanguage?: string | undefined;
  readonly correlationId?: string;
  readonly path?: string | undefined;
}

export interface LocalizedErrorEnvelope {
  readonly code: string;
  readonly message: string;
  readonly context?: ErrorContext;
  readonly correlationId: string;
}

export interface ExceptionResponse {
  readonly status: number;
  readonly body: LocalizedErrorEnvelope;
}

export interface ExceptionTrackerDetails {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly correlationId: string;
  readonly locale: Locale;
  readonly context: ErrorContext;
  readonly unexpected: boolean;
}

export interface ErrorTrackerPort {
  capture(details: ExceptionTrackerDetails): void;
}

export interface GlobalExceptionFilterOptions {
  readonly localization?: LocalizationService | undefined;
  readonly defaultLocale?: Locale | undefined;
  readonly logger?: LoggerPort | undefined;
  readonly tracker?: ErrorTrackerPort | undefined;
  readonly localeResolver?: LocaleResolverService | undefined;
}

export interface HttpFilterRequest {
  readonly headers?: Readonly<Record<string, string | readonly string[] | undefined>> | undefined;
  readonly originalUrl?: string | undefined;
  readonly url?: string | undefined;
  readonly path?: string | undefined;
  readonly correlationId?: string | undefined;
  readonly locale?: string | undefined;
  readonly sessionLocale?: string | undefined;
  readonly acceptLanguage?: string | undefined;
  readonly user?: LocaleProfileSource | undefined;
  readonly session?: LocaleSessionSource | undefined;
}

export interface HttpFilterResponseWriter {
  json(body: LocalizedErrorEnvelope): unknown;
}

export interface HttpFilterResponse {
  status(status: number): HttpFilterResponseWriter;
}

export interface HttpFilterArgumentsHostLike {
  getRequest<T = unknown>(): T;
  getResponse<T = unknown>(): T;
  getNext?<T = unknown>(): T;
}

export interface HttpFilterHostLike {
  switchToHttp(): HttpFilterArgumentsHostLike;
}
