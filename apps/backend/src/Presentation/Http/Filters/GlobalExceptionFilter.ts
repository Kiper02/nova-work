import { randomUUID } from 'node:crypto';
import { createLogEvent, type LogPayload } from '../../../Core/Domain/Shared/Events/LogEvent.js';
import { redactContext } from '../../../Infrastructure/Logging/Redact.js';
import type { LoggerPort } from '../../../Core/Ports/LoggerPort.js';
import {
  isTypedError,
  type ErrorCategory,
  type ErrorCode,
  type ErrorContext,
  type TypedError,
} from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import {
  LocaleResolverService,
  type LocaleProfileSource,
  type LocaleResolution,
  type LocaleSessionSource,
} from './LocaleResolver.js';
import { LocalizationService, type Locale } from './LocalizationService.js';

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

const HTTP_STATUS_BY_CODE: Readonly<Record<ErrorCode, number>> = {
  'AUTH.EMAIL_ALREADY_EXISTS': 400,
  'AUTH.REGISTRATION_REJECTED': 400,
  'AUTH.INVALID_CREDENTIALS': 401,
  'AUTH.WEAK_PASSWORD': 422,
  'AUTH.INVALID_EMAIL': 422,
  'AUTH.SESSION_EXPIRED': 401,
  'AUTH.OAUTH_INVALID_STATE': 400,
  'AUTH.OAUTH_PROVIDER_UNAVAILABLE': 503,
  'AUTH.FORBIDDEN': 403,
  'PAYMENTS.INVALID_REQUISITES': 422,
  'PAYMENTS.INVALID_DEAL_STATE': 409,
  'PAYMENTS.IDEMPOTENCY_CONFLICT': 409,
  'PAYMENTS.DUPLICATE_EXTERNAL_ID': 409,
  'PAYMENTS.INVALID_AMOUNT': 422,
  'PAYMENTS.BENEFICIARY_NOT_VERIFIED': 409,
  'PAYMENTS.GATEWAY_UNAVAILABLE': 503,
  'SYSTEM.VALIDATION_FAILED': 422,
  'SYSTEM.NOT_FOUND': 404,
  'SYSTEM.UNAVAILABLE': 503,
  'SYSTEM.INVALID_CACHE_KEY': 500,
  'SYSTEM.UNEXPECTED': 500,
};

const UNEXPECTED_CONTEXT: ErrorContext = {};

export function httpStatusForCode(code: ErrorCode): number {
  return HTTP_STATUS_BY_CODE[code];
}

function headerValue(
  headers: ExceptionRequest['headers'],
  ...names: readonly string[]
): string | undefined {
  for (const name of names) {
    const value = headers[name];
    if (typeof value === 'string') {
      return value;
    }
    if (Array.isArray(value)) {
      return [...value].join(', ');
    }
  }
  return undefined;
}

export class GlobalExceptionFilter {
  private localization: LocalizationService;
  private readonly defaultLocale: Locale;
  private readonly logger: LoggerPort | undefined;
  private readonly tracker: ErrorTrackerPort | undefined;
  private readonly localeResolver: LocaleResolverService;

  constructor(
    localization?: LocalizationService,
    defaultLocale?: Locale,
    logger?: LoggerPort,
    tracker?: ErrorTrackerPort,
  );
  constructor(options?: GlobalExceptionFilterOptions);
  constructor(
    first: LocalizationService | GlobalExceptionFilterOptions = {},
    defaultLocale: Locale = 'EN',
    logger?: LoggerPort,
    tracker?: ErrorTrackerPort,
  ) {
    const options: GlobalExceptionFilterOptions =
      first instanceof LocalizationService
        ? { localization: first, defaultLocale, logger, tracker }
        : first;
    this.defaultLocale = options.defaultLocale ?? 'EN';
    this.localization =
      options.localization ??
      new LocalizationService({
        defaultLocale: this.defaultLocale,
        logger: options.logger,
      });
    this.logger = options.logger;
    this.tracker = options.tracker;
    this.localeResolver =
      options.localeResolver ??
      new LocaleResolverService(this.defaultLocale, (warning) => {
        this.logger?.log(
          createLogEvent({
            level: 'WARN',
            eventType: 'localization.warning',
            correlationId: 'exception-filter',
            payload: {
              code: warning.code,
              reason: warning.reason,
              ...(warning.locale === undefined ? {} : { locale: warning.locale }),
            },
          }),
        );
      });
  }

  setLocalization(localization: LocalizationService): void {
    this.localization = localization;
  }

  handle(error: unknown, request: ExceptionRequest): ExceptionResponse {
    const recognized = isTypedError(error) ? error : undefined;
    const unexpected = recognized === undefined;
    const typed: TypedError = recognized ?? {
      code: 'SYSTEM.UNEXPECTED',
      category: 'SYSTEM',
      context: UNEXPECTED_CONTEXT,
    };
    const resolution = this.resolveRequestLocale(request);
    const message = this.localization.translate(
      typed.code,
      resolution.locale,
      typed.context,
    ).message;
    const context = redactContext(typed.context);
    const correlationId = request.correlationId ?? randomUUID();
    const body: LocalizedErrorEnvelope = {
      code: typed.code,
      message,
      ...(Object.keys(context).length > 0 ? { context } : {}),
      correlationId,
    };
    if (unexpected || typed.code === 'SYSTEM.UNEXPECTED') {
      this.report(typed, resolution.locale, context, correlationId, unexpected, request.path);
    }
    return {
      status: httpStatusForCode(typed.code),
      body,
    };
  }

  private resolveRequestLocale(request: ExceptionRequest): LocaleResolution {
    const profile =
      request.user ?? (request.locale === undefined ? undefined : { locale: request.locale });
    const session =
      request.session ??
      (request.sessionLocale === undefined ? undefined : { locale: request.sessionLocale });
    const acceptLanguage =
      request.acceptLanguage ?? headerValue(request.headers, 'accept-language', 'Accept-Language');
    return this.localeResolver.resolve({
      ...(profile === undefined ? {} : { profile }),
      ...(session === undefined ? {} : { session }),
      ...(acceptLanguage === undefined ? {} : { acceptLanguage }),
      defaultLocale: this.defaultLocale,
    });
  }

  private report(
    typed: TypedError,
    locale: Locale,
    context: ErrorContext,
    correlationId: string,
    unexpected: boolean,
    path: string | undefined,
  ): void {
    const pathname = path?.split('?')[0];
    const payload: LogPayload = {
      code: typed.code,
      category: typed.category,
      correlationId,
      locale,
      unexpected,
      ...(Object.keys(context).length > 0 ? { context } : {}),
      ...(pathname === undefined ? {} : { path: pathname }),
    };
    this.logger?.log(
      createLogEvent({
        level: 'ERROR',
        eventType: 'error.unexpected',
        correlationId,
        payload,
      }),
    );
    if (this.tracker === undefined) {
      return;
    }
    try {
      this.tracker.capture({
        code: typed.code,
        category: typed.category,
        correlationId,
        locale,
        context,
        unexpected,
      });
    } catch {
      this.logger?.log(
        createLogEvent({
          level: 'WARN',
          eventType: 'error.tracker.failed',
          correlationId,
          payload: { code: typed.code },
        }),
      );
    }
  }
}
