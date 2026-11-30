import { randomUUID } from 'node:crypto';
import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { LogPayload } from '../../../core/domain/Shared/events/log-event.js';
import { redactContext } from '../../../infrastructure/adapters/logging/log-redact.js';
import type { LoggerPort } from '../../../core/ports/logger-port.port.js';
import { isTypedError } from '../../../core/domain/Shared/exceptions/error-code.js';
import type {
  ErrorCode,
  ErrorContext,
  TypedError,
} from '../../../core/domain/Shared/exceptions/error-code.js';
import { LocaleResolverService } from './locale.resolver.js';
import type { LocaleResolution } from './locale.resolver.types.js';
import { LocalizationService } from '../../locales/localization.service.js';
import type { Locale } from '../../locales/localization.service.types.js';
import type {
  ErrorTrackerPort,
  ExceptionRequest,
  ExceptionResponse,
  GlobalExceptionFilterOptions,
  HttpFilterHostLike,
  HttpFilterRequest,
  HttpFilterResponse,
  LocalizedErrorEnvelope,
} from './all-exceptions.filter.types.js';

export type {
  ErrorTrackerPort,
  ExceptionRequest,
  ExceptionResponse,
  ExceptionTrackerDetails,
  GlobalExceptionFilterOptions,
  HttpFilterArgumentsHostLike,
  HttpFilterHostLike,
  HttpFilterRequest,
  HttpFilterResponse,
  HttpFilterResponseWriter,
  LocalizedErrorEnvelope,
} from './all-exceptions.filter.types.js';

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
  'TASKS.INVALID_FIELD': 400,
  'TASKS.NOT_FOUND': 404,
  'TASKS.FORBIDDEN': 403,
  'TASKS.INVALID_STATE': 409,
  'RESPONSES.INVALID_FIELD': 400,
  'RESPONSES.NOT_FOUND': 404,
  'RESPONSES.FORBIDDEN': 403,
  'RESPONSES.INVALID_STATE': 409,
  'RESPONSES.DUPLICATE_ACTIVE': 409,
  'AGREEMENTS.INVALID_FIELD': 400,
  'AGREEMENTS.NOT_FOUND': 404,
  'AGREEMENTS.FORBIDDEN': 403,
  'AGREEMENTS.INVALID_STATUS': 409,
  'AGREEMENTS.ALREADY_EXISTS': 409,
  'MESSAGES.INVALID_CONTENT': 400,
  'MESSAGES.FORBIDDEN': 403,
  'MESSAGES.CONVERSATION_READ_ONLY': 409,
  'PAYMENTS.INVALID_REQUISITES': 422,
  'PAYMENTS.INVALID_DEAL_STATE': 409,
  'PAYMENTS.IDEMPOTENCY_CONFLICT': 409,
  'PAYMENTS.DUPLICATE_EXTERNAL_ID': 409,
  'PAYMENTS.INVALID_AMOUNT': 422,
  'PAYMENTS.BENEFICIARY_NOT_VERIFIED': 409,
  'PAYMENTS.GATEWAY_UNAVAILABLE': 503,
  'PAYMENTS.ESCROW_HOLD_FAILED': 503,
  'PAYMENTS.ESCROW_RELEASE_FAILED': 503,
  'SYSTEM.VALIDATION_FAILED': 422,
  'SYSTEM.NOT_FOUND': 404,
  'SYSTEM.UNAVAILABLE': 503,
  'SYSTEM.INVALID_CACHE_KEY': 500,
  'SYSTEM.UNEXPECTED': 500,
};

const UNEXPECTED_CONTEXT: ErrorContext = {};

function typedErrorFrom(error: unknown): TypedError | undefined {
  if (isTypedError(error)) {
    return error;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return {
      code: 'SYSTEM.VALIDATION_FAILED',
      category: 'SYSTEM',
      context: { field: 'body', reason: 'invalid-json' },
    };
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    return {
      code: 'SYSTEM.VALIDATION_FAILED',
      category: 'SYSTEM',
      context: { field: 'body', reason: 'too-large' },
    };
  }
  return undefined;
}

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

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter<unknown> {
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
        this.logger?.warn({
          eventType: 'localization.warning',
          correlationId: 'exception-filter',
          payload: {
            code: warning.code,
            reason: warning.reason,
            ...(warning.locale === undefined ? {} : { locale: warning.locale }),
          },
        });
      });
  }

  setLocalization(localization: LocalizationService): void {
    this.localization = localization;
  }

  catch(exception: unknown, host: ArgumentsHost | HttpFilterHostLike): void {
    const http = host.switchToHttp();
    const request = http.getRequest<HttpFilterRequest>();
    const response = http.getResponse<HttpFilterResponse>();
    const result = this.handle(exception, this.toExceptionRequest(request));
    response.status(result.status).json(result.body);
  }

  handle(error: unknown, request: ExceptionRequest): ExceptionResponse {
    const recognized = typedErrorFrom(error);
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

  private toExceptionRequest(request: HttpFilterRequest): ExceptionRequest {
    const headers = request.headers ?? {};
    const path = request.originalUrl ?? request.url ?? request.path;
    const correlationId =
      request.correlationId ?? headerValue(headers, 'x-correlation-id', 'X-Correlation-ID');
    return {
      headers,
      ...(path === undefined ? {} : { path }),
      ...(correlationId === undefined ? {} : { correlationId }),
      ...(request.locale === undefined ? {} : { locale: request.locale }),
      ...(request.sessionLocale === undefined ? {} : { sessionLocale: request.sessionLocale }),
      ...(request.user === undefined ? {} : { user: request.user }),
      ...(request.session === undefined ? {} : { session: request.session }),
      ...(request.acceptLanguage === undefined ? {} : { acceptLanguage: request.acceptLanguage }),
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
    this.logger?.error({
      eventType: 'error.unexpected',
      correlationId,
      payload,
    });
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
      this.logger?.warn({
        eventType: 'error.tracker.failed',
        correlationId,
        payload: { code: typed.code },
      });
    }
  }
}
